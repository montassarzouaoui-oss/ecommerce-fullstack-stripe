const Order = require('../models/order.model');
const { ApiError, notFound } = require('../utils/api-error');
const { presentOrder } = require('../utils/presenters');

/**
 * An account's order is readable only by that account. A guest order is readable by
 * whoever has its id (the page Stripe returns to), but the contact and delivery
 * details are included only if the caller also knows the cart it came from.
 */
async function getOrder(id, { userId, cartId }) {
  const order = await Order.findById(id).lean();
  if (!order || (order.user && String(order.user) !== userId)) {
    throw notFound('Order not found');
  }

  const isOwner = order.user ? true : order.cartId === cartId;
  return presentOrder(order, { withCustomer: isOwner });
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

  return { data: orders.map((order) => presentOrder(order, { withCustomer: true })) };
}

module.exports = { getOrder, listOrders };
