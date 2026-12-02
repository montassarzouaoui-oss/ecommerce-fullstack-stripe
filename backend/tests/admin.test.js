jest.mock('stripe', () => {
  const paymentIntents = { retrieve: jest.fn(), cancel: jest.fn() };
  const Stripe = jest.fn(() => ({ paymentIntents }));
  Stripe.paymentIntents = paymentIntents;
  return Stripe;
});

const request = require('supertest');
const { paymentIntents } = require('stripe');
const app = require('../src/app');
const Order = require('../src/models/order.model');
const Product = require('../src/models/product.model');
const { useDatabase, createProduct, CUSTOMER } = require('./helpers/db');

useDatabase();
beforeEach(() => jest.clearAllMocks());

const CREDENTIALS = { username: 'admin', password: 'admin-demo-2026' };
const signIn = (body = CREDENTIALS) => request(app).post('/api/admin/login').send(body);

/** A signed-in back office: admin('get', '/overview'). */
let token;
beforeAll(async () => {
  token = (await signIn()).body.token;
});
const admin = (method, path) =>
  request(app)[method](`/api/admin${path}`).set('Authorization', `Bearer ${token}`);

const customerAccount = { name: 'Amina', email: 'amina@example.com', password: 'secret word 1' };
const registerCustomer = () => request(app).post('/api/auth/register').send(customerAccount);

async function createOrder(overrides = {}) {
  const product = await createProduct();
  return Order.create({
    cartId: 'cart',
    customer: CUSTOMER,
    items: [{ product: product._id, name: product.name, price: 10000, quantity: 2 }],
    totalAmount: 20000,
    ...overrides,
  });
}

