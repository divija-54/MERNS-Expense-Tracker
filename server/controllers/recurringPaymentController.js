const mongoose = require("mongoose");
const RecurringPayment = require("../models/RecurringPayment");
const Expense = require("../models/Expense");
const MAX_AMOUNT = 1e12;

const advanceDueDate = (currentDate, frequency, billingDay) => {
  const nextDate = new Date(currentDate);

  if (frequency === "weekly") {
    nextDate.setDate(nextDate.getDate() + 7);
    return nextDate;
  }

  const monthsToAdd = {
    monthly: 1,
    quarterly: 3,
    yearly: 12,
  };

  const interval = monthsToAdd[frequency];

  if (!interval) {
    throw new Error("Invalid recurring payment frequency");
  }

  const targetMonthIndex =
    nextDate.getFullYear() * 12 +
    nextDate.getMonth() +
    interval;

  const targetYear = Math.floor(targetMonthIndex / 12);
  const targetMonth = targetMonthIndex % 12;

  const lastDay = new Date(
    targetYear,
    targetMonth + 1,
    0
  ).getDate();

  const day = Math.min(billingDay, lastDay);

  return new Date(
    targetYear,
    targetMonth,
    day,
    nextDate.getHours(),
    nextDate.getMinutes(),
    nextDate.getSeconds(),
    nextDate.getMilliseconds()
  );
};

// CREATE RECURRING PAYMENT

const createRecurringPayment = async (req, res) => {
  try {
    const {
      title,
      amount,
      category,
      frequency,
      nextDueDate,
      description = "",
    } = req.body;

    // Validate required fields
    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof category !== "string" ||
      !category.trim() ||
      amount === undefined ||
      amount === null ||
      amount === ""
    ) {
      return res.status(400).json({
        success: false,
        message: "Title, amount, and category are required",
      });
    }

    // Validate title
    if (title.trim().length < 2 || title.trim().length > 100) {
      return res.status(400).json({
        success: false,
        message: "Title must be between 2 and 100 characters",
      });
    }

    // Validate category
    if (category.trim().length > 50) {
      return res.status(400).json({
        success: false,
        message: "Category cannot exceed 50 characters",
      });
    }

    // Validate amount
    const numericAmount = Number(amount);

    if (
      typeof amount === "boolean" ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0 ||
      numericAmount > MAX_AMOUNT
    ) {
      return res.status(400).json({
        success: false,
        message: "Amount must be greater than zero and within the allowed limit",
      });
    }

    // Validate frequency
    const allowedFrequencies = [
      "weekly",
      "monthly",
      "quarterly",
      "yearly",
    ];

    if (!allowedFrequencies.includes(frequency)) {
      return res.status(400).json({
        success: false,
        message: "Frequency must be weekly, monthly, quarterly, or yearly",
      });
    }

    // Validate due date
    if (!nextDueDate) {
      return res.status(400).json({
        success: false,
        message: "Next due date is required",
      });
    }

    const parsedDate = new Date(nextDueDate);

    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid next due date",
      });
    }

    // Validate description
    if (
      typeof description !== "string" ||
      description.length > 500
    ) {
      return res.status(400).json({
        success: false,
        message: "Description must be text and cannot exceed 500 characters",
      });
    }

    // Create recurring payment
    const payment = await RecurringPayment.create({
      user: req.user.id,
      title: title.trim(),
      amount: numericAmount,
      category: category.trim(),
      frequency,
      nextDueDate: parsedDate,
      billingDay: parsedDate.getDate(),
      description: description.trim(),
    });

    return res.status(201).json({
      success: true,
      message: "Recurring payment created successfully",
      payment,
    });

  } catch (error) {
    console.error("Create recurring payment error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create recurring payment",
    });
  }
};

// GET ALL RECURRING PAYMENTS
const getRecurringPayments = async (req, res) => {
  try {
    const payments = await RecurringPayment.find({
      user: req.user.id,
    }).sort({ nextDueDate: 1 });

    return res.status(200).json({
      success: true,
      count: payments.length,
      payments,
    });
  } catch (error) {
    console.error("Get recurring payments error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch recurring payments",
    });
  }
};

// UPDATE RECURRING PAYMENT

