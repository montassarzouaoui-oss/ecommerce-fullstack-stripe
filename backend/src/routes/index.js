const { Router } = require('express');
const cartRoutes = require('./cart.routes');
const healthRoutes = require('./health.routes');
const productRoutes = require('./product.routes');

const router = Router();

router.use('/health', healthRoutes);
router.use('/products', productRoutes);
router.use('/cart', cartRoutes);

module.exports = router;
