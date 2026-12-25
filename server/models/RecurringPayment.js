
const mongoose = require("mongoose");

const recurringPaymentSchema = new mongoose.Schema(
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

    amount: {
      type: Number,
      required: true,
      min: 0.01,
      max: 1e12,
    },

    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },

    frequency: {
      type: String,
      enum: ["weekly", "monthly", "quarterly", "yearly"],
      required: true,
    },

    nextDueDate: {
      type: Date,
      required: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 500,
    },

    billingDay: {
      type: Number,
      min: 1,
      max: 31,
    },

    paymentHistory: [
      {
        dueDate: {
          type: Date,
          required: true,
        },

        paidAt: {
          type: Date,
          default: Date.now,
        },

        amount: {
  type: Number,
  required: true,
  min: 0.01,
  max: 1e12,
},
        expense: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Expense",
          required: true,
        },
      },
    ],
  },
  { timestamps: true }
);

recurringPaymentSchema.index({
  user: 1,
  nextDueDate: 1,
});
module.exports = mongoose.model(
  "RecurringPayment",
  recurringPaymentSchema
);
