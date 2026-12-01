// Events are signed with the real Stripe algorithm and a test secret: no network.
jest.mock('stripe', () => require('./helpers/stripe-mock'));

const request = require('supertest');
const stripe = require('stripe');
const app = require('../src/app');
const Cart = require('../src/models/cart.model');
const Order = require('../src/models/order.model');
const Product = require('../src/models/product.model');
const { useDatabase, createProduct, createCart } = require('./helpers/db');

useDatabase();

const sign = (payload, secret = process.env.STRIPE_WEBHOOK_SECRET) =>
  stripe.webhooks.generateTestHeaderString({ payload, secret });

const post = (payload, signature) =>
  request(app)
    .post('/api/webhooks/stripe')
    .set('Content-Type', 'application/json')
    .set('Stripe-Signature', signature)
    .send(payload);

const deliver = (type, intent) => {
  const payload = JSON.stringify({ id: 'evt_1', type, data: { object: intent } });
  return post(payload, sign(payload));
};
const succeed = (intent) => deliver('payment_intent.succeeded', intent);
const fail = (intent) => deliver('payment_intent.payment_failed', intent);

/** A pending order for a cart holding one product, and the matching PaymentIntent. */
async function pendingPayment(orderFields = { stripePaymentIntentId: 'pi_1' }) {
  const product = await createProduct({ price: 1500 });
  const cart = await createCart([product, 2]);
  const order = await Order.create({
    cartId: cart.cartId,
    items: [{ product: product._id, name: product.name, price: 1500, quantity: 2 }],
    totalAmount: 3000,
    charge: { amount: 88, currency: 'eur' },
    ...orderFields,
  });
  const intent = {
    id: 'pi_1',
    amount_received: 88,
    currency: 'eur',
    metadata: { orderId: order.id },
  };

  return { product, cart, order, intent };
}

const reload = (order) => Order.findById(order._id);
const itemsIn = async (cart) => (await Cart.findById(cart._id)).items.length;
const stockOf = async (product) => (await Product.findById(product._id)).stock;

describe('orders placed before the switch to dinars', () => {
  it('are confirmed against their own total in euros', async () => {
    const { order, intent } = await pendingPayment({
      stripePaymentIntentId: 'pi_1',
      currency: 'eur',
      charge: undefined,
    });

    await succeed({ ...intent, amount_received: 3000 });

    expect((await reload(order)).status).toBe('paid');
  });
});

describe('signature verification', () => {
  const payload = JSON.stringify({ id: 'evt_1', type: 'customer.created', data: { object: {} } });

  it('acknowledges a correctly signed event it does not handle', async () => {
    const response = await post(payload, sign(payload));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ received: true });
  });

  it.each([
    ['signed with another secret', () => post(payload, sign(payload, 'whsec_wrong'))],
    ['with a modified body', () => post(payload.replace('evt_1', 'evt_2'), sign(payload))],
    ['without a signature', () => request(app).post('/api/webhooks/stripe').send({ id: 'evt' })],
  ])('rejects a request %s', async (_label, send) => {
    const response = await send();

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_SIGNATURE');
  });

  it('leaves the order untouched when the signature is wrong', async () => {
    const { order, intent } = await pendingPayment();
    const forged = JSON.stringify({ type: 'payment_intent.succeeded', data: { object: intent } });

    await post(forged, sign(forged, 'whsec_wrong'));

    expect((await reload(order)).status).toBe('pending');
  });
});

