const request = require('supertest');
const app = require('../src/app');
const Order = require('../src/models/order.model');
const { useDatabase, createProduct } = require('./helpers/db');

useDatabase();

describe('GET /api/orders', () => {
  const CART = '3f2b8c1e-9d4a-4c7b-8e21-5a6f0b9d1c34';
  const item = { product: '0123456789abcdef01234567', name: 'Souris', price: 100, quantity: 1 };
  const make = (fields) =>
    Order.create({ cartId: CART, items: [item], totalAmount: 100, ...fields });

  it('lists the orders of a cart, newest first, without cancelled ones', async () => {
    const older = await make({ status: 'paid' });
    const newer = await make({ status: 'failed' });
    await make({ status: 'cancelled' });
    await make({ cartId: 'another-cart' });

    const response = await request(app).get(`/api/orders?cartId=${CART}`);

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.data.map((order) => order.id)).toEqual([newer.id, older.id]);
    expect(response.body.data[0]).not.toHaveProperty('cartId');
  });

  it.each(['', '?cartId=abc'])('refuses to list orders for %p', async (query) => {
    expect((await request(app).get(`/api/orders${query}`)).status).toBe(400);
  });
});

describe('GET /api/orders/:id', () => {
  it('returns the status and items without internal identifiers', async () => {
    const product = await createProduct();
    const order = await Order.create({
      cartId: 'cart-1',
      stripePaymentIntentId: 'pi_1',
      items: [{ product: product._id, name: 'Souris', price: 2000, quantity: 3 }],
      totalAmount: 6000,
    });

    const response = await request(app).get(`/api/orders/${order.id}`);

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toMatchObject({
      id: order.id,
      status: 'pending',
      totalAmount: 6000,
      items: [{ name: 'Souris', quantity: 3, lineTotal: 6000 }],
    });
    expect(response.body).not.toHaveProperty('cartId');
    expect(response.body).not.toHaveProperty('stripePaymentIntentId');
  });

  it.each([
    ['0123456789abcdef01234567', 404],
    ['not-an-id', 400],
  ])('answers %s with %i', async (id, status) => {
    expect((await request(app).get(`/api/orders/${id}`)).status).toBe(status);
  });
});
