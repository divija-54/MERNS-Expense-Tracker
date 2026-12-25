
const mongoose = require("mongoose");

const savingsGoalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    targetAmount: {
      type: Number,
      required: true,
      min: 0.01,
      max: 1e12,
    },

    currentAmount: {
  type: Number,
  default: 0,
  min: 0,
  max: 1e12,
  validate: {
    validator: function (value) {
      return value <= this.targetAmount;
    },
    message: "Current amount cannot exceed target amount",
  },
},

    targetDate: {
      type: Date,
      required: true,
    },

    category: {
      type: String,
      trim: true,
      default: "General",
      maxlength: 50,
    },

    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 500,
    },

    isCompleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

savingsGoalSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("SavingsGoal", savingsGoalSchema);
