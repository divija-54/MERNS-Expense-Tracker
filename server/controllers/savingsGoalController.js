
const mongoose = require("mongoose");
const SavingsGoal = require("../models/SavingsGoal");
const SavingsContribution = require("../models/SavingsContribution");

const MAX_AMOUNT = 1e12;

const isValidAmount = (value, allowZero = false) => {
  if (
    typeof value === "boolean" ||
    (typeof value !== "number" && typeof value !== "string") ||
    (typeof value === "string" && !value.trim())
  ) {
    return false;
  }

  const amount = Number(value);

  return (
    Number.isFinite(amount) &&
    (allowZero ? amount >= 0 : amount > 0) &&
    amount <= MAX_AMOUNT
  );
};

const isValidDate = (value) => {
  if (typeof value !== "string" && !(value instanceof Date)) {
    return false;
  }

  return !Number.isNaN(new Date(value).getTime());
};

const createSavingsGoal = async (req, res) => {
  try {
    if (
  !req.body ||
  typeof req.body !== "object" ||
  Array.isArray(req.body)
) {
  return res.status(400).json({
    message: "Invalid request body.",
  });
}
    const {
      title,
      targetAmount,
      currentAmount,
      targetDate,
      category,
      description,
    } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      targetAmount === undefined ||
      targetAmount === null ||
      targetDate === undefined
    ) {
      return res.status(400).json({
        message: "Title, target amount, and target date are required.",
      });
    }

    if (title.trim().length < 2 || title.trim().length > 100) {
      return res.status(400).json({
        message: "Title must be between 2 and 100 characters.",
      });
    }

    if (!isValidAmount(targetAmount)) {
      return res.status(400).json({
        message: "Target amount must be greater than zero and not exceed 1e12.",
      });
    }

    const amount = Number(targetAmount);
    const saved = currentAmount === undefined ? 0 : Number(currentAmount);

    if (
      !Number.isFinite(saved) ||
      saved < 0 ||
      saved > amount
    ) {
      return res.status(400).json({
        message: "Current amount must be between zero and the target amount.",
      });
    }

    if (saved > MAX_AMOUNT) {
      return res.status(400).json({
        message: "Current amount must not exceed 1e12.",
      });
    }

    if (!isValidDate(targetDate)) {
      return res.status(400).json({
        message: "Please provide a valid target date.",
      });
    }

    if (
      category !== undefined &&
      (typeof category !== "string" || category.trim().length > 50)
    ) {
      return res.status(400).json({
        message: "Category must be a string with at most 50 characters.",
      });
    }

    if (
      description !== undefined &&
      (typeof description !== "string" || description.length > 500)
    ) {
      return res.status(400).json({
        message: "Description must be a string with at most 500 characters.",
      });
    }

    const goal = await SavingsGoal.create({
      user: req.user.id,
      title: title.trim(),
      targetAmount: amount,
      currentAmount: saved,
      targetDate: new Date(targetDate),
      category: category === undefined ? "General" : category.trim(),
      description: description === undefined ? "" : description.trim(),
      isCompleted: saved >= amount,
    });

    return res.status(201).json({
      message: "Savings goal created successfully.",
      goal,
    });
  } catch (error) {
    console.error("Create savings goal error:", error.message);

    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid savings goal data.",
      });
    }

    return res.status(500).json({
      message: "Failed to create savings goal.",
    });
  }
};

const getSavingsGoals = async (req, res) => {
  try {
    const goals = await SavingsGoal.find({
      user: req.user.id,
    }).sort({ createdAt: -1 });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const goalsWithProgress = goals.map((goal) => {
      const targetAmount = goal.targetAmount;
      const currentAmount = goal.currentAmount;

      const remainingAmount = Math.max(
        0,
        targetAmount - currentAmount
      );

      const progressPercentage = Number(
        ((currentAmount / targetAmount) * 100).toFixed(2)
      );

      const targetDate = new Date(goal.targetDate);
      targetDate.setHours(0, 0, 0, 0);

      const isPastDeadline = targetDate < today;

      const calendarMonthDifference =
        (targetDate.getFullYear() - today.getFullYear()) * 12 +
        (targetDate.getMonth() - today.getMonth());

      const monthsRemaining =
        remainingAmount === 0 || isPastDeadline
          ? 0
          : Math.max(1, calendarMonthDifference);

      const monthlySavingsNeeded =
        remainingAmount === 0
          ? 0
          : isPastDeadline
            ? null
            : Number(
                (remainingAmount / monthsRemaining).toFixed(2)
              );

      return {
        ...goal.toObject(),
        remainingAmount,
        progressPercentage,
        monthsRemaining,
        monthlySavingsNeeded,
      };
    });

    return res.status(200).json({
      count: goalsWithProgress.length,
      goals: goalsWithProgress,
    });
  } catch (error) {
    console.error("Get savings goals error:", error.message);

    return res.status(500).json({
      message: "Failed to fetch savings goals.",
    });
  }
};

