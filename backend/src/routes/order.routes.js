const { Router } = require('express');
const orderController = require('../controllers/order.controller');
const { optionalAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { orderParams, orderQuery } = require('../utils/schemas');

const router = Router();

router.use(optionalAuth);
router.get('/', validate({ query: orderQuery }), orderController.list);
router.get('/:id', validate({ params: orderParams, query: orderQuery }), orderController.getById);

module.exports = router;
