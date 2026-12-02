const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const env = require('../config/env');
const adminController = require('../controllers/admin.controller');
const { requireAdmin } = require('../middleware/admin-auth');
const validate = require('../middleware/validate');
const { ApiError } = require('../utils/api-error');
const schemas = require('../utils/admin-schemas');

const router = Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.nodeEnv === 'test' ? 1000 : 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: () => {
    throw new ApiError(429, 'TOO_MANY_REQUESTS', 'Too many attempts, try again later');
  },
});

router.post('/login', limiter, validate({ body: schemas.loginBody }), adminController.login);

// Everything below needs the back office's token.
router.use(requireAdmin);

router.get('/overview', adminController.overview);
router.get('/products', validate({ query: schemas.productQuery }), adminController.listProducts);
router.post('/products', validate({ body: schemas.productBody }), adminController.createProduct);
router.patch(
  '/products/:id',
  validate({ params: schemas.idParams, body: schemas.productChanges }),
  adminController.updateProduct,
);
router.delete(
  '/products/:id',
  validate({ params: schemas.idParams }),
  adminController.deleteProduct,
);
router.get('/orders', validate({ query: schemas.orderQuery }), adminController.listOrders);
router.post(
  '/orders/:id/cancel',
  validate({ params: schemas.idParams }),
  adminController.cancelOrder,
);
router.post(
  '/orders/:id/advance',
  validate({ params: schemas.idParams }),
  adminController.advanceOrder,
);
router.get('/customers', validate({ query: schemas.pageQuery }), adminController.listCustomers);

module.exports = router;
