// Schema rules, checked in memory without a database.
const mongoose = require('mongoose');
const Cart = require('../src/models/cart.model');
const Order = require('../src/models/order.model');
const Product = require('../src/models/product.model');
const User = require('../src/models/user.model');
const { PRODUCT_CATEGORIES } = require('../src/utils/constants');
const seedData = require('../src/utils/seed-data');
const Catalog = require('../src/models/product.model');

const anId = () => new mongoose.Types.ObjectId();
/** Names of the invalid fields (empty when the document is valid). */
const errorsOf = async (document) => {
  try {
    await document.validate();
    return [];
  } catch (error) {
    return Object.keys(error.errors);
  }
};
const indexOptions = (model, field) =>
  model.schema.indexes().find(([fields]) => field in fields)?.[1];

describe('Product', () => {
  const valid = { name: 'Clavier', slug: 'clavier', price: 4990, category: 'peripherals' };

  it('accepts a valid product and defaults the stock to 0', async () => {
    const product = new Product(valid);

    expect(await errorsOf(product)).toEqual([]);
    expect(product.stock).toBe(0);
  });

  it.each([
    ['price', 19.99],
    ['price', -1],
    ['stock', 1.5],
    ['stock', -3],
    ['category', 'furniture'],
    ['slug', 'Not a slug!'],
    ['name', ''],
  ])('rejects %s = %p', async (field, value) => {
    expect(await errorsOf(new Product({ ...valid, [field]: value }))).toContain(field);
  });
});

describe('Cart', () => {
  const item = { product: anId(), quantity: 1, priceAtAdd: 1000 };

  it('gets a random cartId and an expiry date in the future', async () => {
    const [first, second] = [new Cart(), new Cart()];

    expect(first.cartId).not.toBe(second.cartId);
    expect(first.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });

  it('rejects a quantity below 1', async () => {
    const cart = new Cart({ items: [{ ...item, quantity: 0 }] });

    expect(await errorsOf(cart)).toContain('items.0.quantity');
  });

  it('rejects the same product on two lines', async () => {
    expect(await errorsOf(new Cart({ items: [item, item] }))).toContain('items');
  });

  it('has a TTL index on expiresAt', async () => {
    expect(indexOptions(Cart, 'expiresAt')).toMatchObject({ expireAfterSeconds: 0 });
  });
});

describe('Order', () => {
  const valid = {
    cartId: 'cart-1',
    items: [{ product: anId(), name: 'Souris', price: 2500, quantity: 2 }],
    totalAmount: 5000,
  };

  it('starts as a pending order in euros', async () => {
    const order = new Order(valid);

    expect(await errorsOf(order)).toEqual([]);
    expect(order).toMatchObject({ status: 'pending', currency: 'tnd' });
  });

  it('rejects a total that does not match the items', async () => {
    expect(await errorsOf(new Order({ ...valid, totalAmount: 1 }))).toContain('totalAmount');
  });

  it('rejects an order without items', async () => {
    expect(await errorsOf(new Order({ ...valid, items: [], totalAmount: 0 }))).toContain('items');
  });

  it('rejects an unknown status', async () => {
    expect(await errorsOf(new Order({ ...valid, status: 'shipped' }))).toContain('status');
  });

  it('requires a unique PaymentIntent id only when there is one', async () => {
    expect(indexOptions(Order, 'stripePaymentIntentId')).toMatchObject({
      unique: true,
      partialFilterExpression: { stripePaymentIntentId: { $type: 'string' } },
    });
  });
});

describe('User', () => {
  const valid = { email: 'Client@Example.com ', passwordHash: 'hash', name: 'Client' };

  it('normalizes the email and defaults to the customer role', async () => {
    const user = new User(valid);

    expect(await errorsOf(user)).toEqual([]);
    expect(user).toMatchObject({ email: 'client@example.com', role: 'customer' });
  });

  it('never serializes the password hash', async () => {
    expect(new User(valid).toJSON()).not.toHaveProperty('passwordHash');
  });
});

describe('seed data', () => {
  it('contains about 20 valid products with unique slugs', async () => {
    expect(seedData.length).toBeGreaterThanOrEqual(20);
    expect(new Set(seedData.map((p) => p.slug)).size).toBe(seedData.length);
    for (const p of seedData) {
      expect(await errorsOf(new Product(p))).toEqual([]);
    }
  });

  it('covers every category', async () => {
    expect(new Set(seedData.map((p) => p.category))).toEqual(new Set(PRODUCT_CATEGORIES));
  });
});

describe('products on their way', () => {
  it('cannot already have stock', () => {
    const { incoming, stock, ...base } = seedData[0];

    expect(new Catalog({ ...base, stock: 3, incoming: true }).validateSync().errors).toHaveProperty(
      'incoming',
    );
    expect(new Catalog({ ...base, stock: 0, incoming: true }).validateSync()).toBeUndefined();
    expect([incoming, stock]).toEqual([false, 12]);
  });
});

describe('promotions', () => {
  const base = { ...seedData[0], price: 1000, newArrival: true };

  it.each([1000, 900, 1500.5])('refuses %p as a former price of 1000', (oldPrice) => {
    expect(new Catalog({ ...base, oldPrice }).validateSync().errors).toHaveProperty('oldPrice');
  });

  it('accepts a higher former price, or none', () => {
    expect(new Catalog({ ...base, oldPrice: 1200 }).validateSync()).toBeUndefined();
    expect(new Catalog({ ...base, oldPrice: null }).validateSync()).toBeUndefined();
  });

  it('are part of the sample catalog and all valid', () => {
    const reduced = seedData.filter((product) => product.oldPrice);

    expect(reduced.length).toBeGreaterThanOrEqual(10);
    expect(seedData.some((product) => product.newArrival)).toBe(true);
    for (const product of reduced) expect(product.oldPrice).toBeGreaterThan(product.price);
  });
});
