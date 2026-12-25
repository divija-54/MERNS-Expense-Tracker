
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const protect = (req, res, next) => {
  try {
    // Check whether authorization header exists
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: "Access denied. Please log in.",
      });
    }

    // Require the exact Bearer token format
    const tokenMatch = authHeader.match(/^Bearer\s+(\S+)$/i);

    if (!tokenMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid authorization format",
      });
    }

    const token = tokenMatch[1];

    // Check JWT secret configuration
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication service is not configured",
      });
    }

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Validate user ID from token
    if (
      !decoded ||
      typeof decoded.id !== "string" ||
      !mongoose.isObjectIdOrHexString(decoded.id)
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token",
      });
    }

    // Attach authenticated user information
    req.user = {
      id: decoded.id,
    };

    next();
  } catch (error) {
    console.error("Authentication error:", error.name);

    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Your session has expired. Please log in again.",
      });
    }

    return res.status(401).json({
      success: false,
      message: "Invalid authentication token",
    });
  }
};

module.exports = protect;
