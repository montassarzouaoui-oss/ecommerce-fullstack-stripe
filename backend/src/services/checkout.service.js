const { createHash } = require('node:crypto');
const { getStripe } = require('../config/stripe');
const Order = require('../models/order.model');
const { ApiError } = require('../utils/api-error');
const {
  CHARGE_CURRENCY,
  MILLIMES_PER_EURO,
  MIN_CHARGE_CENTS,
  OPEN_ORDER_STATUSES,
} = require('../utils/constants');
const { toChargeCents } = require('../utils/money');
const { findCart, assertInStock } = require('./cart.service');

// The customer has already paid, or the bank is processing the payment.
const SUBMITTED_INTENT_STATUSES = ['succeeded', 'processing'];

const open = { status: { $in: OPEN_ORDER_STATUSES } };

const alreadySubmitted = (order) =>
  new ApiError(409, 'PAYMENT_ALREADY_SUBMITTED', 'A payment was already submitted for this cart', {
    orderId: String(order._id),
  });

/** Builds the order lines from current database prices. Nothing comes from the client. */
async function buildItems(cartId, userId) {
  const cart = await findCart(cartId, userId);
  await cart.populate('items.product');

  if (cart.items.length === 0) {
    throw new ApiError(409, 'EMPTY_CART', 'The cart is empty');
  }

  return cart.items.map(({ product, quantity }) => {
    if (!product) {
      throw new ApiError(409, 'PRODUCT_UNAVAILABLE', 'A product in the cart no longer exists');
    }
    assertInStock(product, quantity);

    return { product: product._id, name: product.name, price: product.price, quantity };
  });
}

function fingerprint(cartId, items) {
  const lines = items.map((item) => `${item.product}:${item.price}:${item.quantity}`).sort();
  return createHash('sha256')
    .update([cartId, MILLIMES_PER_EURO, ...lines].join('|'))
    .digest('hex');
}

/** Cancels unpaid orders made from an earlier content of this cart. */
async function cancelOutdatedOrders(cartId, checkoutKey) {
  const outdated = await Order.find({ cartId, checkoutKey: { $ne: checkoutKey }, ...open });

  for (const order of outdated) {
    if (order.stripePaymentIntentId) {
      const stripe = getStripe();
      try {
        await stripe.paymentIntents.cancel(order.stripePaymentIntentId);
      } catch (error) {
        const intent = await stripe.paymentIntents.retrieve(order.stripePaymentIntentId);
        // Never start a second payment while the first one may take the money.
        if (SUBMITTED_INTENT_STATUSES.includes(intent.status)) throw alreadySubmitted(order);
        if (intent.status !== 'canceled') throw error;
      }
    }
    await Order.updateOne({ _id: order._id, ...open }, { status: 'cancelled' });
  }
}

async function findOrCreateOrder({ cartId, userId, customer, checkoutKey, items }) {
  const existing = await Order.findOne({ checkoutKey, ...open });
  if (existing) return { order: existing, created: false };

  const totalAmount = items.reduce((total, item) => total + item.price * item.quantity, 0);
  const charge = { amount: toChargeCents(totalAmount), currency: CHARGE_CURRENCY };
  if (charge.amount < MIN_CHARGE_CENTS) {
    throw new ApiError(409, 'AMOUNT_TOO_SMALL', 'The total is below the minimum card payment');
  }

  try {
    const order = await Order.create({
      cartId,
      user: userId,
      customer,
      checkoutKey,
      items,
      totalAmount,
      charge,
    });
    return { order, created: true };
  } catch (error) {
    // A simultaneous request created it first (unique index).
    if (error.code !== 11000) throw error;
    return { order: await Order.findOne({ checkoutKey, ...open }), created: false };
  }
}

function createIntent(order) {
  const orderId = String(order._id);

  return getStripe().paymentIntents.create(
    {
      amount: order.charge.amount,
      currency: order.charge.currency,
      automatic_payment_methods: { enabled: true },
      metadata: { orderId },
    },
    // Repeating the request for this order returns the same PaymentIntent.
    { idempotencyKey: `order-${orderId}` },
  );
}

/**
 * Prepares the payment of a cart: one pending order and one PaymentIntent.
 * Calling it again for an unchanged cart returns the same ones.
 */
async function createPaymentIntent(cartId, { userId, customer, retry = true } = {}) {
  const items = await buildItems(cartId, userId);
  const checkoutKey = fingerprint(cartId, items);

  await cancelOutdatedOrders(cartId, checkoutKey);
  const { order, created } = await findOrCreateOrder({
    cartId,
    userId,
    customer,
    checkoutKey,
    items,
  });

  const intent = order.stripePaymentIntentId
    ? await getStripe().paymentIntents.retrieve(order.stripePaymentIntentId)
    : await createIntent(order);

  if (SUBMITTED_INTENT_STATUSES.includes(intent.status)) throw alreadySubmitted(order);

  if (intent.status === 'canceled' && retry) {
    await Order.updateOne({ _id: order._id, ...open }, { status: 'cancelled' });
    return createPaymentIntent(cartId, { userId, customer, retry: false });
  }

  // Conditional update: it cannot overwrite a "paid" status set by the webhook meanwhile.
  await Order.updateOne(
    { _id: order._id, ...open },
    {
      status: 'pending',
      stripePaymentIntentId: intent.id,
      user: userId ?? order.user,
      // The details may have been corrected since the order was created.
      customer,
    },
  );

  return {
    created,
    payment: {
      clientSecret: intent.client_secret,
      orderId: String(order._id),
      amount: order.totalAmount,
      currency: order.currency,
      charge: { amount: order.charge.amount, currency: order.charge.currency },
    },
  };
}

module.exports = { createPaymentIntent, buildItems, cancelOutdatedOrders };
