const { Router } = require('express');
const productController = require('../controllers/product.controller');
const validate = require('../middleware/validate');
const { facetQuery, productParams, productQuery } = require('../utils/schemas');

const router = Router();

router.get('/', validate({ query: productQuery }), productController.list);
// Before "/:id", which would otherwise read "facets" as an identifier.
router.get('/facets', validate({ query: facetQuery }), productController.facets);
router.get('/:id', validate({ params: productParams }), productController.getById);

module.exports = router;
