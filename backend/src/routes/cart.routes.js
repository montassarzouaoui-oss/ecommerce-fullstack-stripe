const { Router } = require('express');
const cartController = require('../controllers/cart.controller');
const validate = require('../middleware/validate');
const schemas = require('../utils/schemas');

const router = Router();
const cart = validate({ params: schemas.cartParams });

router.post('/', cartController.create);
router.get('/:cartId', cart, cartController.get);
router.delete('/:cartId', cart, cartController.clear);

router.post(
  '/:cartId/items',
  validate({ params: schemas.cartParams, body: schemas.addItemBody }),
  cartController.addItem,
);
router.patch(
  '/:cartId/items/:productId',
  validate({ params: schemas.cartItemParams, body: schemas.updateItemBody }),
  cartController.updateItem,
);
router.delete(
  '/:cartId/items/:productId',
  validate({ params: schemas.cartItemParams }),
  cartController.removeItem,
);

module.exports = router;