const updateSavingsGoal = async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({
        message: "Invalid savings goal ID.",
      });
    }

    if (
      !req.body ||
      typeof req.body !== "object" ||
      Array.isArray(req.body)
    ) {
      return res.status(400).json({
        message: "Please provide valid update data.",
      });
    }

    const allowedFields = [
      "title",
      "targetAmount",
      "currentAmount",
      "targetDate",
      "category",
      "description",
    ];

    const providedFields = Object.keys(req.body);

    if (
      providedFields.length === 0 ||
      providedFields.some((field) => !allowedFields.includes(field))
    ) {
      return res.status(400).json({
        message: "Provide valid fields to update.",
      });
    }

    const goal = await SavingsGoal.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!goal) {
      return res.status(404).json({
        message: "Savings goal not found.",
      });
    }

    if (req.body.title !== undefined) {
      if (
        typeof req.body.title !== "string" ||
        req.body.title.trim().length < 2 ||
        req.body.title.trim().length > 100
      ) {
        return res.status(400).json({
          message: "Title must be between 2 and 100 characters.",
        });
      }

      goal.title = req.body.title.trim();
    }

    if (req.body.targetAmount !== undefined) {
      if (!isValidAmount(req.body.targetAmount)) {
        return res.status(400).json({
          message: "Target amount must be greater than zero and not exceed 1e12.",
        });
      }

      goal.targetAmount = Number(req.body.targetAmount);
    }

    if (req.body.currentAmount !== undefined) {
      const existingContributions = await SavingsContribution.exists({
        user: req.user.id,
        goal: goal._id,
      });

      if (existingContributions) {
        return res.status(400).json({
          message:
            "Current amount cannot be edited after contributions exist. Add a contribution to update progress.",
        });
      }

      if (!isValidAmount(req.body.currentAmount, true)) {
        return res.status(400).json({
          message: "Current amount must be between zero and 1e12.",
        });
      }

      goal.currentAmount = Number(req.body.currentAmount);
    }

    if (goal.currentAmount > goal.targetAmount) {
      return res.status(400).json({
        message: "Current amount cannot exceed the target amount.",
      });
    }

    if (req.body.targetDate !== undefined) {
      if (!isValidDate(req.body.targetDate)) {
        return res.status(400).json({
          message: "Please provide a valid target date.",
        });
      }

      goal.targetDate = new Date(req.body.targetDate);
    }

    if (req.body.category !== undefined) {
      if (
        typeof req.body.category !== "string" ||
        req.body.category.trim().length > 50
      ) {
        return res.status(400).json({
          message: "Category must be a string with at most 50 characters.",
        });
      }

      goal.category = req.body.category.trim();
    }

    if (req.body.description !== undefined) {
      if (
        typeof req.body.description !== "string" ||
        req.body.description.length > 500
      ) {
        return res.status(400).json({
          message: "Description must be a string with at most 500 characters.",
        });
      }

      goal.description = req.body.description.trim();
    }

    goal.isCompleted = goal.currentAmount >= goal.targetAmount;

    await goal.save();

    return res.status(200).json({
      message: "Savings goal updated successfully.",
      goal,
    });
  } catch (error) {
    console.error("Update savings goal error:", error.message);

    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid savings goal data.",
      });
    }

    return res.status(500).json({
      message: "Failed to update savings goal.",
    });
  }
};

const deleteSavingsGoal = async (req, res) => {
  let session;

  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({
        message: "Invalid savings goal ID.",
      });
    }

    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      const goal = await SavingsGoal.findOneAndDelete(
        {
          _id: req.params.id,
          user: req.user.id,
        },
        { session }
      );

      if (!goal) {
        const error = new Error("Savings goal not found.");
        error.statusCode = 404;
        throw error;
      }

      await SavingsContribution.deleteMany(
        {
          user: req.user.id,
          goal: goal._id,
        },
        { session }
      );
    });

    return res.status(200).json({
      message: "Savings goal and its contributions deleted successfully.",
    });
  } catch (error) {
    console.error("Delete savings goal error:", error.message);

    return res.status(error.statusCode || 500).json({
      message:
        error.statusCode
          ? error.message
          : "Failed to delete savings goal.",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

module.exports = {
  createSavingsGoal,
  getSavingsGoals,
  updateSavingsGoal,
  deleteSavingsGoal,
};
