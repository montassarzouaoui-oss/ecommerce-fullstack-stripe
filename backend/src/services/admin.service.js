const { getStripe } = require('../config/stripe');
const Order = require('../models/order.model');
const Product = require('../models/product.model');
const User = require('../models/user.model');
const { cancelCashOrder } = require('./cash-order.service');
const { ApiError, notFound } = require('../utils/api-error');
const {
  CATEGORY_IMAGES,
  CURRENCY,
  DELIVERY_STEPS,
  LOW_STOCK,
  OPEN_ORDER_STATUSES,
  ORDER_STATUSES,
} = require('../utils/constants');
const { maskCustomer, maskEmail, shortName } = require('../utils/masking');
const { presentOrder, presentProduct } = require('../utils/presenters');

const PAGE_SIZE = 20;

// Unlike the shop, the back office sees every stored field as it is.
const presentAdminProduct = (product) => ({
  ...presentProduct(product),
  oldPrice: product.oldPrice ?? null,
  incoming: Boolean(product.incoming),
  trending: Boolean(product.trending),
});

const presentAdminOrder = (order) => ({
  ...presentOrder(order),
  customer: maskCustomer(order.customer),
});

const page = (data, current, total) => ({
  data,
  pagination: {
    page: current,
    limit: PAGE_SIZE,
    total,
    totalPages: Math.ceil(total / PAGE_SIZE),
  },
});

/** The figures of the first screen. */
async function getOverview() {
  const [products, soldOut, lowStock, customers, byStatus, revenue, recent, restock] =
    await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ stock: 0, incoming: { $ne: true } }),
      Product.countDocuments({ stock: { $gt: 0, $lte: LOW_STOCK } }),
      User.countDocuments(),
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      // Dinar orders only: older euro orders cannot be added to them.
      Order.aggregate([
        { $match: { status: 'paid', currency: CURRENCY } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      Order.find().sort({ createdAt: -1 }).limit(5).lean(),
      Product.find({ stock: { $lte: LOW_STOCK }, incoming: { $ne: true } })
        .sort({ stock: 1, name: 1 })
        .limit(8)
        .lean(),
    ]);

  const orders = Object.fromEntries(ORDER_STATUSES.map((status) => [status, 0]));
  for (const { _id, count } of byStatus) orders[_id] = count;

  return {
    products,
    soldOut,
    lowStock,
    customers,
    orders,
    revenue: revenue[0]?.total ?? 0,
    currency: CURRENCY,
    recentOrders: recent.map(presentAdminOrder),
    restock: restock.map(presentAdminProduct),
  };
}

/** Characters with a meaning in a regular expression are matched literally. */
const literal = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Each product has exactly one of these states: they never overlap.
const STOCK_FILTERS = {
  available: { stock: { $gt: LOW_STOCK } },
  low: { stock: { $gt: 0, $lte: LOW_STOCK } },
  soldOut: { stock: 0, incoming: { $ne: true } },
  incoming: { incoming: true },
};

