const mongoose = require('mongoose');
const Cart = require('../models/cart.model');
const Order = require('../models/order.model');
const Product = require('../models/product.model');

/**
 * Everything that follows a successful payment, in one transaction:
 * the order becomes paid, the stock goes down and the cart is emptied.
 * Either all of it happens or none of it, so a retried event starts again cleanly.
 *
 * Returns the ids of the products that no longer had enough stock.
 */
async function fulfillOrder(orderId) {
  let shortages = [];

  // The callback runs again if two transactions collide, hence the reset.
  await mongoose.connection.transaction(async (session) => {
    shortages = [];

    // Matches only once: for a repeated event the order is already paid.
    const order = await Order.findOneAndUpdate(
      { _id: orderId, status: { $ne: 'paid' } },
      { status: 'paid', paidAt: new Date() },
      { session, returnDocument: 'after' },
    );
    if (!order) return;

    // One at a time: operations of a transaction must not run in parallel.
    for (const { product, quantity } of order.items) {
      // The condition and the decrement are one atomic operation: never below zero.
      const updated = await Product.findOneAndUpdate(
        { _id: product, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { session },
      );
      if (!updated) shortages.push(String(product));
    }

    // The money is taken, so the order stays paid and the shortage is recorded.
    if (shortages.length > 0) {
      await Order.updateOne({ _id: orderId }, { stockShortages: shortages }, { session });
    }

    // $inc on the version makes a cart change in progress fail instead of restoring items.
    await Cart.updateOne(
      { cartId: order.cartId },
      { $set: { items: [] }, $inc: { __v: 1 } },
      { session },
    );
  });

  return shortages;
}

module.exports = { fulfillOrder };
