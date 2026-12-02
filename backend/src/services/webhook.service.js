const mongoose = require('mongoose');
const Order = require('../models/order.model');
const env = require('../config/env');
const { sendOrderEmail } = require('./email.service');
const { fulfillOrder } = require('./fulfillment.service');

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

async function handleSucceeded(order, intent) {
  // Orders from before the switch to dinars were charged their own total.
  const expected = order.charge ?? { amount: order.totalAmount, currency: order.currency };
  if (intent.amount_received !== expected.amount || intent.currency !== expected.currency) {
    log(`amount mismatch for order ${order.id}: left unpaid, check it in the Dashboard`);
    return;
  }

  const shortages = await fulfillOrder(order._id);
  // Sends once, and never fails the webhook.
  await sendOrderEmail(order._id);
  if (shortages.length > 0) {
    log(`order ${order.id} paid but out of stock for product(s) ${shortages.join(', ')}`);
  }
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
