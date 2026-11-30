// zod schemas for incoming request data.
const { z } = require('zod');
const { PRODUCT_CATEGORIES } = require('./constants');

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'must be a 24 character identifier');
const cartId = z.uuid('must be a cart identifier (UUID)');
// A JSON number, not a string: "2" is rejected.
const quantity = z.number().int().min(1).max(999);

const productParams = z.object({ id: objectId });

const productQuery = z.object({
  category: z.enum(PRODUCT_CATEGORIES).optional(),
  search: z.string().trim().max(100).optional(),
  // Query string values are text, hence the coercion.
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
});

const cartParams = z.object({ cartId });
const cartItemParams = z.object({ cartId, productId: objectId });

const addItemBody = z.object({ productId: objectId, quantity: quantity.default(1) });
const updateItemBody = z.object({ quantity });

const checkoutBody = z.object({ cartId });
const orderParams = z.object({ id: objectId });
const orderQuery = z.object({ cartId: cartId.optional() });

module.exports = {
  checkoutBody,
  orderParams,
  orderQuery,
  productParams,
  productQuery,
  cartParams,
  cartItemParams,
  addItemBody,
  updateItemBody,
};
