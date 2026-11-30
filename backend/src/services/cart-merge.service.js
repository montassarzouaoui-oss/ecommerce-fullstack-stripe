const mongoose = require('mongoose');
const Cart = require('../models/cart.model');
const Order = require('../models/order.model');
const Product = require('../models/product.model');
const { presentCart } = require('../utils/presenters');

const notExpired = () => ({ expiresAt: { $gt: new Date() } });

/** Adds the guest lines to the user's cart, without exceeding the stock. */
async function addLines(target, source, session) {
  for (const { product, quantity, priceAtAdd } of source.items) {
    const found = await Product.findById(product).session(session);
    if (!found) continue;

    const line = target.items.find((item) => String(item.product) === String(product));
    const current = line?.quantity ?? 0;
    // Never lowers what the user's cart already holds.
    const merged = Math.max(current, Math.min(found.stock, current + quantity));

    if (line) line.quantity = merged;
    else if (merged > 0) target.items.push({ product, quantity: merged, priceAtAdd });
  }
}

/**
 * Called after signing in: the guest cart and guest orders become the user's.
 * Returns the user's cart, or null if there is none yet.
 */
async function mergeCarts(userId, guestCartId) {
  let cart = null;

  await mongoose.connection.transaction(async (session) => {
    await Cart.deleteMany({ user: userId, expiresAt: { $lte: new Date() } }, { session });
    cart = await Cart.findOne({ user: userId, ...notExpired() }).session(session);
    if (!guestCartId || cart?.cartId === guestCartId) return;

    const guest = await Cart.findOne({ cartId: guestCartId }).session(session);
    // A cart that belongs to somebody else is left alone.
    if (guest?.user) return;

    if (guest && guest.expiresAt > new Date()) {
      if (cart) {
        await addLines(cart, guest, session);
        await cart.save({ session });
        await guest.deleteOne({ session });
      } else {
        guest.user = userId;
        cart = await guest.save({ session });
      }
    }

    await Order.updateMany(
      { cartId: guestCartId, user: { $exists: false } },
      { user: userId, cartId: cart?.cartId ?? guestCartId },
      { session },
    );
  });

  return { cart: cart ? presentCart(await cart.populate('items.product')) : null };
}

module.exports = { mergeCarts };
