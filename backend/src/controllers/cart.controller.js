const cartService = require('../services/cart.service');
const { mergeCarts } = require('../services/cart-merge.service');

async function create(req, res) {
  const cart = await cartService.createCart(req.user?.id);
  res.status(201).location(`/api/cart/${cart.cartId}`).json(cart);
}

async function get(req, res) {
  res.json(await cartService.getCart(req.validated.params.cartId, req.user?.id));
}

async function addItem(req, res) {
  const { params, body } = req.validated;
  const { cart, created } = await cartService.addItem(params.cartId, body, req.user?.id);
  // 201 for a new line, 200 when an existing quantity increased.
  res.status(created ? 201 : 200).json(cart);
}

async function updateItem(req, res) {
  const { params, body } = req.validated;
  const { cartId, productId } = params;
  res.json(await cartService.updateItem(cartId, productId, body.quantity, req.user?.id));
}

async function removeItem(req, res) {
  const { cartId, productId } = req.validated.params;
  res.json(await cartService.removeItem(cartId, productId, req.user?.id));
}

async function clear(req, res) {
  res.json(await cartService.clearCart(req.validated.params.cartId, req.user?.id));
}

async function merge(req, res) {
  res.json(await mergeCarts(req.user.id, req.validated.body.cartId));
}

module.exports = { create, get, addItem, updateItem, removeItem, clear, merge };
