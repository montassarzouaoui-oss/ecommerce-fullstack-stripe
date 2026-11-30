const { Router } = require('express');
const checkoutController = require('../controllers/checkout.controller');
const { optionalAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { checkoutBody } = require('../utils/schemas');

const router = Router();

router.post(
  '/create-payment-intent',
  optionalAuth,
  validate({ body: checkoutBody }),
  checkoutController.createPaymentIntent,
);

module.exports = router;