const updateRecurringPayment = async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid recurring payment ID.",
      });
    }

    if (
      !req.body ||
      typeof req.body !== "object" ||
      Array.isArray(req.body)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid request body.",
      });
    }

    const allowedFields = [
      "title",
      "amount",
      "category",
      "frequency",
      "nextDueDate",
      "isActive",
      "description",
    ];

    const receivedFields = Object.keys(req.body);

    if (
      receivedFields.length === 0 ||
      receivedFields.some((field) => !allowedFields.includes(field))
    ) {
      return res.status(400).json({
        success: false,
        message: "Empty request or unsupported fields provided.",
      });
    }

    const payment = await RecurringPayment.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Recurring payment not found.",
      });
    }

    const {
      title,
      amount,
      category,
      frequency,
      nextDueDate,
      isActive,
      description,
    } = req.body;

    if (title !== undefined) {
      if (
        typeof title !== "string" ||
        title.trim().length < 2 ||
        title.trim().length > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Title must contain 2 to 100 characters.",
        });
      }
      payment.title = title.trim();
    }

    if (amount !== undefined) {
      const numericAmount = Number(amount);

      if (
        typeof amount === "boolean" ||
        amount === "" ||
        !Number.isFinite(numericAmount) ||
        numericAmount <= 0 ||
        numericAmount > 1e12
      ) {
        return res.status(400).json({
          success: false,
          message: "Amount must be greater than zero and not exceed 1e12.",
        });
      }

      payment.amount = numericAmount;
    }

    if (category !== undefined) {
      if (
        typeof category !== "string" ||
        category.trim().length === 0 ||
        category.trim().length > 50
      ) {
        return res.status(400).json({
          success: false,
          message: "Category must contain 1 to 50 characters.",
        });
      }
      payment.category = category.trim();
    }

    if (frequency !== undefined) {
      const validFrequencies = [
        "weekly",
        "monthly",
        "quarterly",
        "yearly",
      ];

      if (!validFrequencies.includes(frequency)) {
        return res.status(400).json({
          success: false,
          message: "Invalid recurring payment frequency.",
        });
      }
      payment.frequency = frequency;
    }

    if (nextDueDate !== undefined) {
      const parsedDate = new Date(nextDueDate);

      if (
        typeof nextDueDate !== "string" ||
        nextDueDate.trim() === "" ||
        Number.isNaN(parsedDate.getTime())
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid next due date.",
        });
      }
      payment.nextDueDate = parsedDate;
    }

    if (isActive !== undefined) {
      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isActive must be a boolean.",
        });
      }
      payment.isActive = isActive;
    }

    if (description !== undefined) {
      if (
        typeof description !== "string" ||
        description.length > 500
      ) {
        return res.status(400).json({
          success: false,
          message: "Description must not exceed 500 characters.",
        });
      }
      payment.description = description.trim();
    }

    await payment.save();

    return res.status(200).json({
      success: true,
      message: "Recurring payment updated successfully.",
      payment,
    });
  } catch (error) {
    console.error("Update recurring payment error:", error.message);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update recurring payment.",
    });
  }
};

// DELETE RECURRING PAYMENT
const deleteRecurringPayment = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid recurring payment ID",
      });
    }

    const payment = await RecurringPayment.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Recurring payment not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Recurring payment deleted successfully",
      payment,
    });
  } catch (error) {
    console.error("Delete recurring payment error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to delete recurring payment",
    });
  }
};

const markRecurringPaymentPaid = async (req, res) => {
  let session;

  try {
    session = await mongoose.startSession();
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid recurring payment ID",
      });
    }

    let responseData = null;

    await session.withTransaction(async () => {
      const payment = await RecurringPayment.findOne({
        _id: req.params.id,
        user: req.user.id,
        isActive: true,
      }).session(session);

      if (!payment) {
        const error = new Error(
          "Active recurring payment not found"
        );
        error.statusCode = 404;
        throw error;
      }

      const dueDate = new Date(payment.nextDueDate);
      if (dueDate > new Date()) {
  const error = new Error(
    "This recurring payment is not due yet"
  );
  error.statusCode = 400;
  throw error;
}

      // Prevent the same due occurrence from being recorded twice.
      const alreadyPaid = payment.paymentHistory.some(
        (record) =>
          new Date(record.dueDate).getTime() === dueDate.getTime()
      );

      if (alreadyPaid) {
        const error = new Error(
          "This recurring payment occurrence has already been paid"
        );
        error.statusCode = 409;
        throw error;
      }

      const expense = new Expense({
        user: req.user.id,
        title: payment.title,
        amount: payment.amount,
        category: payment.category,
        date: dueDate,
        description:
          payment.description || "Recurring payment",
      });

      await expense.save({ session });

      const billingDay =
        payment.billingDay || dueDate.getDate();

      payment.billingDay = billingDay;

      payment.paymentHistory.push({
        dueDate,
        paidAt: new Date(),
        amount: payment.amount,
        expense: expense._id,
      });

      payment.nextDueDate = advanceDueDate(
        dueDate,
        payment.frequency,
        billingDay
      );

      await payment.save({ session });

      responseData = {
        payment,
        expense,
      };
    });

    return res.status(200).json({
      success: true,
      message: "Recurring payment marked as paid and expense created successfully",
      payment: responseData.payment,
      expense: responseData.expense,
    });
  } catch (error) {
    console.error("Mark recurring payment paid error:", error.message);

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message || "Unable to mark recurring payment as paid",
    });
  }
  finally {
  if (session) {
    await session.endSession();
  }
}
};

module.exports = {
  createRecurringPayment,
  getRecurringPayments,
  updateRecurringPayment,
  deleteRecurringPayment,
  markRecurringPaymentPaid,
};