const express = require("express");
const protect = require("../middleware/authMiddleware");

const {
  createExpense,
  getExpenses,
  updateExpense,
  deleteExpense,
  getExpenseSummary,
} = require("../controllers/expenseController");

const router = express.Router();

// Protect all expense routes
router.use(protect);

// Create an expense
router.post("/", createExpense);

// Get all expenses
router.get("/", getExpenses);

// Get expense summary
router.get("/summary", getExpenseSummary);

// Update an expense
router.put("/:id", updateExpense);

// Delete an expense
router.delete("/:id", deleteExpense);

module.exports = router;
