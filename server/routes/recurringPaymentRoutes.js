const express = require("express");
const protect = require("../middleware/authMiddleware");

const {
  createRecurringPayment,
  getRecurringPayments,
  updateRecurringPayment,
  deleteRecurringPayment,
  markRecurringPaymentPaid,
} = require("../controllers/recurringPaymentController");

const router = express.Router();

// Protect all recurring payment routes
router.use(protect);
router.post("/:id/mark-paid", markRecurringPaymentPaid);
// Create a recurring payment
router.post("/", createRecurringPayment);

// Get all recurring payments
router.get("/", getRecurringPayments);

// Update a recurring payment
router.put("/:id", updateRecurringPayment);

// Delete a recurring payment
router.delete("/:id", deleteRecurringPayment);

module.exports = router;
