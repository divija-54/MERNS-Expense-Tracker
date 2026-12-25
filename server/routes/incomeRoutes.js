const express = require("express");
const protect = require("../middleware/authMiddleware");

const {
  createIncome,
  getIncomes,
  updateIncome,
  deleteIncome,
} = require("../controllers/incomeController");

const router = express.Router();

// Protect all income routes
router.use(protect);

// Create income
router.post("/", createIncome);

// Get all income records
router.get("/", getIncomes);

// Update income
router.put("/:id", updateIncome);

// Delete income
router.delete("/:id", deleteIncome);

module.exports = router;
