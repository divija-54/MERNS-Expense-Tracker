
const mongoose = require("mongoose");
const Expense = require("../models/Expense");

// Validate MongoDB ObjectId
const isValidId = (id) => {
  return mongoose.isObjectIdOrHexString(id);
};

// Validate date
const parseExpenseDate = (date) => {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return null;
  }

  return parsedDate;
};

// CREATE EXPENSE
const createExpense = async (req, res) => {
  try {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request body",
      });
    }

    const { title, amount, category, date, description } = req.body;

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

    const trimmedTitle = title.trim();
    const trimmedCategory = category.trim();

    if (trimmedTitle.length < 2 || trimmedTitle.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Title must be between 2 and 100 characters",
      });
    }

    if (trimmedCategory.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Category cannot exceed 50 characters",
      });
    }

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Amount must be a number greater than zero",
      });
    }

    if (numericAmount > 1000000000000) {
      return res.status(400).json({
        success: false,
        message: "Amount exceeds the allowed limit",
      });
    }

    let parsedDate = new Date();

    if (date !== undefined) {
      if (typeof date !== "string" || !date.trim()) {
        return res.status(400).json({
          success: false,
          message: "Date must be a valid date string",
        });
      }

      parsedDate = parseExpenseDate(date);

      if (!parsedDate) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid date",
        });
      }
    }

    if (description !== undefined) {
      if (
        typeof description !== "string" ||
        description.length > 500
      ) {
        return res.status(400).json({
          success: false,
          message: "Description must be text and cannot exceed 500 characters",
        });
      }
    }

    const expense = await Expense.create({
      user: req.user.id,
      title: trimmedTitle,
      amount: numericAmount,
      category: trimmedCategory,
      date: parsedDate,
      description: description ? description.trim() : "",
    });

    return res.status(201).json({
      success: true,
      message: "Expense created successfully",
      expense,
    });
  } catch (error) {
    console.error("Create expense error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create expense",
    });
  }
};

// GET ALL EXPENSES
const getExpenses = async (req, res) => {
  try {
    const expenses = await Expense.find({
      user: req.user.id,
    }).sort({ date: -1 });

    return res.status(200).json({
      success: true,
      count: expenses.length,
      expenses,
    });
  } catch (error) {
    console.error("Get expenses error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch expenses",
    });
  }
};

// UPDATE EXPENSE
const updateExpense = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid expense ID",
      });
    }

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

    const { title, amount, category, date, description } = req.body;

    const allowedFields = ["title", "amount", "category", "date", "description"];

    const hasAllowedField = allowedFields.some((field) =>
      Object.prototype.hasOwnProperty.call(req.body, field)
    );

    if (!hasAllowedField) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one field to update",
      });
    }

    const expense = await Expense.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found",
      });
    }

    if (title !== undefined) {
      if (
        typeof title !== "string" ||
        title.trim().length < 2 ||
        title.trim().length > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Title must be between 2 and 100 characters",
        });
      }

      expense.title = title.trim();
    }

    if (category !== undefined) {
      if (
        typeof category !== "string" ||
        !category.trim() ||
        category.trim().length > 50
      ) {
        return res.status(400).json({
          success: false,
          message: "Category must contain 1 to 50 characters",
        });
      }

      expense.category = category.trim();
    }

    if (amount !== undefined) {
      if (amount === null || amount === "") {
        return res.status(400).json({
          success: false,
          message: "Amount is required",
        });
      }

      const numericAmount = Number(amount);

      if (
        !Number.isFinite(numericAmount) ||
        numericAmount <= 0 ||
        numericAmount > 1000000000000
      ) {
        return res.status(400).json({
          success: false,
          message: "Amount must be greater than zero and within the allowed limit",
        });
      }

      expense.amount = numericAmount;
    }

    if (date !== undefined) {
      if (typeof date !== "string" || !date.trim()) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid date",
        });
      }

      const parsedDate = parseExpenseDate(date);

      if (!parsedDate) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid date",
        });
      }

      expense.date = parsedDate;
    }

    if (description !== undefined) {
      if (
        typeof description !== "string" ||
        description.length > 500
      ) {
        return res.status(400).json({
          success: false,
          message: "Description must be text and cannot exceed 500 characters",
        });
      }

      expense.description = description.trim();
    }

    await expense.save();

    return res.status(200).json({
      success: true,
      message: "Expense updated successfully",
      expense,
    });
  } catch (error) {
    console.error("Update expense error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update expense",
    });
  }
};

// DELETE EXPENSE
const deleteExpense = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid expense ID",
      });
    }

    const expense = await Expense.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Expense deleted successfully",
      expense,
    });
  } catch (error) {
    console.error("Delete expense error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to delete expense",
    });
  }
};

// GET EXPENSE SUMMARY
const getExpenseSummary = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);

    const now = new Date();

    const startOfMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      1
    );

    const startOfNextMonth = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      1
    );

    const [totalResult, monthlyResult, categoryResult] =
      await Promise.all([
        Expense.aggregate([
          {
            $match: { user: userId },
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
              date: {
                $gte: startOfMonth,
                $lt: startOfNextMonth,
              },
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
            $match: { user: userId },
          },
          {
            $group: {
              _id: "$category",
              total: { $sum: "$amount" },
            },
          },
          {
            $sort: { total: -1 },
          },
        ]),
      ]);

    return res.status(200).json({
      success: true,
      summary: {
        totalExpenses: totalResult[0]?.total || 0,
        monthlyExpenses: monthlyResult[0]?.total || 0,
        categoryBreakdown: categoryResult.map((item) => ({
          category: item._id,
          total: item.total,
        })),
      },
    });
  } catch (error) {
    console.error("Expense summary error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to generate expense summary",
    });
  }
};

module.exports = {
  createExpense,
  getExpenses,
  updateExpense,
  deleteExpense,
  getExpenseSummary,
};
