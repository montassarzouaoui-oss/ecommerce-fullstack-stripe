const request = require('supertest');
const app = require('../src/app');
const env = require('../src/config/env');
const Order = require('../src/models/order.model');
const { sendOrderEmail } = require('../src/services/email.service');
const { fulfillOrder } = require('../src/services/fulfillment.service');
const { renderOrderEmail } = require('../src/utils/order-email');
const { useDatabase, createProduct, CUSTOMER } = require('./helpers/db');

useDatabase();

const realFetch = global.fetch;
beforeEach(() => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 201 });
  Object.assign(env, { brevoApiKey: 'test-key', emailFrom: 'shop@example.com' });
});
afterAll(() => {
  global.fetch = realFetch;
  Object.assign(env, { brevoApiKey: undefined, emailFrom: undefined });
});

/** An unpaid order of one product per entry: [category, quantity, name]. */
async function createOrder(...lines) {
  const items = [];
  for (const [category, quantity, name = 'Article'] of lines) {
    const product = await createProduct({ category, name });
    items.push({ product: product._id, name, price: 10000, quantity });
  }
  return Order.create({
    cartId: 'cart',
    customer: CUSTOMER,
    items,
    totalAmount: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
  });
}

const sent = () => JSON.parse(global.fetch.mock.calls[0][1].body);

describe('digital delivery', () => {
  it('gives one code per unit as soon as the order is paid, and marks it delivered', async () => {
    const order = await createOrder(['digital', 2, 'Carte cadeau']);

    await fulfillOrder(order._id);
    await fulfillOrder(order._id);

    const paid = await Order.findById(order.id);
    expect(paid).toMatchObject({ status: 'paid', delivery: 'delivered' });
    expect(paid.codes).toHaveLength(2);
    expect(new Set(paid.codes.map((entry) => entry.code)).size).toBe(2);
    expect(paid.codes[0].code).toMatch(/^DEMO-\w{4}-\w{4}-\w{4}$/);
  });

  it('leaves an order with a parcel to be prepared', async () => {
    const order = await createOrder(['digital', 1], ['accessories', 1]);

    await fulfillOrder(order._id);

    const paid = await Order.findById(order.id);
    expect(paid.delivery).toBeUndefined();
    expect(paid.codes).toHaveLength(1);
  });

  it('hides the codes from anyone but the owner', async () => {
    const order = await createOrder(['digital', 1]);
    await fulfillOrder(order._id);

    const stranger = await request(app).get(`/api/orders/${order.id}`);
    const tracked = await request(app).get(`/api/orders/track/${order.number}`);

    expect(stranger.body.codes).toBeUndefined();
    expect(tracked.body.codes).toBeUndefined();
  });

  it('shows the codes with the right cart', async () => {
    const order = await createOrder(['digital', 1]);
    const cartId = '3f0c1a52-9d7e-4a3b-9b61-2b7e6f4a1c90';
    await Order.updateOne({ _id: order._id }, { cartId });
    await fulfillOrder(order._id);

    const response = await request(app).get(`/api/orders/${order.id}?cartId=${cartId}`);

    expect(response.body.codes).toEqual([{ name: 'Article', code: expect.any(String) }]);
  });
});

describe('order e-mail', () => {
  it('sends the number and the codes once, with names made harmless', async () => {
    const order = await createOrder(['digital', 1, '<b>Carte</b>']);
    await fulfillOrder(order._id);

    await sendOrderEmail(order._id);
    await sendOrderEmail(order._id);

    expect(global.fetch).toHaveBeenCalledTimes(1);
    const { to, subject, textContent, htmlContent } = sent();
    const { codes } = await Order.findById(order.id);
    expect(to).toEqual([{ email: CUSTOMER.email }]);
    expect(subject).toContain(order.number);
    expect(textContent).toContain(codes[0].code);
    expect(htmlContent).toContain('&lt;b&gt;Carte');
    expect(htmlContent).not.toContain('<b>');
  });

  it('sends nothing for an unpaid order or without a configured service', async () => {
    const order = await createOrder(['digital', 1]);
    await sendOrderEmail(order._id);

    await fulfillOrder(order._id);
    env.brevoApiKey = undefined;
    await sendOrderEmail(order._id);

    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('keeps the order paid and can retry when the service refuses', async () => {
    global.fetch.mockResolvedValueOnce({ ok: false, status: 401 });
    const write = jest.spyOn(process.stderr, 'write').mockImplementation(() => true);
    const order = await createOrder(['accessories', 1]);
    await fulfillOrder(order._id);

    await sendOrderEmail(order._id);

    expect(write.mock.calls[0][0]).not.toContain('test-key');
    expect((await Order.findById(order.id)).emailedAt).toBeUndefined();
    await sendOrderEmail(order._id);
    expect(global.fetch).toHaveBeenCalledTimes(2);
    write.mockRestore();
  });

  it('stops after three e-mails a day to the same address', async () => {
    for (let i = 0; i < 5; i += 1) {
      const order = await createOrder(['accessories', 1]);
      await fulfillOrder(order._id);
      await sendOrderEmail(order._id);
    }

    expect(global.fetch).toHaveBeenCalledTimes(3);
  });
});

describe('order e-mail design', () => {
  const order = {
    number: 'CMD-7K3F-9QXM',
    customer: { fullName: 'Amina <script> Ben Ali' },
    items: [{ name: 'Portable', price: 1849500, quantity: 2 }],
    totalAmount: 3699000,
    currency: 'tnd',
  };

  it('greets by first name, groups thousands and links to the tracking page', () => {
    const { htmlContent, textContent } = renderOrderEmail(order, 'https://shop.test');

    expect(htmlContent).toContain('Merci, Amina !');
    expect(htmlContent).toContain('3 699,000 DT');
    expect(htmlContent).toContain('href="https://shop.test/orders"');
    expect(htmlContent).not.toContain('<script>');
    expect(htmlContent).not.toContain('Vos codes');
    expect(textContent).toContain('2 × Portable : 3 699,000 DT');
  });

  it('does without a name, and writes old euro orders in euros', () => {
    const { htmlContent } = renderOrderEmail(
      { ...order, customer: undefined, currency: 'eur', totalAmount: 1999 },
      'https://shop.test',
    );

    expect(htmlContent).toContain('Merci !');
    expect(htmlContent).toContain('19,99 €');
  });
});
