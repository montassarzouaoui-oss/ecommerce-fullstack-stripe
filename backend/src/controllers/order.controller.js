const orderService = require('../services/order.service');

async function getById(req, res) {
  // The status changes while the customer waits: never serve a cached copy.
  res.set('Cache-Control', 'no-store');
  const { params, query } = req.validated;
  res.json(await orderService.getOrder(params.id, { userId: req.user?.id, cartId: query.cartId }));
}

async function list(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await orderService.listOrders(req.validated.query, req.user?.id));
}

async function track(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await orderService.trackOrder(req.validated.params.number));
}

module.exports = { getById, list, track };
