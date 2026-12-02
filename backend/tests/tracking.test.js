const request = require('supertest');
const app = require('../src/app');
const Order = require('../src/models/order.model');
const { fulfillOrder } = require('../src/services/fulfillment.service');
const { newOrderNumber, readOrderNumber } = require('../src/utils/order-number');
const { useDatabase, createProduct, CUSTOMER } = require('./helpers/db');

useDatabase();

async function createOrder(overrides = {}) {
  const product = await createProduct();
  return Order.create({
    cartId: 'cart',
    customer: CUSTOMER,
    items: [{ product: product._id, name: product.name, price: 10000, quantity: 1 }],
    totalAmount: 10000,
    ...overrides,
  });
}

const track = (number) => request(app).get(`/api/orders/track/${encodeURIComponent(number)}`);

describe('order numbers', () => {
  it('are readable, random and given to every new order', async () => {
    const numbers = new Set(Array.from({ length: 200 }, newOrderNumber));
    const order = await createOrder();

    expect(numbers.size).toBe(200);
    for (const number of numbers) {
      expect(number).toMatch(/^CMD-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/);
    }
    expect(readOrderNumber(order.number)).toBe(order.number);
  });

  it.each(['cmd-7k3f-9qxm', 'CMD7K3F9QXM', ' 7k3f 9qxm '])('are read from %p', (typed) => {
    expect(readOrderNumber(typed)).toBe('CMD-7K3F-9QXM');
  });

  it.each(['', 'CMD-1234', 'CMD-7K3F-9QXM-AA', 'CMD-OOOO-1111'])('refuse %p', (typed) => {
    expect(readOrderNumber(typed)).toBeNull();
  });
});

describe('GET /api/orders/track/:number', () => {
  it('shows where the order stands to anyone with its number, nothing personal', async () => {
    const order = await createOrder();

    const response = await track(order.number.toLowerCase());

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ number: order.number, status: 'pending' });
    const text = JSON.stringify(response.body);
    for (const secret of [CUSTOMER.email, CUSTOMER.address, CUSTOMER.fullName, 'cart']) {
      expect(text).not.toContain(secret);
    }
  });

  it('ignores an expired session', async () => {
    const order = await createOrder();

    const response = await track(order.number).set('Authorization', 'Bearer expired');

    expect(response.status).toBe(200);
  });

  it.each(['CMD-2222-3333', 'nonsense'])('answers 404 for %p', async (number) => {
    expect((await track(number)).status).toBe(404);
  });
});

describe('delivery steps', () => {
  let token;
  beforeAll(async () => {
    const response = await request(app)
      .post('/api/admin/login')
      .send({ username: 'admin', password: 'admin-demo-2026' });
    token = response.body.token;
  });
  const advance = (order) =>
    request(app)
      .post(`/api/admin/orders/${order.id}/advance`)
      .set('Authorization', `Bearer ${token}`);

  it('go one at a time, from preparation to delivery', async () => {
    const order = await createOrder({ status: 'paid' });

    const steps = [];
    for (let i = 0; i < 3; i += 1) steps.push((await advance(order)).body.delivery);

    expect(steps).toEqual(['preparing', 'shipped', 'delivered']);
    expect((await advance(order)).body.error.code).toBe('ORDER_NOT_ADVANCEABLE');
    const followed = (await track(order.number)).body;
    expect(followed).toMatchObject({ status: 'paid', delivery: 'delivered' });
    expect(followed.shippedAt).toEqual(expect.any(String));
  });

  it.each(['pending', 'failed', 'cancelled'])('never start on a %s order', async (status) => {
    const order = await createOrder({ status });

    expect((await advance(order)).status).toBe(409);
  });

  it('survive a payment event sent again', async () => {
    const order = await createOrder();
    await fulfillOrder(order._id);
    await advance(order);
    const product = order.items[0].product;
    const stock = (await require('../src/models/product.model').findById(product)).stock;

    await fulfillOrder(order._id);

    expect((await Order.findById(order.id)).delivery).toBe('preparing');
    expect((await require('../src/models/product.model').findById(product)).stock).toBe(stock);
  });
});
