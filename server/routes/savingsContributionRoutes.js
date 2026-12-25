
const express = require("express");
const protect = require("../middleware/authMiddleware");

const {
  addContribution,
  getContributions,
} = require("../controllers/savingsContributionController");

const router = express.Router();

router.use(protect);

router.post("/:goalId", addContribution);
router.get("/:goalId", getContributions);

module.exports = router;
