const { Router } = require('express');
const adminRoutes = require('./admin.routes');
const authRoutes = require('./auth.routes');
const cartRoutes = require('./cart.routes');
const checkoutRoutes = require('./checkout.routes');
const healthRoutes = require('./health.routes');
const orderRoutes = require('./order.routes');
const productRoutes = require('./product.routes');

const router = Router();

router.use('/health', healthRoutes);
router.use('/admin', adminRoutes);
router.use('/auth', authRoutes);
router.use('/products', productRoutes);
router.use('/cart', cartRoutes);
router.use('/checkout', checkoutRoutes);
router.use('/orders', orderRoutes);

module.exports = router;
