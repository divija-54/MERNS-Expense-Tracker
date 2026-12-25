
const mongoose = require("mongoose");
const Income = require("../models/Income");

// Validate MongoDB ObjectId
const isValidId = (id) => mongoose.isObjectIdOrHexString(id);

// Validate date
const parseIncomeDate = (date) => {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return null;
  }

  return parsedDate;
};

// CREATE INCOME
const createIncome = async (req, res) => {
  try {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request body",
      });
    }

    const { title, amount, source, date, description } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof source !== "string" ||
      !source.trim() ||
      amount === undefined ||
      amount === null ||
      amount === ""
    ) {
      return res.status(400).json({
        success: false,
        message: "Title, amount, and source are required",
      });
    }

    const trimmedTitle = title.trim();
    const trimmedSource = source.trim();

    if (trimmedTitle.length < 2 || trimmedTitle.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Title must be between 2 and 100 characters",
      });
    }

    if (trimmedSource.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Source cannot exceed 50 characters",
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

    let parsedDate = new Date();

    if (date !== undefined) {
      if (typeof date !== "string" || !date.trim()) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid date",
        });
      }

      parsedDate = parseIncomeDate(date);

      if (!parsedDate) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid date",
        });
      }
    }

    if (
      description !== undefined &&
      (typeof description !== "string" || description.length > 500)
    ) {
      return res.status(400).json({
        success: false,
        message: "Description must be text and cannot exceed 500 characters",
      });
    }

    const income = await Income.create({
      user: req.user.id,
      title: trimmedTitle,
      amount: numericAmount,
      source: trimmedSource,
      date: parsedDate,
      description: description ? description.trim() : "",
    });

    return res.status(201).json({
      success: true,
      message: "Income created successfully",
      income,
    });
  } catch (error) {
    console.error("Create income error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create income",
    });
  }
};

// GET ALL INCOME RECORDS
const getIncomes = async (req, res) => {
  try {
    const incomes = await Income.find({
      user: req.user.id,
    }).sort({ date: -1 });

    return res.status(200).json({
      success: true,
      count: incomes.length,
      incomes,
    });
  } catch (error) {
    console.error("Get incomes error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch income records",
    });
  }
};

// UPDATE INCOME
const updateIncome = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid income ID",
      });
    }

    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request body",
      });
    }

    const allowedFields = ["title", "amount", "source", "date", "description"];

    const hasAllowedField = allowedFields.some((field) =>
      Object.prototype.hasOwnProperty.call(req.body, field)
    );

    if (!hasAllowedField) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one field to update",
      });
    }

    const { title, amount, source, date, description } = req.body;

    const income = await Income.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!income) {
      return res.status(404).json({
        success: false,
        message: "Income record not found",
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

      income.title = title.trim();
    }

    if (source !== undefined) {
      if (
        typeof source !== "string" ||
        !source.trim() ||
        source.trim().length > 50
      ) {
        return res.status(400).json({
          success: false,
          message: "Source must contain 1 to 50 characters",
        });
      }

      income.source = source.trim();
    }

    if (amount !== undefined) {
      const numericAmount = Number(amount);

      if (
        amount === null ||
        amount === "" ||
        !Number.isFinite(numericAmount) ||
        numericAmount <= 0 ||
        numericAmount > 1000000000000
      ) {
        return res.status(400).json({
          success: false,
          message: "Amount must be greater than zero and within the allowed limit",
        });
      }

      income.amount = numericAmount;
    }

    if (date !== undefined) {
      if (typeof date !== "string" || !date.trim()) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid date",
        });
      }

      const parsedDate = parseIncomeDate(date);

      if (!parsedDate) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid date",
        });
      }

      income.date = parsedDate;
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

      income.description = description.trim();
    }

    await income.save();

    return res.status(200).json({
      success: true,
      message: "Income updated successfully",
      income,
    });
  } catch (error) {
    console.error("Update income error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update income",
    });
  }
};

// DELETE INCOME
const deleteIncome = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid income ID",
      });
    }

    const income = await Income.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!income) {
      return res.status(404).json({
        success: false,
        message: "Income record not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Income deleted successfully",
      income,
    });
  } catch (error) {
    console.error("Delete income error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to delete income",
    });
  }
};

module.exports = {
  createIncome,
  getIncomes,
  updateIncome,
  deleteIncome,
};
