const checkoutService = require('../services/checkout.service');

async function createPaymentIntent(req, res) {
  const { cartId } = req.validated.body;
  const { created, payment } = await checkoutService.createPaymentIntent(cartId, {
    userId: req.user?.id,
  });
  // 201 for a new order, 200 when an unpaid one is reused.
  res.status(created ? 201 : 200).json(payment);
}

module.exports = { createPaymentIntent };
