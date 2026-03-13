require("dotenv").config();
const express = require("express");
const connectDB = require("./config/db");
const bot = require("./bot/bot");
const User = require("./models/User");
const Order = require("./models/Order");

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Ustalar Marketplace MVP ishlayapti"
  });
});

app.get("/api/stats", async (req, res) => {
  try {
    const totalMasters = await User.countDocuments({ role: "master" });
    const totalClients = await User.countDocuments({ role: "client" });
    const totalOrders = await Order.countDocuments();
    const pendingOrders = await Order.countDocuments({ status: "pending" });
    const acceptedOrders = await Order.countDocuments({ status: "accepted" });

    res.json({
      totalMasters,
      totalClients,
      totalOrders,
      pendingOrders,
      acceptedOrders
    });
  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

async function startServer() {
  await connectDB();

  const PORT = process.env.PORT || 3000;

  app.listen(PORT, () => {
    console.log(`Server ${PORT} portda ishga tushdi`);
  });

  await bot.launch();
  console.log("Telegram bot ishga tushdi");

  process.once("SIGINT", () => bot.stop("SIGINT"));
  process.once("SIGTERM", () => bot.stop("SIGTERM"));
}

startServer();