const mongoose = require('mongoose');
const {
  ORDER_STATUSES,
  DELIVERY_STEPS,
  PAYMENT_METHODS,
  OPEN_ORDER_STATUSES,
  CURRENCY,
  CHARGE_CURRENCY,
} = require('../utils/constants');
const { newOrderNumber } = require('../utils/order-number');
const { integerField, amountField } = require('./fields');

// A copy of what was bought, frozen at purchase time.
const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    price: amountField(),
    quantity: integerField(1),
  },
  { _id: false },
);

// Who ordered and where to deliver, as typed at checkout.
const customerSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, required: true },
  },
  { _id: false },
);

// What the card is charged, frozen with the order: a later rate change cannot alter it.
const chargeSchema = new mongoose.Schema(
  {
    amount: amountField(),
    currency: { type: String, required: true, enum: [CHARGE_CURRENCY] },
  },
  { _id: false },
);

function matchesItems(totalAmount) {
  const sum = this.items.reduce((total, item) => total + item.price * item.quantity, 0);
  return totalAmount === sum;
}

const orderSchema = new mongoose.Schema(
  {
    // What the customer keeps to follow the order. Absent on the oldest orders.
    number: { type: String },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    // The cart to empty once the payment is confirmed.
    cartId: { type: String, required: true },
    // Fingerprint of the cart content and prices: the same checkout reuses the same order.
    checkoutKey: { type: String },
    customer: { type: customerSchema },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (items) => items.length > 0,
        message: 'an order needs at least one item',
      },
    },
    totalAmount: {
      ...amountField(),
      validate: [
        amountField().validate,
        { validator: matchesItems, message: 'totalAmount must equal the sum of the items' },
      ],
    },
    // Orders placed before the switch to dinars are in euros and have no "charge".
    currency: {
      type: String,
      required: true,
      enum: [CURRENCY, CHARGE_CURRENCY],
      default: CURRENCY,
    },
    charge: { type: chargeSchema },
    // Set after the PaymentIntent is created, so it is absent on a brand new order.
    stripePaymentIntentId: { type: String },
    status: { type: String, required: true, enum: ORDER_STATUSES, default: 'pending' },
    paidAt: { type: Date },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, default: 'card' },
    // Where a paid order stands; absent until it is being prepared.
    delivery: { type: String, enum: DELIVERY_STEPS },
    preparingAt: { type: Date },
    shippedAt: { type: Date },
    deliveredAt: { type: Date },
    // One per gift card or subscription bought, created when the order is paid.
    codes: {
      type: [{ _id: false, name: { type: String, required: true }, code: String }],
      default: undefined,
    },
    // When the confirmation e-mail was sent.
    emailedAt: { type: Date },
    // Products that ran out between checkout and payment: to restock or refund.
    stockShortages: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
  },
  { timestamps: true },
);

orderSchema.pre('validate', function giveNumber() {
  this.number ??= newOrderNumber();
});

orderSchema.index(
  { number: 1 },
  { unique: true, partialFilterExpression: { number: { $type: 'string' } } },
);
// Unique only when present: several orders may still have no PaymentIntent.
orderSchema.index(
  { stripePaymentIntentId: 1 },
  { unique: true, partialFilterExpression: { stripePaymentIntentId: { $type: 'string' } } },
);
// At most one unpaid order per checkout, even if two requests arrive together.
orderSchema.index(
  { checkoutKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      checkoutKey: { $type: 'string' },
      status: { $in: OPEN_ORDER_STATUSES },
    },
  },
);
// "My orders", newest first (bonus order tracking).
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ cartId: 1, createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
