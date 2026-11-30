const cartService = require('../services/cart.service');

async function create(req, res) {
  const cart = await cartService.createCart();
  res.status(201).location(`/api/cart/${cart.cartId}`).json(cart);
}

async function get(req, res) {
  res.json(await cartService.getCart(req.validated.params.cartId));
}

async function addItem(req, res) {
  const { params, body } = req.validated;
  const { cart, created } = await cartService.addItem(params.cartId, body);
  // 201 for a new line, 200 when an existing quantity increased.
  res.status(created ? 201 : 200).json(cart);
}

async function updateItem(req, res) {
  const { params, body } = req.validated;
  res.json(await cartService.updateItem(params.cartId, params.productId, body.quantity));
}

async function removeItem(req, res) {
  const { cartId, productId } = req.validated.params;
  res.json(await cartService.removeItem(cartId, productId));
}

async function clear(req, res) {
  res.json(await cartService.clearCart(req.validated.params.cartId));
}

module.exports = { create, get, addItem, updateItem, removeItem, clear };
