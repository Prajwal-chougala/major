const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    mobile: {
      type: String,
      trim: true,
      index: true,
    },

    // Legacy mobile field for backward compatibility
    mobileNumber: {
      type: String,
      trim: true,
    },

    passwordHash: {
      type: String,
      select: false,
    },
    
    // Legacy password field for backward compatibility
    password: {
      type: String,
      select: false,
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    ratePerKWh: {
      type: Number,
      default: 8,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("User", userSchema);