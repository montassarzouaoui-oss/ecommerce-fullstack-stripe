const { randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
const { CART_TTL_MS } = require('../utils/constants');
const { integerField, amountField } = require('./fields');

const cartItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: integerField(1),
    // For display only: checkout recomputes the total from current product prices.
    priceAtAdd: amountField(),
  },
  { _id: false },
);

const hasUniqueProducts = (items) =>
  new Set(items.map((item) => String(item.product))).size === items.length;

const cartSchema = new mongoose.Schema(
  {
    // Public identifier kept by the browser. Random, so carts cannot be guessed.
    cartId: { type: String, required: true, unique: true, default: () => randomUUID() },
    items: {
      type: [cartItemSchema],
      default: [],
      validate: {
        validator: hasUniqueProducts,
        message: 'a product can appear only once in a cart',
      },
    },
    // Set when the cart belongs to an account; guests have none.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    expiresAt: { type: Date, required: true, default: () => new Date(Date.now() + CART_TTL_MS) },
  },
  // optimisticConcurrency: saving a cart that changed since it was read fails,
  // so two simultaneous requests cannot overwrite each other.
  { timestamps: true, optimisticConcurrency: true },
);

// At most one cart per account.
cartSchema.index(
  { user: 1 },
  { unique: true, partialFilterExpression: { user: { $type: 'objectId' } } },
);

// TTL index: MongoDB deletes the cart once expiresAt has passed.
cartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Cart', cartSchema);
