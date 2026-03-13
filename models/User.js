const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    telegramId: {
      type: Number,
      required: true,
      unique: true,
      index: true
    },
    fullName: {
      type: String,
      default: ""
    },
    phone: {
      type: String,
      default: ""
    },
    role: {
      type: String,
      enum: ["client", "master", ""],
      default: ""
    },
    service: {
      type: String,
      enum: ["santexnik", "elektrik", "konditsioner", ""],
      default: ""
    },
    city: {
      type: String,
      default: "Toshkent"
    },
    district: {
      type: String,
      default: ""
    },
    isApproved: {
      type: Boolean,
      default: true
    },
    rating: {
      type: Number,
      default: 5
    },
    step: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("User", userSchema);