jest.mock('stripe', () => require('./helpers/stripe-mock'));

const request = require('supertest');
const stripe = require('stripe');
const app = require('../src/app');
const Order = require('../src/models/order.model');
const Product = require('../src/models/product.model');
const { useDatabase, createProduct, createCart, CUSTOMER } = require('./helpers/db');

useDatabase();
beforeEach(() => stripe.reset());

const checkout = (cart, extra = {}) =>
  request(app)
    .post('/api/checkout/create-payment-intent')
    .send({ cartId: cart.cartId, customer: CUSTOMER, ...extra });

/** A cart worth 2 × 25,000 DT + 1 × 9,990 DT = 59,990 DT, charged 17,64 €. */
async function filledCart() {
  const keyboard = await createProduct({ name: 'Clavier', price: 25000 });
  const cable = await createProduct({ name: 'Câble', price: 9990 });
  const cart = await createCart([keyboard, 2], [cable, 1]);

  return { cart, keyboard, cable };
}

describe('creating a payment', () => {
  it('computes the total on the server and ignores any client amount', async () => {
    const { cart } = await filledCart();

    const response = await checkout(cart, { amount: 1, totalAmount: 1 });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      amount: 59990,
      currency: 'tnd',
      charge: { amount: 1764, currency: 'eur' },
    });
    expect(response.body.clientSecret).toMatch(/_secret$/);
  });

  it('creates a pending order with a snapshot of the items', async () => {
    const { cart } = await filledCart();

    const { body } = await checkout(cart);

    const order = await Order.findById(body.orderId).lean();
    expect(order).toMatchObject({ status: 'pending', totalAmount: 59990, cartId: cart.cartId });
    expect(order.items.map(({ name, price, quantity }) => [name, price, quantity])).toEqual([
      ['Clavier', 25000, 2],
      ['Câble', 9990, 1],
    ]);
    expect(order.stripePaymentIntentId).toMatch(/^pi_/);
  });

  it('sends Stripe the amount, the order id and an idempotency key', async () => {
    const { cart } = await filledCart();

    const { body } = await checkout(cart);

    expect(stripe.paymentIntents.create).toHaveBeenCalledWith(
      {
        amount: 1764,
        currency: 'eur',
        automatic_payment_methods: { enabled: true },
        metadata: { orderId: body.orderId },
      },
      { idempotencyKey: `order-${body.orderId}` },
    );
  });

  it('charges the promotional price, never the former one', async () => {
    const { cart, cable } = await filledCart();
    await Product.updateOne({ _id: cable._id }, { oldPrice: 50000 });

    expect((await checkout(cart)).body.amount).toBe(59990);
  });

  it('uses current prices, not the prices stored in the cart', async () => {
    const { cart, cable } = await filledCart();
    await Product.updateOne({ _id: cable._id }, { price: 15000 });

    expect((await checkout(cart)).body.amount).toBe(65000);
  });
});

describe('refusals', () => {
  const expectRefusal = async (cart, code) => {
    const response = await checkout(cart);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe(code);
    expect(await Order.countDocuments()).toBe(0);
    expect(stripe.paymentIntents.create).not.toHaveBeenCalled();
  };

  it('refuses an empty cart', async () => {
    await expectRefusal(await createCart(), 'EMPTY_CART');
  });

  it('refuses when the stock is no longer sufficient', async () => {
    const { cart, keyboard } = await filledCart();
    await Product.updateOne({ _id: keyboard._id }, { stock: 1 });

    await expectRefusal(cart, 'INSUFFICIENT_STOCK');
  });

  it('refuses when a product disappeared', async () => {
    const { cart, keyboard } = await filledCart();
    await Product.deleteOne({ _id: keyboard._id });

    await expectRefusal(cart, 'PRODUCT_UNAVAILABLE');
  });

  it('refuses a total below the card minimum', async () => {
    const sticker = await createProduct({ price: 10 });

    await expectRefusal(await createCart([sticker, 1]), 'AMOUNT_TOO_SMALL');
  });

  it('returns 404 for an unknown cart', async () => {
    const response = await checkout({ cartId: '3f2b8c1e-9d4a-4c7b-8e21-5a6f0b9d1c34' });

    expect(response.status).toBe(404);
  });
});

