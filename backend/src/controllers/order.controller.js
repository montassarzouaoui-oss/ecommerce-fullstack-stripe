const orderService = require('../services/order.service');

async function getById(req, res) {
  // The status changes while the customer waits: never serve a cached copy.
  res.set('Cache-Control', 'no-store');
  res.json(await orderService.getOrder(req.validated.params.id, req.user?.id));
}

async function list(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await orderService.listOrders(req.validated.query, req.user?.id));
}

module.exports = { getById, list };
