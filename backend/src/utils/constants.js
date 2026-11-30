const PRODUCT_CATEGORIES = Object.freeze([
  'laptops',
  'monitors',
  'peripherals',
  'components',
  'accessories',
]);

const ORDER_STATUSES = Object.freeze(['pending', 'paid', 'failed', 'cancelled']);

const USER_ROLES = Object.freeze(['customer', 'admin']);

// Stripe expects lowercase ISO currency codes.
const CURRENCY = 'eur';

// An untouched cart is deleted by MongoDB after this delay.
const CART_TTL_MS = 7 * 24 * 60 * 60 * 1000;

module.exports = { PRODUCT_CATEGORIES, ORDER_STATUSES, USER_ROLES, CURRENCY, CART_TTL_MS };
