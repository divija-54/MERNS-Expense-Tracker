
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Generate JWT token
const generateToken = (userId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
};

// Register new user
const register = async (req, res) => {
  try {
    
if (
  !req.body ||
  typeof req.body !== "object" ||
  Array.isArray(req.body)
) {
  return res.status(400).json({
    success: false,
    message: "Invalid request body",
  });
}

const { name, email, password } = req.body;

if (
  typeof name !== "string" ||
  typeof email !== "string" ||
  typeof password !== "string" ||
  !name.trim() ||
  !email.trim() ||
  !password ||
  Buffer.byteLength(password, "utf8") > 72
) {
  return res.status(400).json({
    success: false,
    message: "Please provide valid name, email, and password",
  });
}

if (name.trim().length < 2 || name.trim().length > 50) {
  return res.status(400).json({
    success: false,
    message: "Name must be between 2 and 50 characters",
  });
}

if (password.length < 8) {
  return res.status(400).json({
    success: false,
    message: "Password must contain at least 8 characters",
  });
}

const normalizedName = name.trim();
const normalizedEmail = email.trim().toLowerCase();

    // Validate name
    if (normalizedName.length < 2 || normalizedName.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Name must be between 2 and 50 characters",
      });
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
      normalizedEmail.length > 254 ||
      !emailRegex.test(normalizedEmail)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address",
      });
    }

    // Validate password
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long",
      });
    }

    // bcrypt has a 72-byte password limit
    if (Buffer.byteLength(password, "utf8") > 72) {
      return res.status(400).json({
        success: false,
        message: "Password must not exceed 72 bytes",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication service is not configured",
      });
    }

    // Check duplicate email
    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    // Create user
    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password,
    });

    const token = generateToken(user._id.toString());

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
      token,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    console.error("Registration error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to register user",
    });
  }
};

// Login existing user
const login = async (req, res) => {
  try {
    
if (
  !req.body ||
  typeof req.body !== "object" ||
  Array.isArray(req.body)
) {
  return res.status(400).json({
    success: false,
    message: "Invalid request body",
  });
}

const { email, password } = req.body;

if (
  typeof email !== "string" ||
  typeof password !== "string" ||
  !email.trim() ||
  !password ||
  Buffer.byteLength(password, "utf8") > 72
) {
  return res.status(400).json({
    success: false,
    message: "Please provide valid email and password",
  });
}

const normalizedEmail = email.trim().toLowerCase();


    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
      normalizedEmail.length > 254 ||
      !emailRegex.test(normalizedEmail)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication service is not configured",
      });
    }

    const user = await User.findOne({
  email: normalizedEmail,
}).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = generateToken(user._id.toString());

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
      token,
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to log in",
    });
  }
};

module.exports = { register, login };
