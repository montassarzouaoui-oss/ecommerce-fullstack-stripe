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

const email = z.string().trim().toLowerCase().pipe(z.email('must be a valid email'));
// bcrypt ignores everything after 72 bytes, so longer passwords are refused.
const password = z
  .string()
  .min(8, 'must have at least 8 characters')
  .refine((value) => Buffer.byteLength(value) <= 72, 'is too long');

const registerBody = z.object({ name: z.string().trim().min(1).max(80), email, password });
const loginBody = z.object({ email, password: z.string().min(1).max(200) });
const googleBody = z.object({ credential: z.string().min(1).max(5000) });
const mergeBody = z.object({ cartId: cartId.optional() });

const text = (min, max) => z.string().trim().min(min).max(max);

// Contact and delivery details typed before payment.
const customer = z.object({
  fullName: text(2, 80),
  email,
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ().-]{6,20}$/, 'must be a valid phone number'),
  address: text(3, 120),
  city: text(1, 60),
  postalCode: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9 -]{3,12}$/, 'must be a valid postal code'),
  country: text(2, 60),
});

const checkoutBody = z.object({ cartId, customer });
const orderParams = z.object({ id: objectId });
const orderQuery = z.object({ cartId: cartId.optional() });

module.exports = {
  checkoutBody,
  registerBody,
  loginBody,
  googleBody,
  mergeBody,
  orderParams,
  orderQuery,
  productParams,
  productQuery,
  cartParams,
  cartItemParams,
  addItemBody,
  updateItemBody,
};
