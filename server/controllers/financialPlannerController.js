
const mongoose = require("mongoose");
const Income = require("../models/Income");
const Expense = require("../models/Expense");
const RecurringPayment = require("../models/RecurringPayment");

const MAX_AMOUNT = 1e12;

const countOccurrencesInMonth = (payment, startDate, endDate) => {
  const anchorDate = new Date(payment.nextDueDate);

  if (Number.isNaN(anchorDate.getTime()) || anchorDate >= endDate) {
    return 0;
  }

  if (payment.frequency === "weekly") {
    const firstDate = Math.max(
      0,
      Math.ceil((startDate.getTime() - anchorDate.getTime()) /
        (7 * 24 * 60 * 60 * 1000))
    );

    const firstOccurrence = new Date(
      anchorDate.getTime() + firstDate * 7 * 24 * 60 * 60 * 1000
    );

    if (firstOccurrence >= endDate) {
      return 0;
    }

    return (
      Math.floor(
        (endDate.getTime() - 1 - firstOccurrence.getTime()) /
          (7 * 24 * 60 * 60 * 1000)
      ) + 1
    );
  }

  const frequencyMonths = {
    monthly: 1,
    quarterly: 3,
    yearly: 12,
  };

  const interval = frequencyMonths[payment.frequency];

  if (!interval) {
    return 0;
  }

  const getOccurrenceDate = (index) => {
    const monthIndex =
      anchorDate.getFullYear() * 12 +
      anchorDate.getMonth() +
      index * interval;

    const year = Math.floor(monthIndex / 12);
    const month = monthIndex % 12;
    const lastDay = new Date(year, month + 1, 0).getDate();
    const day = Math.min(anchorDate.getDate(), lastDay);

    return new Date(
      year,
      month,
      day,
      anchorDate.getHours(),
      anchorDate.getMinutes(),
      anchorDate.getSeconds(),
      anchorDate.getMilliseconds()
    );
  };

  let index = Math.max(
    0,
    Math.floor(
      (
        (startDate.getFullYear() - anchorDate.getFullYear()) * 12 +
        startDate.getMonth() -
        anchorDate.getMonth()
      ) / interval
    )
  );

  while (getOccurrenceDate(index) < startDate) {
    index++;
  }

  let count = 0;
  let occurrence = getOccurrenceDate(index);

  while (occurrence < endDate) {
    count++;
    index++;
    occurrence = getOccurrenceDate(index);
  }

  return count;
};

const getMonthlyFinancialPlan = async (req, res) => {
  try {
    const now = new Date();

    const month =
      req.query.month ||
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

    if (
  req.query.safetyBuffer !== undefined &&
  (typeof req.query.safetyBuffer !== "string" ||
    req.query.safetyBuffer.trim() === "")
) {
  return res.status(400).json({
    message: "Safety buffer must be a valid number.",
  });
}

const safetyBuffer = Number(req.query.safetyBuffer ?? 0);

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      return res.status(400).json({
        message: "Month must use YYYY-MM format, such as 2026-10.",
      });
    }

    const [year, monthNumber] = month.split("-").map(Number);

    if (year < 1900 || year > 9999) {
      return res.status(400).json({
        message: "Please provide a valid year.",
      });
    }

    if (
      !Number.isFinite(safetyBuffer) ||
      safetyBuffer < 0 ||
      safetyBuffer > MAX_AMOUNT
    ) {
      return res.status(400).json({
        message: "Safety buffer must be between zero and 1e12.",
      });
    }

    if (!mongoose.isObjectIdOrHexString(req.user.id)) {
      return res.status(401).json({
        message: "Invalid authenticated user.",
      });
    }

    const userId = new mongoose.Types.ObjectId(req.user.id);

    const startDate = new Date(year, monthNumber - 1, 1);
    const endDate = new Date(year, monthNumber, 1);

    const [incomeResult, expenseResult, recurringPayments] =
      await Promise.all([
        Income.aggregate([
          {
            $match: {
              user: userId,
              date: { $gte: startDate, $lt: endDate },
            },
          },
          {
            $group: {
              _id: null,
              total: { $sum: "$amount" },
            },
          },
        ]),

        Expense.aggregate([
          {
            $match: {
              user: userId,
              date: { $gte: startDate, $lt: endDate },
            },
          },
          {
            $group: {
              _id: null,
              total: { $sum: "$amount" },
            },
          },
        ]),

        RecurringPayment.find({
          user: userId,
          isActive: true,
          nextDueDate: { $lt: endDate },
        }),
      ]);

    const totalIncome = incomeResult[0]?.total || 0;
    const totalExpenses = expenseResult[0]?.total || 0;

    const totalRecurringOccurrences = recurringPayments.reduce(
      (total, payment) =>
        total + countOccurrencesInMonth(payment, startDate, endDate),
      0
    );

    const upcomingPayments = recurringPayments.reduce(
      (total, payment) => {
        const occurrences = countOccurrencesInMonth(
          payment,
          startDate,
          endDate
        );

        return total + payment.amount * occurrences;
      },
      0
    );

    const balanceBeforeBuffer =
      totalIncome - totalExpenses - upcomingPayments;

    const safeToSave = Math.max(
      0,
      balanceBeforeBuffer - safetyBuffer
    );

    const shortfall = Math.max(
      0,
      safetyBuffer - balanceBeforeBuffer
    );

    return res.status(200).json({
      month,
      currency: "INR",
      totalIncome,
      totalExpenses,
      upcomingPayments,
      safetyBuffer,
      balanceBeforeBuffer,
      safeToSave,
      shortfall,
      recurringPaymentCount: totalRecurringOccurrences,
      note:
        "All projected recurring payment occurrences from the next due date through the selected month are included. Weekly, monthly, quarterly, and yearly schedules are calculated automatically. Avoid recording the same payment as an expense too, or it will be counted twice.",
    });
  } catch (error) {
    console.error("Financial planner error:", error.message);

    return res.status(500).json({
      message: "Failed to calculate the monthly financial plan.",
    });
  }
};

