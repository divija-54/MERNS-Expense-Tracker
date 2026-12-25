
const express = require("express");
const protect = require("../middleware/authMiddleware");
const {
  getMonthlyFinancialPlan,
  predictPurchaseDate,
} = require("../controllers/financialPlannerController");

const router = express.Router();

router.use(protect);

router.get("/", getMonthlyFinancialPlan);
router.get("/purchase-prediction", predictPurchaseDate);

module.exports = router;