describe('back office sign-in', () => {
  it('accepts its own account only', async () => {
    expect((await signIn()).body.token).toEqual(expect.any(String));

    for (const wrong of [{ password: 'nope' }, { username: 'root' }]) {
      const response = await signIn({ ...CREDENTIALS, ...wrong });
      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
    }
  });

  it('is closed to visitors and to signed-in customers', async () => {
    const customer = await registerCustomer();

    expect((await request(app).get('/api/admin/overview')).status).toBe(401);
    const response = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${customer.body.token}`);
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_TOKEN');
  });

  it('gives a token that the customer side refuses', async () => {
    const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
  });

  it('is not a customer account', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: CREDENTIALS.password });

    expect(response.status).toBe(401);
  });
});

describe('overview', () => {
  it('adds up the paid orders and lists what runs out', async () => {
    await createOrder({ status: 'paid' });
    await createOrder({ status: 'pending' });
    await createProduct({ name: 'Presque fini', stock: 2 });
    await createProduct({ name: 'Fini', stock: 0 });

    const { body } = await admin('get', '/overview');

    expect(body).toMatchObject({ revenue: 20000, soldOut: 1, lowStock: 1 });
    expect(body.orders).toMatchObject({ paid: 1, pending: 1, cancelled: 0 });
    expect(body.restock.map((product) => product.name)).toEqual(['Fini', 'Presque fini']);
  });

  it('never shows a customer’s details in full', async () => {
    await createOrder();
    await registerCustomer();

    const overview = await admin('get', '/overview');
    const customers = await admin('get', '/customers');
    const text = JSON.stringify([overview.body, customers.body]);

    expect(overview.body.recentOrders[0].customer).toEqual({
      name: 'Amina B.',
      email: 'am•••@example.com',
      phone: '••• 456',
      city: 'Tunis',
      country: 'Tunisie',
    });
    for (const secret of [CUSTOMER.email, CUSTOMER.address, '20 123 456', 'passwordHash']) {
      expect(text).not.toContain(secret);
    }
  });
});

describe('products', () => {
  const fields = { name: 'Écran de test', category: 'monitors', price: 500000, stock: 4 };

  it('creates a product that the shop then sells', async () => {
    const created = await admin('post', '/products').send(fields);
    const twin = await admin('post', '/products').send(fields);

    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      slug: 'ecran-de-test',
      imageUrl: '/products/ecran-24-full-hd.svg',
    });
    expect(twin.body.slug).toBe('ecran-de-test-2');
    const shop = await request(app).get(`/api/products/${created.body.id}`);
    expect(shop.body.price).toBe(500000);
  });

  it.each([
    [{ price: 9.5 }],
    [{ oldPrice: 100000 }],
    [{ incoming: true }],
    [{ imageUrl: 'https://elsewhere.test/picture.png' }],
    [{ name: '' }],
  ])('refuses %p', async (wrong) => {
    const response = await admin('post', '/products').send({ ...fields, ...wrong });

    expect(response.status).toBe(400);
    expect(await Product.countDocuments()).toBe(0);
  });

  it('changes only what is sent', async () => {
    const product = await createProduct({ name: 'Clavier', price: 90000, trending: true });

    const response = await admin('patch', `/products/${product.id}`).send({
      price: 80000,
      oldPrice: 90000,
    });

    expect(response.body).toMatchObject({
      name: 'Clavier',
      price: 80000,
      oldPrice: 90000,
      trending: true,
    });
    expect((await admin('patch', `/products/${product.id}`).send({})).status).toBe(400);
  });

  it('finds products by name, taking symbols literally', async () => {
    await createProduct({ name: 'Câble (2 m)' });
    await createProduct({ name: 'Souris' });

    const { body } = await admin('get', '/products?search=(2');

    expect(body.data.map((product) => product.name)).toEqual(['Câble (2 m)']);
  });

  it('filters by availability, each product being in one state only', async () => {
    await createProduct({ name: 'Plein', stock: 50 });
    await createProduct({ name: 'Bientôt fini', stock: 5 });
    await createProduct({ name: 'Fini', stock: 0 });
    await createProduct({ name: 'Annoncé', stock: 0, incoming: true });
    const names = async (status) =>
      (await admin('get', `/products?status=${status}`)).body.data.map((product) => product.name);

    expect(await names('available')).toEqual(['Plein']);
    expect(await names('low')).toEqual(['Bientôt fini']);
    expect(await names('soldOut')).toEqual(['Fini']);
    expect(await names('incoming')).toEqual(['Annoncé']);
    expect((await admin('get', '/products?status=nope')).status).toBe(400);
  });

  it('deletes a product, once', async () => {
    const product = await createProduct();

    expect((await admin('delete', `/products/${product.id}`)).status).toBe(204);
    expect((await admin('delete', `/products/${product.id}`)).status).toBe(404);
  });
});

describe('orders', () => {
  const cancel = (order) => admin('post', `/orders/${order.id}/cancel`);

  it('cancels an unpaid order and its payment at Stripe', async () => {
    paymentIntents.retrieve.mockResolvedValue({ id: 'pi_1', status: 'requires_payment_method' });
    const order = await createOrder({ stripePaymentIntentId: 'pi_1' });

    const response = await cancel(order);

    expect(response.body.status).toBe('cancelled');
    expect(paymentIntents.cancel).toHaveBeenCalledWith('pi_1');
  });

  it('keeps an order whose payment was already sent', async () => {
    paymentIntents.retrieve.mockResolvedValue({ id: 'pi_2', status: 'succeeded' });
    const order = await createOrder({ stripePaymentIntentId: 'pi_2' });

    const response = await cancel(order);

    expect(response.status).toBe(409);
    expect(paymentIntents.cancel).not.toHaveBeenCalled();
    expect((await Order.findById(order.id)).status).toBe('pending');
  });

  it('never cancels a paid order', async () => {
    const order = await createOrder({ status: 'paid' });

    expect((await cancel(order)).body.error.code).toBe('ORDER_NOT_OPEN');
  });

  it('filters by status', async () => {
    await createOrder({ status: 'paid' });
    await createOrder();

    const { body } = await admin('get', '/orders?status=paid');

    expect(body.data.map((order) => order.status)).toEqual(['paid']);
  });
});
