// zod schemas for the requests of the back office.
const { z } = require('zod');
const { ORDER_STATUSES, PRODUCT_CATEGORIES } = require('./constants');

const idParams = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'must be a 24 character identifier'),
});

const loginBody = z.object({
  username: z.string().trim().min(1).max(80),
  password: z.string().min(1).max(200),
});

const page = z.coerce.number().int().min(1).max(10000).default(1);
const pageQuery = z.object({ page });
const productQuery = z.object({
  page,
  search: z.string().trim().max(100).optional(),
  category: z.enum(PRODUCT_CATEGORIES).optional(),
  // Availability, as the shop shows it.
  status: z.enum(['available', 'low', 'soldOut', 'incoming']).optional(),
});
const orderQuery = z.object({ page, status: z.enum(ORDER_STATUSES).optional() });

// An amount in millimes.
const amount = z.number().int().min(0).max(100_000_000);

const productFields = {
  name: z.string().trim().min(2).max(120),
  category: z.enum(PRODUCT_CATEGORIES),
  price: amount,
  oldPrice: amount.nullable(),
  stock: z.number().int().min(0).max(100_000),
  brand: z.string().trim().max(60),
  description: z.string().trim().max(2000),
  incoming: z.boolean(),
  newArrival: z.boolean(),
  trending: z.boolean(),
  // Only the shop's own illustrations: no outside picture can be put on the site.
  imageUrl: z
    .string()
    .trim()
    .regex(/^(\/products\/[a-z0-9-]+\.svg)?$/, 'must look like /products/name.svg'),
};

const productBody = z.object({
  ...productFields,
  oldPrice: productFields.oldPrice.default(null),
  brand: productFields.brand.default(''),
  description: productFields.description.default(''),
  incoming: productFields.incoming.default(false),
  newArrival: productFields.newArrival.default(false),
  trending: productFields.trending.default(false),
  imageUrl: productFields.imageUrl.default(''),
});

// A change names only what it modifies.
const productChanges = z
  .object(productFields)
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'nothing to change');

module.exports = {
  idParams,
  loginBody,
  pageQuery,
  productQuery,
  orderQuery,
  productBody,
  productChanges,
};