describe('payment_intent.succeeded', () => {
  it('marks the order paid and empties the cart', async () => {
    const { cart, order, intent } = await pendingPayment();

    const response = await succeed(intent);

    expect(response.status).toBe(200);
    expect((await reload(order)).status).toBe('paid');
    expect(await itemsIn(cart)).toBe(0);
  });

  it('processes a repeated event only once', async () => {
    const { product, cart, order, intent } = await pendingPayment();
    await succeed(intent);
    const first = (await reload(order)).toObject();
    // The customer starts shopping again before Stripe repeats the event.
    await Cart.updateOne(
      { _id: cart._id },
      { items: [{ product: product._id, quantity: 1, priceAtAdd: 1500 }] },
    );

    const response = await succeed(intent);

    expect(response.status).toBe(200);
    expect((await reload(order)).toObject()).toEqual(first);
    expect(await itemsIn(cart)).toBe(1);
  });

  it('pays an order that had failed before', async () => {
    const { order, intent } = await pendingPayment({
      stripePaymentIntentId: 'pi_1',
      status: 'failed',
    });

    await succeed(intent);

    expect((await reload(order)).status).toBe('paid');
  });

  it.each([
    ['amount', { amount_received: 100 }],
    ['currency', { currency: 'usd' }],
  ])('does not mark the order paid if the %s differs', async (_label, change) => {
    const { cart, order, intent } = await pendingPayment();

    const response = await succeed({ ...intent, ...change });

    expect(response.status).toBe(200);
    expect((await reload(order)).status).toBe('pending');
    expect(await itemsIn(cart)).toBe(1);
  });

  it('finds the order by metadata if the intent id was never saved', async () => {
    const { order, intent } = await pendingPayment({});

    await succeed(intent);

    expect(await reload(order)).toMatchObject({ status: 'paid', stripePaymentIntentId: 'pi_1' });
  });

  it.each([
    ['unknown', { orderId: '0123456789abcdef01234567' }],
    ['malformed', { orderId: 'abc' }],
    ['missing', {}],
  ])('acknowledges an event whose order is %s', async (_label, metadata) => {
    const response = await succeed({ id: 'pi_other', metadata });

    expect(response.status).toBe(200);
  });

  it('answers 500 and changes nothing on a failure, then the retry does it all', async () => {
    const { product, cart, order, intent } = await pendingPayment();
    jest.spyOn(Cart, 'updateOne').mockRejectedValueOnce(new Error('database unavailable'));

    const failed = await succeed(intent);
    expect(failed.status).toBe(500);
    // The transaction was rolled back, including the stock.
    expect((await reload(order)).status).toBe('pending');
    expect(await stockOf(product)).toBe(10);
    expect(await itemsIn(cart)).toBe(1);

    const retried = await succeed(intent);
    expect(retried.status).toBe(200);
    expect((await reload(order)).status).toBe('paid');
    expect(await itemsIn(cart)).toBe(0);
    expect(await stockOf(product)).toBe(8);
  });
});

describe('stock after payment', () => {
  it('goes down by the quantity bought', async () => {
    const { product, order, intent } = await pendingPayment();

    await succeed(intent);

    expect(await stockOf(product)).toBe(8);
    expect((await reload(order)).paidAt).toBeInstanceOf(Date);
  });

  it('goes down once even when the event is delivered several times at once', async () => {
    const { product, intent } = await pendingPayment();

    const responses = await Promise.all([succeed(intent), succeed(intent), succeed(intent)]);

    expect(responses.map((response) => response.status)).toEqual([200, 200, 200]);
    expect(await stockOf(product)).toBe(8);
  });

  it('never goes below zero, and the shortage is recorded on the paid order', async () => {
    const { product, order, intent } = await pendingPayment();
    await Product.updateOne({ _id: product._id }, { stock: 1 });

    const response = await succeed(intent);

    expect(response.status).toBe(200);
    expect(await stockOf(product)).toBe(1);
    const paid = await reload(order);
    expect(paid.status).toBe('paid');
    expect(paid.stockShortages.map(String)).toEqual([product.id]);
  });

  it('does not change when a payment fails', async () => {
    const { product, intent } = await pendingPayment();

    await fail(intent);

    expect(await stockOf(product)).toBe(10);
  });
});

describe('payment_intent.payment_failed', () => {
  it('marks a pending order failed and keeps the cart', async () => {
    const { cart, order, intent } = await pendingPayment();

    const response = await fail(intent);

    expect(response.status).toBe(200);
    expect((await reload(order)).status).toBe('failed');
    expect(await itemsIn(cart)).toBe(1);
  });

  it('never downgrades a paid order when the event arrives late', async () => {
    const { order, intent } = await pendingPayment();
    await succeed(intent);

    await fail(intent);

    expect((await reload(order)).status).toBe('paid');
  });
});
