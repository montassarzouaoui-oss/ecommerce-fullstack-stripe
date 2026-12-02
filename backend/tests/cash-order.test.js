jest.mock('stripe', () => {
  const paymentIntents = { create: jest.fn(), retrieve: jest.fn(), cancel: jest.fn() };
  const Stripe = jest.fn(() => ({ paymentIntents }));
  Stripe.paymentIntents = paymentIntents;
  return Stripe;
});

const request = require('supertest');
const { paymentIntents } = require('stripe');
const app = require('../src/app');
const Cart = require('../src/models/cart.model');
const Order = require('../src/models/order.model');
const Product = require('../src/models/product.model');
const { useDatabase, createProduct, createCart, CUSTOMER } = require('./helpers/db');

useDatabase();
beforeEach(() => {
  jest.clearAllMocks();
  paymentIntents.create.mockResolvedValue({
    id: 'pi_1',
    status: 'requires_payment_method',
    client_secret: 'secret',
  });
});

const body = (cart) => ({ cartId: cart.cartId, customer: CUSTOMER });
const order = (cart) => request(app).post('/api/checkout/cash-on-delivery').send(body(cart));
const stockOf = async (product) => (await Product.findById(product._id)).stock;

async function cartOf(stock = 10, quantity = 2, overrides = {}) {
  const product = await createProduct({ stock, ...overrides });
  return { product, cart: await createCart([product, quantity]) };
}

let token;
beforeAll(async () => {
  const response = await request(app)
    .post('/api/admin/login')
    .send({ username: 'admin', password: 'admin-demo-2026' });
  token = response.body.token;
});
const admin = (id, action) =>
  request(app).post(`/api/admin/orders/${id}/${action}`).set('Authorization', `Bearer ${token}`);

describe('POST /api/checkout/cash-on-delivery', () => {
  it('confirms the order, reserves the stock and empties the cart, without Stripe', async () => {
    const { product, cart } = await cartOf();

    const response = await order(cart);

    expect(response.status).toBe(201);
    const saved = await Order.findById(response.body.orderId);
    expect(saved).toMatchObject({
      status: 'confirmed',
      paymentMethod: 'cod',
      totalAmount: 20000,
      number: response.body.number,
    });
    expect(await stockOf(product)).toBe(8);
    expect((await Cart.findOne({ cartId: cart.cartId })).items).toHaveLength(0);
    expect(paymentIntents.create).not.toHaveBeenCalled();
  });

  it('cannot order the same cart twice', async () => {
    const { product, cart } = await cartOf();
    await order(cart);

    const again = await order(cart);

    expect(again.body.error.code).toBe('EMPTY_CART');
    expect(await Order.countDocuments()).toBe(1);
    expect(await stockOf(product)).toBe(8);
  });

  it('is refused for gift cards, and without enough stock', async () => {
    const code = await cartOf(10, 1, { category: 'digital' });
    const scarce = await cartOf(1, 2);

    expect((await order(code.cart)).body.error.code).toBe('CASH_NOT_AVAILABLE');
    expect((await order(scarce.cart)).body.error.code).toBe('INSUFFICIENT_STOCK');
    expect(await Order.countDocuments()).toBe(0);
  });

  it('limits the orders one person can have waiting', async () => {
    for (let i = 0; i < 3; i += 1) await order((await cartOf()).cart);

    const response = await order((await cartOf()).cart);

    expect(response.body.error.code).toBe('TOO_MANY_CASH_ORDERS');
  });

  it('cancels a card payment started for the same cart', async () => {
    const { cart } = await cartOf();
    await request(app).post('/api/checkout/create-payment-intent').send(body(cart));

    await order(cart);

    expect(paymentIntents.cancel).toHaveBeenCalledWith('pi_1');
    const statuses = (await Order.find().sort({ createdAt: 1 })).map((saved) => saved.status);
    expect(statuses).toEqual(['cancelled', 'confirmed']);
  });

  it('validates the details like a card order', async () => {
    const { cart } = await cartOf();

    const response = await request(app)
      .post('/api/checkout/cash-on-delivery')
      .send({ cartId: cart.cartId });

    expect(response.status).toBe(400);
  });
});

describe('a cash order in the back office', () => {
  it('is paid when it is delivered, and not before', async () => {
    const { cart } = await cartOf();
    const { orderId } = (await order(cart)).body;

    await admin(orderId, 'advance');
    const shipped = (await admin(orderId, 'advance')).body;
    const delivered = (await admin(orderId, 'advance')).body;

    expect(shipped).toMatchObject({ status: 'confirmed', delivery: 'shipped' });
    expect(delivered).toMatchObject({ status: 'paid', delivery: 'delivered' });
    expect(delivered.paidAt).toEqual(expect.any(String));
  });

  it('gives its stock back once when cancelled', async () => {
    const { product, cart } = await cartOf();
    const { orderId } = (await order(cart)).body;

    expect((await admin(orderId, 'cancel')).body.status).toBe('cancelled');
    expect((await admin(orderId, 'cancel')).status).toBe(409);
    expect(await stockOf(product)).toBe(10);
    expect((await admin(orderId, 'advance')).status).toBe(409);
  });
});
