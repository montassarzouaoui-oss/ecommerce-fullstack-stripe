// Schema rules, checked in memory without a database.
const mongoose = require('mongoose');
const Cart = require('../src/models/cart.model');
const Order = require('../src/models/order.model');
const Product = require('../src/models/product.model');
const User = require('../src/models/user.model');
const { PRODUCT_CATEGORIES } = require('../src/utils/constants');
const seedData = require('../src/utils/seed-data');

const anId = () => new mongoose.Types.ObjectId();
const errorsOf = (document) => Object.keys(document.validateSync()?.errors ?? {});
const indexOptions = (model, field) =>
  model.schema.indexes().find(([fields]) => field in fields)?.[1];

describe('Product', () => {
  const valid = { name: 'Clavier', slug: 'clavier', price: 4990, category: 'peripherals' };

  it('accepts a valid product and defaults the stock to 0', () => {
    const product = new Product(valid);

    expect(errorsOf(product)).toEqual([]);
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
  ])('rejects %s = %p', (field, value) => {
    expect(errorsOf(new Product({ ...valid, [field]: value }))).toContain(field);
  });
});

describe('Cart', () => {
  const item = { product: anId(), quantity: 1, priceAtAdd: 1000 };

  it('gets a random cartId and an expiry date in the future', () => {
    const [first, second] = [new Cart(), new Cart()];

    expect(first.cartId).not.toBe(second.cartId);
    expect(first.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });

  it('rejects a quantity below 1', () => {
    const cart = new Cart({ items: [{ ...item, quantity: 0 }] });

    expect(errorsOf(cart)).toContain('items.0.quantity');
  });

  it('rejects the same product on two lines', () => {
    expect(errorsOf(new Cart({ items: [item, item] }))).toContain('items');
  });

  it('has a TTL index on expiresAt', () => {
    expect(indexOptions(Cart, 'expiresAt')).toMatchObject({ expireAfterSeconds: 0 });
  });
});

describe('Order', () => {
  const valid = {
    cartId: 'cart-1',
    items: [{ product: anId(), name: 'Souris', price: 2500, quantity: 2 }],
    totalAmount: 5000,
  };

  it('starts as a pending order in euros', () => {
    const order = new Order(valid);

    expect(errorsOf(order)).toEqual([]);
    expect(order).toMatchObject({ status: 'pending', currency: 'eur' });
  });

  it('rejects a total that does not match the items', () => {
    expect(errorsOf(new Order({ ...valid, totalAmount: 1 }))).toContain('totalAmount');
  });

  it('rejects an order without items', () => {
    expect(errorsOf(new Order({ ...valid, items: [], totalAmount: 0 }))).toContain('items');
  });

  it('rejects an unknown status', () => {
    expect(errorsOf(new Order({ ...valid, status: 'shipped' }))).toContain('status');
  });

  it('requires a unique PaymentIntent id only when there is one', () => {
    expect(indexOptions(Order, 'stripePaymentIntentId')).toMatchObject({
      unique: true,
      partialFilterExpression: { stripePaymentIntentId: { $type: 'string' } },
    });
  });
});

describe('User', () => {
  const valid = { email: 'Client@Example.com ', passwordHash: 'hash', name: 'Client' };

  it('normalizes the email and defaults to the customer role', () => {
    const user = new User(valid);

    expect(errorsOf(user)).toEqual([]);
    expect(user).toMatchObject({ email: 'client@example.com', role: 'customer' });
  });

  it('never serializes the password hash', () => {
    expect(new User(valid).toJSON()).not.toHaveProperty('passwordHash');
  });
});

describe('seed data', () => {
  it('contains about 20 valid products with unique slugs', () => {
    expect(seedData.length).toBeGreaterThanOrEqual(20);
    expect(new Set(seedData.map((p) => p.slug)).size).toBe(seedData.length);
    seedData.forEach((p) => expect(errorsOf(new Product(p))).toEqual([]));
  });

  it('covers every category', () => {
    expect(new Set(seedData.map((p) => p.category))).toEqual(new Set(PRODUCT_CATEGORIES));
  });
});
