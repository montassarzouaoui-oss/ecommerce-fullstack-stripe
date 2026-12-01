const PRODUCT_CATEGORIES = Object.freeze([
  'laptops',
  'monitors',
  'peripherals',
  'components',
  'accessories',
]);

// How the catalog can be ordered.
const PRODUCT_SORTS = Object.freeze(['name', 'price_asc', 'price_desc']);

const ORDER_STATUSES = Object.freeze(['pending', 'paid', 'failed', 'cancelled']);

// Statuses of an order that can still be paid.
const OPEN_ORDER_STATUSES = Object.freeze(['pending', 'failed']);

const USER_ROLES = Object.freeze(['customer', 'admin']);

// Stripe expects lowercase ISO currency codes.
const CURRENCY = 'eur';

// Stripe refuses euro charges below 0.50 €.
const MIN_CHARGE_CENTS = 50;

// An untouched cart is deleted by MongoDB after this delay.
const CART_TTL_MS = 7 * 24 * 60 * 60 * 1000;

module.exports = {
  PRODUCT_CATEGORIES,
  PRODUCT_SORTS,
  ORDER_STATUSES,
  OPEN_ORDER_STATUSES,
  USER_ROLES,
  CURRENCY,
  MIN_CHARGE_CENTS,
  CART_TTL_MS,
};
