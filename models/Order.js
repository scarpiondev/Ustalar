const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    clientTelegramId: {
      type: Number,
      required: true,
      index: true
    },
    masterTelegramId: {
      type: Number,
      default: null
    },
    service: {
      type: String,
      enum: ["santexnik", "elektrik", "konditsioner"],
      required: true
    },
    address: {
      type: String,
      required: true
    },
    district: {
      type: String,
      default: ""
    },
    description: {
      type: String,
      default: ""
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "done", "cancelled"],
      default: "pending",
      index: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Order", orderSchema);