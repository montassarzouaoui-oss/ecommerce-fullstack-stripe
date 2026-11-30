const { Router } = require('express');
const orderController = require('../controllers/order.controller');
const validate = require('../middleware/validate');
const { orderParams, orderQuery } = require('../utils/schemas');

const router = Router();

router.get('/', validate({ query: orderQuery }), orderController.list);
router.get('/:id', validate({ params: orderParams }), orderController.getById);

module.exports = router;
