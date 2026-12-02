const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const env = require('../config/env');
const orderController = require('../controllers/order.controller');
const { optionalAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { ApiError } = require('../utils/api-error');
const { orderParams, orderQuery, trackParams } = require('../utils/schemas');

const router = Router();

// Numbers cannot be guessed in practice; this also stops anyone from trying.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.nodeEnv === 'test' ? 1000 : 60,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: () => {
    throw new ApiError(429, 'TOO_MANY_REQUESTS', 'Too many attempts, try again later');
  },
});

// Before optionalAuth: an expired session must not stop anyone from following an order.
router.get('/track/:number', limiter, validate({ params: trackParams }), orderController.track);

router.use(optionalAuth);
router.get('/', validate({ query: orderQuery }), orderController.list);
router.get('/:id', validate({ params: orderParams, query: orderQuery }), orderController.getById);

module.exports = router;
