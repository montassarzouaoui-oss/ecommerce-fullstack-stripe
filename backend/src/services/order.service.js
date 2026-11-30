const Order = require('../models/order.model');
const { ApiError, notFound } = require('../utils/api-error');
const { presentOrder } = require('../utils/presenters');

async function getOrder(id) {
  const order = await Order.findById(id).lean();
  if (!order) throw notFound('Order not found');

  return presentOrder(order);
}

/** Orders of a cart, newest first. Replaced (cancelled) checkouts are left out. */
async function listOrders({ cartId }) {
  if (!cartId) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'A cartId is required');
  }

  const orders = await Order.find({ cartId, status: { $ne: 'cancelled' } })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return { data: orders.map(presentOrder) };
}

module.exports = { getOrder, listOrders };
