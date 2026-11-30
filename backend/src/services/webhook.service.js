const mongoose = require('mongoose');
const Cart = require('../models/cart.model');
const Order = require('../models/order.model');
const env = require('../config/env');

function log(message) {
  if (env.nodeEnv !== 'test') process.stderr.write(`Stripe webhook: ${message}\n`);
}

async function findOrder(intent) {
  const order = await Order.findOne({ stripePaymentIntentId: intent.id });
  if (order) return order;

  // Fallback if the API stopped before saving the PaymentIntent id on the order.
  const { orderId } = intent.metadata ?? {};
  if (!mongoose.isValidObjectId(orderId)) return null;

  return Order.findOneAndUpdate(
    { _id: orderId, stripePaymentIntentId: { $exists: false } },
    { stripePaymentIntentId: intent.id },
    { returnDocument: 'after' },
  );
}

async function emptyCartOnce(orderId) {
  const order = await Order.findOne({ _id: orderId, status: 'paid', cartClearedAt: null });
  if (!order) return;

  // $inc on the version makes a cart change that is in progress fail instead of restoring items.
  await Cart.updateOne({ cartId: order.cartId }, { $set: { items: [] }, $inc: { __v: 1 } });
  await Order.updateOne({ _id: orderId }, { cartClearedAt: new Date() });
}

async function handleSucceeded(order, intent) {
  if (intent.amount_received !== order.totalAmount || intent.currency !== order.currency) {
    log(`amount mismatch for order ${order.id}: left unpaid, check it in the Dashboard`);
    return;
  }

  // Changes nothing if the order is already paid, so a repeated event is harmless.
  await Order.updateOne({ _id: order._id, status: { $ne: 'paid' } }, { status: 'paid' });
  // Separate step: a retried event finishes it if the first attempt stopped halfway.
  await emptyCartOnce(order._id);
}

async function handleFailed(order) {
  // Only a pending order can fail: a late event never downgrades a paid one.
  await Order.updateOne({ _id: order._id, status: 'pending' }, { status: 'failed' });
}

const handlers = {
  'payment_intent.succeeded': handleSucceeded,
  'payment_intent.payment_failed': handleFailed,
};

/** Applies a verified Stripe event. Safe to call any number of times with the same event. */
async function handleEvent(event) {
  const handler = handlers[event.type];
  if (!handler) return;

  const intent = event.data.object;
  const order = await findOrder(intent);

  // Acknowledged anyway: retrying cannot help (e.g. events made by `stripe trigger`).
  if (!order) {
    log(`no order for ${intent.id} (${event.type})`);
    return;
  }

  await handler(order, intent);
}

module.exports = { handleEvent };
