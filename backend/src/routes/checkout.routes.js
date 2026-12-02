const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const env = require('../config/env');
const checkoutController = require('../controllers/checkout.controller');
const { optionalAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { ApiError } = require('../utils/api-error');
const { checkoutBody } = require('../utils/schemas');

const router = Router();

router.post(
  '/create-payment-intent',
  optionalAuth,
  validate({ body: checkoutBody }),
  checkoutController.createPaymentIntent,
);

// These orders cost nothing to place: their number per visitor is limited.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.nodeEnv === 'test' ? 1000 : 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: () => {
    throw new ApiError(429, 'TOO_MANY_REQUESTS', 'Too many attempts, try again later');
  },
});

router.post(
  '/cash-on-delivery',
  limiter,
  optionalAuth,
  validate({ body: checkoutBody }),
  checkoutController.cashOnDelivery,
);

module.exports = router;
