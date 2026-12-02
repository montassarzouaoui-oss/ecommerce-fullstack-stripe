const PRODUCT_CATEGORIES = Object.freeze([
  'laptops',
  'monitors',
  'peripherals',
  'components',
  'accessories',
  'digital',
  'packs',
]);

// Gift cards and subscriptions have their own section: the general catalog leaves them out.
const DIGITAL_CATEGORY = 'digital';

// The picture of a product added without one.
const CATEGORY_IMAGES = Object.freeze({
  laptops: '/products/portable-bureautique-14.svg',
  monitors: '/products/ecran-24-full-hd.svg',
  peripherals: '/products/clavier-mecanique-azerty.svg',
  components: '/products/processeur-8-coeurs.svg',
  accessories: '/products/sac-ordinateur-15.svg',
  digital: '/products/carte-steam-10.svg',
  packs: '/products/pack-gamer.svg',
});

// At or below this stock, a product is running out.
const LOW_STOCK = 5;

// Specifications shoppers can filter on, in the order they are offered.
const FILTERABLE_SPECS = Object.freeze([
  'Processeur',
  'RAM',
  'Stockage',
  'Mémoire vidéo',
  'Écran',
  'Définition',
  'Fréquence',
  'Dalle',
  'Connexion',
  'Garantie',
]);

// How the catalog can be ordered.
const PRODUCT_SORTS = Object.freeze(['name', 'price_asc', 'price_desc']);

// "confirmed": to be paid in cash on delivery.
const ORDER_STATUSES = Object.freeze(['pending', 'confirmed', 'paid', 'failed', 'cancelled']);
const PAYMENT_METHODS = Object.freeze(['card', 'cod']);
const MAX_OPEN_CASH_ORDERS = 3;

// What follows a payment, in this order. Kept apart from the status, which only says
// whether the money arrived and is changed by Stripe's webhook alone.
const DELIVERY_STEPS = Object.freeze(['preparing', 'shipped', 'delivered']);

// Statuses of an order that can still be paid.
const OPEN_ORDER_STATUSES = Object.freeze(['pending', 'failed']);

const USER_ROLES = Object.freeze(['customer', 'admin']);

// Prices are in Tunisian dinars, stored as integer millimes (1 DT = 1000 millimes).
// Lowercase ISO currency codes, as Stripe writes them.
const CURRENCY = 'tnd';
// Stripe cannot charge dinars for this account: the card is charged in euros.
const CHARGE_CURRENCY = 'eur';
// Fixed rate of the shop: 1 € = 3,400 DT.
const MILLIMES_PER_EURO = 3400;

// Stripe refuses euro charges below 0.50 €.
const MIN_CHARGE_CENTS = 50;

// An untouched cart is deleted by MongoDB after this delay.
const CART_TTL_MS = 7 * 24 * 60 * 60 * 1000;

module.exports = {
  PRODUCT_CATEGORIES,
  CATEGORY_IMAGES,
  LOW_STOCK,
  DIGITAL_CATEGORY,
  PRODUCT_SORTS,
  FILTERABLE_SPECS,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  MAX_OPEN_CASH_ORDERS,
  DELIVERY_STEPS,
  OPEN_ORDER_STATUSES,
  USER_ROLES,
  CURRENCY,
  CHARGE_CURRENCY,
  MILLIMES_PER_EURO,
  MIN_CHARGE_CENTS,
  CART_TTL_MS,
};
