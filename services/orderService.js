const Order = require("../models/Order");
const User = require("../models/User");

async function createOrder(data) {
  const order = await Order.create(data);
  return order;
}

async function findMatchingMasters(service, district = "") {
  const query = {
    role: "master",
    service,
    isApproved: true
  };

  if (district) {
    query.district = district;
  }

  let masters = await User.find(query);

  if (!masters.length && district) {
    masters = await User.find({
      role: "master",
      service,
      isApproved: true
    });
  }

  return masters;
}

module.exports = {
  createOrder,
  findMatchingMasters
};