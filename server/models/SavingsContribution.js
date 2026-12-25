
const mongoose = require("mongoose");

const savingsContributionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    goal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SavingsGoal",
      required: true,
      index: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 0.01,
      max: 1e12,
    },

    date: {
      type: Date,
      default: Date.now,
      required: true,
    },

    note: {
      type: String,
      trim: true,
      default: "",
      maxlength: 500,
    },
  },
  { timestamps: true }
);

savingsContributionSchema.index({
  user: 1,
  goal: 1,
  date: -1,
});

module.exports = mongoose.model(
  "SavingsContribution",
  savingsContributionSchema
);