const predictPurchaseDate = async (req, res) => {
  try {
    const price = Number(req.query.price);
    const currentSavings = Number(req.query.currentSavings ?? 0);
    const monthlySavings = Number(req.query.monthlySavings);
    if (
  req.query.price === undefined ||
  req.query.price.trim() === "" ||
  (req.query.currentSavings !== undefined &&
    req.query.currentSavings.trim() === "") ||
  req.query.monthlySavings === undefined ||
  req.query.monthlySavings.trim() === ""
) {
  return res.status(400).json({
    message: "Please provide valid purchase and savings amounts.",
  });
}

    if (
      !Number.isFinite(price) ||
      !Number.isFinite(currentSavings) ||
      !Number.isFinite(monthlySavings) ||
      price <= 0 ||
      price > MAX_AMOUNT ||
      currentSavings < 0 ||
      currentSavings > MAX_AMOUNT ||
      monthlySavings <= 0 ||
      monthlySavings > MAX_AMOUNT
    ) {
      return res.status(400).json({
        message:
          "Provide a positive price, non-negative currentSavings, and positive monthlySavings. Each amount must not exceed 1e12.",
      });
    }

    const remainingAmount = Math.max(
      0,
      price - currentSavings
    );

    const monthsNeeded = Math.ceil(
      remainingAmount / monthlySavings
    );

    const today = new Date();

    const targetMonthIndex = today.getMonth() + monthsNeeded;

    const targetYear =
      today.getFullYear() +
      Math.floor(targetMonthIndex / 12);

    const targetMonth = targetMonthIndex % 12;

    const lastDayOfTargetMonth = new Date(
      targetYear,
      targetMonth + 1,
      0
    ).getDate();

    const targetDay = Math.min(
      today.getDate(),
      lastDayOfTargetMonth
    );

    const predictedDate = new Date(
      targetYear,
      targetMonth,
      targetDay
    );

    const formattedDate = [
      predictedDate.getFullYear(),
      String(predictedDate.getMonth() + 1).padStart(2, "0"),
      String(predictedDate.getDate()).padStart(2, "0"),
    ].join("-");

    return res.status(200).json({
      currency: "INR",
      price,
      currentSavings,
      remainingAmount,
      monthlySavings,
      monthsNeeded,
      predictedPurchaseDate: formattedDate,
      canAffordNow: remainingAmount === 0,
    });
  } catch (error) {
    console.error("Purchase date prediction error:", error.message);

    return res.status(500).json({
      message: "Failed to predict the purchase date.",
    });
  }
};

module.exports = {
  getMonthlyFinancialPlan,
  predictPurchaseDate,
};
