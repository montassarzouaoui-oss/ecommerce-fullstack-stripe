const Cart = require('../models/cart.model');
const Product = require('../models/product.model');
const { ApiError, notFound } = require('../utils/api-error');
const { CART_TTL_MS } = require('../utils/constants');
const { presentCart } = require('../utils/presenters');

/**
 * The cart, if the caller may use it: guest carts are open to whoever knows their id,
 * an account's cart only to that account.
 */
async function findCart(cartId, userId) {
  // MongoDB removes expired carts with a delay, so expiry is also checked here.
  const cart = await Cart.findOne({ cartId, expiresAt: { $gt: new Date() } });
  if (!cart || (cart.user && String(cart.user) !== userId)) throw notFound('Cart not found');

  return cart;
}

function findItem(cart, productId) {
  return cart.items.find((item) => String(item.product) === productId.toLowerCase());
}

async function findProduct(productId) {
  const product = await Product.findById(productId);
  if (!product) throw notFound('Product not found');

  return product;
}

function assertInStock(product, quantity) {
  if (quantity > product.stock) {
    throw new ApiError(409, 'INSUFFICIENT_STOCK', `Not enough stock for "${product.name}"`, {
      available: product.stock,
    });
  }
}

const present = async (cart) => presentCart(await cart.populate('items.product'));

/** Saves a changed cart and postpones its expiry. */
async function save(cart) {
  cart.expiresAt = new Date(Date.now() + CART_TTL_MS);
  await cart.save();

  return present(cart);
}

/** Creates a guest cart, or returns the account's cart, creating it if needed. */
async function createCart(userId) {
  if (!userId) return present(await Cart.create({}));

  const current = { user: userId, expiresAt: { $gt: new Date() } };
  const existing = await Cart.findOne(current);
  if (existing) return present(existing);

  await Cart.deleteMany({ user: userId, expiresAt: { $lte: new Date() } });
  try {
    return present(await Cart.create({ user: userId }));
  } catch (error) {
    // Created by a simultaneous request.
    if (error.code !== 11000) throw error;
    return present(await Cart.findOne(current));
  }
}

async function getCart(cartId, userId) {
  return present(await findCart(cartId, userId));
}

/** Adds a product, or increases its quantity if it is already in the cart. */
async function addItem(cartId, { productId, quantity }, userId) {
  const cart = await findCart(cartId, userId);
  const product = await findProduct(productId);
  const item = findItem(cart, productId);
  const newQuantity = (item?.quantity ?? 0) + quantity;

  assertInStock(product, newQuantity);

  if (item) {
    item.quantity = newQuantity;
  } else {
    cart.items.push({ product: product._id, quantity, priceAtAdd: product.price });
  }

  return { cart: await save(cart), created: !item };
}

/** Sets the quantity of a product already in the cart. */
async function updateItem(cartId, productId, quantity, userId) {
  const cart = await findCart(cartId, userId);
  const item = findItem(cart, productId);
  if (!item) throw notFound('This product is not in the cart');

  assertInStock(await findProduct(productId), quantity);
  item.quantity = quantity;

  return save(cart);
}

async function removeItem(cartId, productId, userId) {
  const cart = await findCart(cartId, userId);
  const item = findItem(cart, productId);
  if (!item) throw notFound('This product is not in the cart');

  cart.items.pull(item);

  return save(cart);
}

async function clearCart(cartId, userId) {
  const cart = await findCart(cartId, userId);
  cart.items = [];

  return save(cart);
}

module.exports = {
  createCart,
  getCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
  findCart,
  assertInStock,
};
