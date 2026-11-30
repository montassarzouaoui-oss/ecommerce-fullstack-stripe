const { Router } = require('express');
const productController = require('../controllers/product.controller');
const validate = require('../middleware/validate');
const { productParams, productQuery } = require('../utils/schemas');

const router = Router();

router.get('/', validate({ query: productQuery }), productController.list);
router.get('/:id', validate({ params: productParams }), productController.getById);

module.exports = router;