describe('repeated checkouts', () => {
  it('reuses the order and PaymentIntent of an unchanged cart', async () => {
    const { cart } = await filledCart();
    const first = await checkout(cart);

    const second = await checkout(cart);

    expect(second.status).toBe(200);
    expect(second.body).toEqual(first.body);
    expect(await Order.countDocuments()).toBe(1);
    expect(stripe.paymentIntents.create).toHaveBeenCalledTimes(1);
  });

  it('creates a single order for simultaneous requests', async () => {
    const { cart } = await filledCart();

    const responses = await Promise.all([checkout(cart), checkout(cart), checkout(cart)]);

    expect(responses.every((response) => response.status < 300)).toBe(true);
    expect(new Set(responses.map((response) => response.body.orderId)).size).toBe(1);
    expect(await Order.countDocuments()).toBe(1);
  });

  it('puts a failed order back to pending', async () => {
    const { cart } = await filledCart();
    const { body } = await checkout(cart);
    await Order.updateOne({ _id: body.orderId }, { status: 'failed' });

    await checkout(cart);

    expect((await Order.findById(body.orderId)).status).toBe('pending');
  });

  it('cancels the old order and PaymentIntent when the cart changed', async () => {
    const { cart, cable } = await filledCart();
    const first = await checkout(cart);
    await Product.updateOne({ _id: cable._id }, { price: 1500 });

    const second = await checkout(cart);

    const old = await Order.findById(first.body.orderId);
    expect(second.status).toBe(201);
    expect(second.body.orderId).not.toBe(first.body.orderId);
    expect(old.status).toBe('cancelled');
    expect(stripe.paymentIntents.cancel).toHaveBeenCalledWith(old.stripePaymentIntentId);
  });

  it.each(['succeeded', 'processing'])(
    'does not start a second payment when the intent is %s',
    async (status) => {
      const { cart } = await filledCart();
      const { body } = await checkout(cart);
      const { stripePaymentIntentId } = await Order.findById(body.orderId);
      stripe.intents.get(stripePaymentIntentId).status = status;

      const response = await checkout(cart);

      expect(response.status).toBe(409);
      expect(response.body.error).toMatchObject({
        code: 'PAYMENT_ALREADY_SUBMITTED',
        details: { orderId: body.orderId },
      });
    },
  );

  it('replaces a PaymentIntent that was canceled in Stripe', async () => {
    const { cart } = await filledCart();
    const first = await checkout(cart);
    const { stripePaymentIntentId } = await Order.findById(first.body.orderId);
    stripe.intents.get(stripePaymentIntentId).status = 'canceled';

    const second = await checkout(cart);

    expect(second.status).toBe(201);
    expect(second.body.orderId).not.toBe(first.body.orderId);
  });
});

describe('when cancelling the old PaymentIntent fails', () => {
  /** A first checkout, then a cart change, with Stripe refusing the cancellation. */
  async function changedCart(oldIntentStatus) {
    const { cart, cable } = await filledCart();
    const { body } = await checkout(cart);
    const { stripePaymentIntentId } = await Order.findById(body.orderId);
    stripe.intents.get(stripePaymentIntentId).status = oldIntentStatus;
    stripe.paymentIntents.cancel.mockRejectedValue(
      Object.assign(new Error('unexpected state'), { type: 'StripeInvalidRequestError' }),
    );
    await Product.updateOne({ _id: cable._id }, { price: 1500 });

    return { cart, oldOrderId: body.orderId };
  }

  it('blocks the new payment if the old one was paid', async () => {
    const { cart, oldOrderId } = await changedCart('succeeded');

    const response = await checkout(cart);

    expect(response.body.error.details).toEqual({ orderId: oldOrderId });
    expect(await Order.countDocuments()).toBe(1);
  });

  it('continues if the old intent is already canceled', async () => {
    const { cart } = await changedCart('canceled');

    expect((await checkout(cart)).status).toBe(201);
  });

  it('reports a provider error if the old intent is still payable', async () => {
    const { cart, oldOrderId } = await changedCart('requires_payment_method');

    expect((await checkout(cart)).status).toBe(502);
    expect((await Order.findById(oldOrderId)).status).toBe('pending');
  });
});

describe('Stripe failures', () => {
  it('answers 502 without leaking details, then reuses the order on retry', async () => {
    const { cart } = await filledCart();
    stripe.paymentIntents.create.mockRejectedValueOnce(
      Object.assign(new Error('Invalid API Key'), { type: 'StripeAuthenticationError' }),
    );

    const failed = await checkout(cart);
    const retried = await checkout(cart);

    expect(failed.status).toBe(502);
    expect(failed.body.error).toEqual({
      code: 'PAYMENT_PROVIDER_ERROR',
      message: 'The payment service is unavailable',
    });
    expect(retried.status).toBe(200);
    expect(await Order.countDocuments()).toBe(1);
  });
});

describe('customer details', () => {
  it('are stored on the order', async () => {
    const { cart } = await filledCart();

    const { body } = await checkout(cart);

    expect((await Order.findById(body.orderId)).customer.toObject()).toEqual(CUSTOMER);
  });

  it('can be corrected before paying, on the same order', async () => {
    const { cart } = await filledCart();
    const first = await checkout(cart);

    const second = await checkout(cart, { customer: { ...CUSTOMER, city: 'Sfax' } });

    expect(second.body.orderId).toBe(first.body.orderId);
    expect((await Order.findById(first.body.orderId)).customer.city).toBe('Sfax');
  });

  it.each([
    ['fullName', 'A'],
    ['email', 'nope'],
    ['phone', 'abc'],
    ['address', ''],
    ['city', '  '],
    ['postalCode', '!'],
    ['country', ''],
  ])('refuses an invalid %s', async (field, value) => {
    const { cart } = await filledCart();

    const response = await checkout(cart, { customer: { ...CUSTOMER, [field]: value } });

    expect(response.status).toBe(400);
    expect(response.body.error.details.map((d) => d.field)).toContain(`body.customer.${field}`);
    expect(await Order.countDocuments()).toBe(0);
  });

  it('are required', async () => {
    const { cart } = await filledCart();

    expect((await checkout(cart, { customer: undefined })).status).toBe(400);
  });

  it('are shown only to someone who knows the cart', async () => {
    const { cart } = await filledCart();
    const { body } = await checkout(cart);
    const read = (query = '') => request(app).get(`/api/orders/${body.orderId}${query}`);

    expect((await read()).body).not.toHaveProperty('customer');
    expect((await read('?cartId=3f2b8c1e-9d4a-4c7b-8e21-5a6f0b9d1c34')).body).not.toHaveProperty(
      'customer',
    );
    expect((await read(`?cartId=${cart.cartId}`)).body.customer).toEqual(CUSTOMER);
  });
});