async function listProducts({ search, category, status, page: current }) {
  const filter = { ...STOCK_FILTERS[status] };
  if (category) filter.category = category;
  if (search) {
    const match = new RegExp(literal(search), 'i');
    filter.$or = [{ name: match }, { reference: match }, { brand: match }];
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort({ createdAt: -1, name: 1 })
      .skip((current - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return page(products.map(presentAdminProduct), current, total);
}

/** Rules that involve two fields, checked with the values the product will have. */
function assertConsistent(product) {
  const refuse = (field, message) => {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid request', [{ field, message }]);
  };
  if (product.oldPrice !== null && product.oldPrice <= product.price) {
    refuse('body.oldPrice', 'must be above the current price');
  }
  if (product.incoming && product.stock > 0) {
    refuse('body.incoming', 'a product on its way cannot have stock yet');
  }
}

/** "Écran 24 pouces" -> "ecran-24-pouces", numbered if already taken. */
async function freeSlug(name) {
  const base =
    name
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'produit';

  let slug = base;
  for (let number = 2; await Product.exists({ slug }); number += 1) {
    slug = `${base}-${number}`;
  }
  return slug;
}

async function createProduct(fields) {
  const product = new Product({
    ...fields,
    imageUrl: fields.imageUrl || CATEGORY_IMAGES[fields.category],
    slug: await freeSlug(fields.name),
  });
  product.reference = `ADM-${String(product._id).slice(-6).toUpperCase()}`;
  assertConsistent(product);
  await product.save();

  return presentAdminProduct(product);
}

async function findProduct(id) {
  const product = await Product.findById(id);
  if (!product) throw notFound('Product not found');
  return product;
}

async function updateProduct(id, changes) {
  const product = await findProduct(id);
  product.set(changes);
  if (!product.imageUrl) product.imageUrl = CATEGORY_IMAGES[product.category];
  assertConsistent(product);
  await product.save();

  return presentAdminProduct(product);
}

/** Past orders keep their own copy of the product; carts simply stop showing it. */
async function deleteProduct(id) {
  const product = await findProduct(id);
  await product.deleteOne();
}

async function listOrders({ status, page: current }) {
  const filter = status ? { status } : {};
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((current - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean(),
    Order.countDocuments(filter),
  ]);

  return page(orders.map(presentAdminOrder), current, total);
}

// A payment in one of these states has been sent: its order must not be cancelled.
const SUBMITTED = ['succeeded', 'processing', 'requires_capture'];

/**
 * Cancels an unpaid order, and its payment at Stripe so that it can no longer be paid.
 * There is deliberately no way to mark an order as paid: only the webhook does that.
 */
async function cancelOrder(id) {
  const order = await Order.findById(id);
  if (!order) throw notFound('Order not found');

  if (order.status === 'confirmed') {
    const cancelled = await cancelCashOrder(order._id);
    if (cancelled) return presentAdminOrder(cancelled);
  }
  if (!OPEN_ORDER_STATUSES.includes(order.status)) {
    throw new ApiError(409, 'ORDER_NOT_OPEN', 'Only an unpaid order can be cancelled');
  }

  if (order.stripePaymentIntentId) {
    const stripe = getStripe();
    const intent = await stripe.paymentIntents.retrieve(order.stripePaymentIntentId);
    if (SUBMITTED.includes(intent.status)) {
      throw new ApiError(409, 'PAYMENT_ALREADY_SUBMITTED', 'A payment was already sent');
    }
    if (intent.status !== 'canceled') await stripe.paymentIntents.cancel(intent.id);
  }

  // The condition again: the webhook may have marked it paid in the meantime.
  const cancelled = await Order.findOneAndUpdate(
    { _id: id, status: { $in: OPEN_ORDER_STATUSES } },
    { status: 'cancelled' },
    { returnDocument: 'after' },
  );
  if (!cancelled) {
    throw new ApiError(409, 'ORDER_NOT_OPEN', 'Only an unpaid order can be cancelled');
  }
  return presentAdminOrder(cancelled);
}

/** Moves a paid order one step further: prepared, then shipped, then delivered. */
async function advanceOrder(id) {
  const order = await Order.findById(id).lean();
  if (!order) throw notFound('Order not found');

  const refuse = () => {
    throw new ApiError(409, 'ORDER_NOT_ADVANCEABLE', 'This order has no next step');
  };
  const next = DELIVERY_STEPS[DELIVERY_STEPS.indexOf(order.delivery) + 1];
  if (!['paid', 'confirmed'].includes(order.status) || !next) refuse();

  const now = new Date();
  // A cash order is paid when the parcel is handed over.
  const collected =
    next === 'delivered' && order.status === 'confirmed' ? { status: 'paid', paidAt: now } : {};

  // Matching the current step as well: two clicks at once cannot skip one.
  const advanced = await Order.findOneAndUpdate(
    { _id: id, status: order.status, delivery: order.delivery ?? { $exists: false } },
    { delivery: next, [`${next}At`]: now, ...collected },
    { returnDocument: 'after' },
  );
  if (!advanced) refuse();

  return presentAdminOrder(advanced);
}

async function listCustomers({ page: current }) {
  const [users, total] = await Promise.all([
    User.find()
      .sort({ createdAt: -1 })
      .skip((current - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean(),
    User.countDocuments(),
  ]);
  const counts = await Order.aggregate([
    { $match: { user: { $in: users.map((user) => user._id) } } },
    { $group: { _id: '$user', count: { $sum: 1 } } },
  ]);
  const ordersOf = new Map(counts.map(({ _id, count }) => [String(_id), count]));

  return page(
    users.map((user) => ({
      id: String(user._id),
      name: shortName(user.name),
      email: maskEmail(user.email),
      google: Boolean(user.googleId),
      orders: ordersOf.get(String(user._id)) ?? 0,
      createdAt: user.createdAt,
    })),
    current,
    total,
  );
}

module.exports = {
  getOverview,
  listProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  listOrders,
  cancelOrder,
  advanceOrder,
  listCustomers,
};
