
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");

const app = express();

const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

// Security headers
app.use(helmet());

// Login and registration rate limiter
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later.",
  },
});

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({
  extended: false,
  limit: "10kb",
  parameterLimit: 100
}));

// API Routes
app.use("/api/auth", authLimiter, require("./routes/authRoutes"));
app.use("/api/expenses", require("./routes/expenseRoutes"));
app.use("/api/income", require("./routes/incomeRoutes"));
app.use(
  "/api/recurring-payments",
  require("./routes/recurringPaymentRoutes")
);
app.use(
  "/api/financial-planner",
  require("./routes/financialPlannerRoutes")
);
app.use("/api/savings-goals", require("./routes/savingsGoalRoutes"));
app.use(
  "/api/savings-contributions",
  require("./routes/savingsContributionRoutes")
);

// Authentication check
const protect = require("./middleware/authMiddleware");

app.get("/api/auth/me", protect, (req, res) => {
  res.status(200).json({
    success: true,
    message: "You are authenticated",
    userId: req.user.id,
  });
});

// Root route
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "SmartSpend API is running",
  });
});

// Handle invalid routes
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.originalUrl}`,
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Server Error:", err.message);

  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.status || err.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500
        ? "Internal server error"
        : err.message,
  });
});

// Server startup
// Server startup
const PORT = Number(process.env.PORT) || 5000;

const startServer = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing in environment variables");
    }

    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      throw new Error("JWT_SECRET must contain at least 32 characters");
    }

    await connectDB();
    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`SmartSpend server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start SmartSpend server:", error.message);
    process.exit(1);
  }
};

startServer();