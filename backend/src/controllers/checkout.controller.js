const cashOrderService = require('../services/cash-order.service');
const checkoutService = require('../services/checkout.service');

async function createPaymentIntent(req, res) {
  const { cartId, customer } = req.validated.body;
  const { created, payment } = await checkoutService.createPaymentIntent(cartId, {
    userId: req.user?.id,
    customer,
  });
  // 201 for a new order, 200 when an unpaid one is reused.
  res.status(created ? 201 : 200).json(payment);
}

async function cashOnDelivery(req, res) {
  const { cartId, customer } = req.validated.body;
  const order = await cashOrderService.placeCashOrder(cartId, { userId: req.user?.id, customer });
  res.status(201).json(order);
}

module.exports = { createPaymentIntent, cashOnDelivery };
