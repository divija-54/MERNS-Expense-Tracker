
const mongoose = require("mongoose");
const SavingsGoal = require("../models/SavingsGoal");
const SavingsContribution = require("../models/SavingsContribution");

const MAX_AMOUNT = 1e12;

const addContribution = async (req, res) => {
  let session;

  try {
    if (
  !req.body ||
  typeof req.body !== "object" ||
  Array.isArray(req.body)
) {
  return res.status(400).json({
    success: false,
    message: "Invalid request body",
  });
}
    const { amount, date, note } = req.body;
    const contributionAmount = Number(amount);

    if (
  amount === undefined ||
  amount === null ||
  amount === "" ||
  typeof amount === "boolean" ||
  !Number.isFinite(contributionAmount) ||
  contributionAmount <= 0 ||
  contributionAmount > MAX_AMOUNT
) {
  return res.status(400).json({
    success: false,
    message:
      "Contribution amount must be greater than zero and not exceed 1e12.",
  });
}

    if (!mongoose.isObjectIdOrHexString(req.params.goalId)) {
      return res.status(400).json({
        message: "Invalid savings goal ID.",
      });
    }

    let contributionDate = new Date();

    if (date !== undefined) {
      if (
        typeof date !== "string" ||
        date.trim() === "" ||
        Number.isNaN(new Date(date).getTime())
      ) {
        return res.status(400).json({
          message: "Please provide a valid contribution date.",
        });
      }

      contributionDate = new Date(date);
    }

    if (
      note !== undefined &&
      (typeof note !== "string" || note.length > 500)
    ) {
      return res.status(400).json({
        message: "Note must be a string with at most 500 characters.",
      });
    }

    session = await mongoose.startSession();

    let responseData;

    await session.withTransaction(async () => {
      const goal = await SavingsGoal.findOne({
        _id: req.params.goalId,
        user: req.user.id,
      }).session(session);

      if (!goal) {
        const error = new Error("Savings goal not found.");
        error.statusCode = 404;
        throw error;
      }

      if (goal.isCompleted) {
        const error = new Error(
          "This savings goal is already completed."
        );
        error.statusCode = 400;
        throw error;
      }

      const remainingAmount =
        goal.targetAmount - goal.currentAmount;

      if (contributionAmount > remainingAmount) {
        const error = new Error(
          "Contribution exceeds the remaining goal amount."
        );
        error.statusCode = 400;
        error.remainingAmount = remainingAmount;
        throw error;
      }

      const contribution = new SavingsContribution({
        user: req.user.id,
        goal: goal._id,
        amount: contributionAmount,
        date: contributionDate,
        note: note === undefined ? "" : note.trim(),
      });

      await contribution.save({ session });

      goal.currentAmount += contributionAmount;

      goal.isCompleted =
        goal.currentAmount >= goal.targetAmount;

      await goal.save({ session });

      responseData = {
        contribution,
        goal: {
          id: goal._id,
          title: goal.title,
          targetAmount: goal.targetAmount,
          currentAmount: goal.currentAmount,
          remainingAmount: Math.max(
            0,
            goal.targetAmount - goal.currentAmount
          ),
          progressPercentage: Number(
            (
              (goal.currentAmount / goal.targetAmount) *
              100
            ).toFixed(2)
          ),
          isCompleted: goal.isCompleted,
        },
      };
    });

    return res.status(201).json({
      message: "Contribution added successfully.",
      ...responseData,
    });
  } catch (error) {
    console.error("Add contribution error:", error.message);

    return res.status(error.statusCode || 500).json({
      message:
        error.statusCode
          ? error.message
          : "Failed to add savings contribution.",
      ...(error.remainingAmount !== undefined && {
        remainingAmount: error.remainingAmount,
      }),
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

const getContributions = async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.goalId)) {
      return res.status(400).json({
        message: "Invalid savings goal ID.",
      });
    }

    const goal = await SavingsGoal.findOne({
      _id: req.params.goalId,
      user: req.user.id,
    });

    if (!goal) {
      return res.status(404).json({
        message: "Savings goal not found.",
      });
    }

    const contributions = await SavingsContribution.find({
      user: req.user.id,
      goal: goal._id,
    }).sort({ date: -1, createdAt: -1 });

    const totalContributions = contributions.reduce(
      (total, item) => total + item.amount,
      0
    );

    return res.status(200).json({
      goalId: goal._id,
      goalTitle: goal.title,
      count: contributions.length,
      totalContributions,
      contributions,
    });
  } catch (error) {
    console.error("Get contributions error:", error.message);

    return res.status(500).json({
      message: "Failed to fetch savings contributions.",
    });
  }
};

module.exports = {
  addContribution,
  getContributions,
};
