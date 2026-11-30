const Order = require('../models/order.model');
const { notFound } = require('../utils/api-error');
const { presentOrder } = require('../utils/presenters');

async function getOrder(id) {
  const order = await Order.findById(id).lean();
  if (!order) throw notFound('Order not found');

  return presentOrder(order);
}

module.exports = { getOrder };
