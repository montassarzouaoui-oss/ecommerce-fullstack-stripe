const { Router } = require('express');
const orderController = require('../controllers/order.controller');
const validate = require('../middleware/validate');
const { orderParams } = require('../utils/schemas');

const router = Router();

router.get('/:id', validate({ params: orderParams }), orderController.getById);

module.exports = router;
