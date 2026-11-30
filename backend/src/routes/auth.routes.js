const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const env = require('../config/env');
const authController = require('../controllers/auth.controller');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { ApiError } = require('../utils/api-error');
const schemas = require('../utils/schemas');

const router = Router();

// Slows down password guessing: a limited number of attempts per address.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.nodeEnv === 'test' ? 1000 : 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: () => {
    throw new ApiError(429, 'TOO_MANY_REQUESTS', 'Too many attempts, try again later');
  },
});

router.get('/config', authController.config);
router.post(
  '/register',
  limiter,
  validate({ body: schemas.registerBody }),
  authController.register,
);
router.post('/login', limiter, validate({ body: schemas.loginBody }), authController.login);
router.post('/google', limiter, validate({ body: schemas.googleBody }), authController.google);
router.get('/me', requireAuth, authController.me);

module.exports = router;
