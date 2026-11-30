const request = require('supertest');
const app = require('../src/app');
const Order = require('../src/models/order.model');
const { useDatabase, createProduct } = require('./helpers/db');

useDatabase();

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
