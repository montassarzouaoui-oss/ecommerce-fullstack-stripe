const Order = require('../models/order.model');
const { ApiError, notFound } = require('../utils/api-error');
const { presentOrder } = require('../utils/presenters');

/**
 * A guest order is readable by whoever has its id (the page Stripe returns to);
 * an account's order only by that account.
 */
async function getOrder(id, userId) {
  const order = await Order.findById(id).lean();
  if (!order || (order.user && String(order.user) !== userId)) {
    throw notFound('Order not found');
  }

  return presentOrder(order);
}

/**
 * Newest first: the account's orders when signed in, otherwise the guest orders of a cart.
 * Replaced (cancelled) checkouts are left out.
 */
async function listOrders({ cartId }, userId) {
  if (!userId && !cartId) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'A cartId is required');
  }

  const owner = userId ? { user: userId } : { cartId, user: { $exists: false } };
  const orders = await Order.find({ ...owner, status: { $ne: 'cancelled' } })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return { data: orders.map(presentOrder) };
}

module.exports = { getOrder, listOrders };
