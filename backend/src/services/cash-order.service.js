// Orders paid in cash on delivery: no Stripe, so the order itself reserves the stock.
const mongoose = require('mongoose');
const Cart = require('../models/cart.model');
const Order = require('../models/order.model');
const Product = require('../models/product.model');
const { ApiError } = require('../utils/api-error');
const { DIGITAL_CATEGORY, MAX_OPEN_CASH_ORDERS } = require('../utils/constants');
const { findCart } = require('./cart.service');
const { buildItems, cancelOutdatedOrders } = require('./checkout.service');
const { sendOrderEmail } = require('./email.service');

const refuse = (code, message) => {
  throw new ApiError(409, code, message);
};

async function placeCashOrder(cartId, { userId, customer }) {
  // Its version is checked below: the same cart cannot be ordered twice.
  const cart = await findCart(cartId, userId);
  const version = cart.__v;
  const items = await buildItems(cartId, userId);

  // A code is delivered at once: it cannot be paid for later.
  const digital = await Product.exists({
    _id: { $in: items.map((item) => item.product) },
    category: DIGITAL_CATEGORY,
  });
  if (digital) refuse('CASH_NOT_AVAILABLE', 'Gift cards and subscriptions are paid by card');

  // Nothing is paid yet: this limits how much stock one person can hold.
  const waiting = await Order.countDocuments({
    status: 'confirmed',
    'customer.email': customer.email,
  });
  if (waiting >= MAX_OPEN_CASH_ORDERS) {
    refuse('TOO_MANY_CASH_ORDERS', 'Too many orders are already waiting for delivery');
  }

  // A card payment started earlier for this cart must not be completed as well.
  await cancelOutdatedOrders(cartId, null);

  let order;
  await mongoose.connection.transaction(async (session) => {
    for (const { product, quantity } of items) {
      const reserved = await Product.findOneAndUpdate(
        { _id: product, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { session },
      );
      if (!reserved) refuse('INSUFFICIENT_STOCK', 'Not enough stock');
    }

    const emptied = await Cart.updateOne(
      { cartId, __v: version },
      { $set: { items: [] }, $inc: { __v: 1 } },
      { session },
    );
    if (emptied.matchedCount === 0) refuse('CONFLICT', 'The cart changed, please retry');

    [order] = await Order.create(
      [
        {
          cartId,
          user: userId,
          customer,
          items,
          totalAmount: items.reduce((total, item) => total + item.price * item.quantity, 0),
          paymentMethod: 'cod',
          status: 'confirmed',
        },
      ],
      { session },
    );
  });

  await sendOrderEmail(order._id);
  return { orderId: String(order._id), number: order.number };
}

/** Cancels a cash order not yet delivered and puts its products back in stock. */
async function cancelCashOrder(id) {
  let cancelled;
  await mongoose.connection.transaction(async (session) => {
    cancelled = await Order.findOneAndUpdate(
      { _id: id, status: 'confirmed' },
      { status: 'cancelled' },
      { session, returnDocument: 'after' },
    );
    if (!cancelled) return;

    for (const { product, quantity } of cancelled.items) {
      await Product.updateOne({ _id: product }, { $inc: { stock: quantity } }, { session });
    }
  });
  return cancelled;
}

module.exports = { placeCashOrder, cancelCashOrder };
