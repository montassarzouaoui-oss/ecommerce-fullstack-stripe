// zod schemas for incoming request data.
const { z } = require('zod');
const { PRODUCT_CATEGORIES, PRODUCT_SORTS } = require('./constants');
const rules = require('./validation-rules');

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'must be a 24 character identifier');
const cartId = z.uuid('must be a cart identifier (UUID)');
// A JSON number, not a string: "2" is rejected.
const quantity = z.number().int().min(1).max(999);

const productParams = z.object({ id: objectId });

// An amount in millimes, received as text in the query string.
const amount = z.coerce.number().int().min(0).max(100_000_000);

// "Orvex,Pixora" -> ['Orvex', 'Pixora']
const brands = z
  .string()
  .max(300)
  .transform((text) =>
    text
      .split(',')
      .map((brand) => brand.trim())
      .filter(Boolean),
  );

// "RAM:16 Go|RAM:8 Go|Dalle:IPS" -> [['RAM', ['16 Go', '8 Go']], ['Dalle', ['IPS']]]
const specs = z
  .string()
  .max(600)
  .regex(/^[^:|]+:[^|]+(\|[^:|]+:[^|]+)*$/, 'must look like "Name:value|Name:value"')
  .transform((text) => {
    const groups = new Map();
    for (const entry of text.split('|')) {
      const separator = entry.indexOf(':');
      const name = entry.slice(0, separator);
      groups.set(name, [...(groups.get(name) ?? []), entry.slice(separator + 1)]);
    }
    return [...groups];
  });

const facetQuery = z.object({ category: z.enum(PRODUCT_CATEGORIES).optional() });

const productQuery = z.object({
  brand: brands.optional(),
  specs: specs.optional(),
  category: z.enum(PRODUCT_CATEGORIES).optional(),
  search: z.string().trim().max(100).optional(),
  sort: z.enum(PRODUCT_SORTS).optional(),
  minPrice: amount.optional(),
  maxPrice: amount.optional(),
  inStock: z.enum(['true', 'false']).optional(),
  incoming: z.enum(['true', 'false']).optional(),
  promo: z.enum(['true', 'false']).optional(),
  trending: z.enum(['true', 'false']).optional(),
  // Query string values are text, hence the coercion.
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
});

const cartParams = z.object({ cartId });
const cartItemParams = z.object({ cartId, productId: objectId });

const addItemBody = z.object({ productId: objectId, quantity: quantity.default(1) });
const updateItemBody = z.object({ quantity });

const text = (min, max) => z.string().trim().min(min).max(max);
const name = text(2, 80).regex(rules.NAME, 'may only contain letters, spaces, hyphens');
const email = z.string().trim().toLowerCase().pipe(z.email('must be a valid email'));

// A new password. bcrypt ignores everything after 72 bytes, so longer ones are refused.
const newPassword = z
  .string()
  .min(8, 'must have at least 8 characters')
  .refine((value) => Buffer.byteLength(value) <= 72, 'is too long')
  .refine((value) => rules.HAS_LETTER.test(value), 'must contain a letter')
  .refine((value) => rules.HAS_DIGIT.test(value), 'must contain a digit');

const registerBody = z.object({ name, email, password: newPassword });
// Signing in never re-checks the rules: they may have changed since registration.
const loginBody = z.object({ email, password: z.string().min(1).max(200) });
const googleBody = z.object({ credential: z.string().min(1).max(5000) });
const mergeBody = z.object({ cartId: cartId.optional() });

// Contact and delivery details typed before payment.
const customer = z
  .object({
    fullName: name,
    email,
    phone: z.string().trim().max(25).refine(rules.isPhone, 'must be a valid phone number'),
    address: text(5, 120).regex(rules.HAS_LETTER, 'must include the street name'),
    city: text(2, 60).regex(rules.NAME, 'may only contain letters, spaces, hyphens'),
    postalCode: text(3, 12),
    country: z.enum(rules.COUNTRIES, 'is not a country we deliver to'),
  })
  .superRefine(({ country, postalCode }, context) => {
    if (!rules.POSTAL_CODES[country]?.test(postalCode)) {
      context.addIssue({
        code: 'custom',
        path: ['postalCode'],
        message: `is not a valid postal code for ${country}`,
      });
    }
  });

const checkoutBody = z.object({ cartId, customer });
const orderParams = z.object({ id: objectId });
const trackParams = z.object({ number: z.string().min(1).max(30) });
const orderQuery = z.object({ cartId: cartId.optional() });

module.exports = {
  checkoutBody,
  registerBody,
  loginBody,
  googleBody,
  mergeBody,
  orderParams,
  orderQuery,
  trackParams,
  productParams,
  productQuery,
  facetQuery,
  cartParams,
  cartItemParams,
  addItemBody,
  updateItemBody,
};
