const request = require('supertest');
const app = require('../src/app');
const Cart = require('../src/models/cart.model');
const Product = require('../src/models/product.model');
const { useDatabase, createProduct, createCart } = require('./helpers/db');

useDatabase();

const UNKNOWN_CART = '3f2b8c1e-9d4a-4c7b-8e21-5a6f0b9d1c34';
const UNKNOWN_ID = '0123456789abcdef01234567';

const api = () => request(app);
const urlOf = (cart) => `/api/cart/${cart.cartId}`;
const add = (cart, body) =>
  api()
    .post(`${urlOf(cart)}/items`)
    .send(body);

describe('cart creation and reading', () => {
  it('creates an empty cart and gives its location', async () => {
    const response = await api().post('/api/cart');

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ items: [], itemCount: 0, total: 0, currency: 'eur' });
    expect(response.headers.location).toBe(urlOf(response.body));
    expect((await api().get(response.headers.location)).status).toBe(200);
  });

  it('returns 404 for an unknown cart', async () => {
    expect((await api().get(`/api/cart/${UNKNOWN_CART}`)).status).toBe(404);
  });

  it('treats an expired cart as missing', async () => {
    const cart = await createCart();
    await Cart.updateOne({ _id: cart._id }, { expiresAt: new Date(Date.now() - 1000) });

    expect((await api().get(urlOf(cart))).status).toBe(404);
  });
});

describe('adding products', () => {
  it('adds a line using the price from the database', async () => {
    const product = await createProduct({ price: 2500 });
    const cart = await createCart();

    const response = await add(cart, { productId: product.id, quantity: 2, priceAtAdd: 1 });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ itemCount: 2, total: 5000 });
    expect(response.body.items[0]).toMatchObject({ priceAtAdd: 2500, lineTotal: 5000 });
  });

  it('adds one unit by default and merges repeated additions', async () => {
    const product = await createProduct();
    const cart = await createCart([product, 1]);

    const response = await add(cart, { productId: product.id.toUpperCase() });

    expect(response.status).toBe(200);
    expect(response.body.items).toHaveLength(1);
    expect(response.body.itemCount).toBe(2);
  });

  it('refuses to exceed the stock, counting what is already in the cart', async () => {
    const product = await createProduct({ stock: 3 });
    const cart = await createCart([product, 2]);

    const response = await add(cart, { productId: product.id, quantity: 2 });

    expect(response.status).toBe(409);
    expect(response.body.error).toMatchObject({
      code: 'INSUFFICIENT_STOCK',
      details: { available: 3 },
    });
    expect((await Cart.findById(cart._id)).items[0].quantity).toBe(2);
  });

  it.each([0, -1])('rejects a quantity of %p', async (quantity) => {
    const product = await createProduct();
    const cart = await createCart();

    expect((await add(cart, { productId: product.id, quantity })).status).toBe(400);
  });

  it('returns 404 for an unknown product or cart', async () => {
    const product = await createProduct();
    const cart = await createCart();

    expect((await add(cart, { productId: UNKNOWN_ID })).status).toBe(404);
    expect((await add({ cartId: UNKNOWN_CART }, { productId: product.id })).status).toBe(404);
  });

  it('postpones the expiry of the cart', async () => {
    const product = await createProduct();
    const cart = await createCart();
    await Cart.updateOne({ _id: cart._id }, { expiresAt: new Date(Date.now() + 60_000) });

    const { body } = await add(cart, { productId: product.id });

    expect(new Date(body.expiresAt).getTime()).toBeGreaterThan(Date.now() + 86_400_000);
  });

  it('never duplicates a line or loses a unit with simultaneous requests', async () => {
    const product = await createProduct({ stock: 50 });
    const cart = await createCart();

    const responses = await Promise.all(
      Array.from({ length: 6 }, () => add(cart, { productId: product.id })),
    );

    const accepted = responses.filter((response) => response.status < 300).length;
    const saved = await Cart.findById(cart._id);
    expect(responses.every((response) => [200, 201, 409].includes(response.status))).toBe(true);
    expect(saved.items).toHaveLength(1);
    expect(saved.items[0].quantity).toBe(accepted);
  });
});

describe('changing and removing lines', () => {
  let product;
  let cart;
  let itemUrl;

  beforeEach(async () => {
    product = await createProduct({ stock: 5 });
    cart = await createCart([product, 2]);
    itemUrl = `${urlOf(cart)}/items/${product.id}`;
  });

  it('sets a new quantity', async () => {
    const response = await api().patch(itemUrl).send({ quantity: 5 });

    expect(response.status).toBe(200);
    expect(response.body.itemCount).toBe(5);
  });

  it('refuses a quantity above the stock', async () => {
    expect((await api().patch(itemUrl).send({ quantity: 6 })).status).toBe(409);
  });

  it('removes a line', async () => {
    const response = await api().delete(itemUrl);

    expect(response.status).toBe(200);
    expect(response.body.items).toEqual([]);
  });

  it('empties the cart but keeps it', async () => {
    expect((await api().delete(urlOf(cart))).body.items).toEqual([]);
    expect((await api().get(urlOf(cart))).status).toBe(200);
  });

  it.each(['patch', 'delete'])('%s on a product that is not in the cart is 404', async (method) => {
    const url = `${urlOf(cart)}/items/${UNKNOWN_ID}`;

    const response = await api()[method](url).send({ quantity: 1 });

    expect(response.status).toBe(404);
  });

  it('hides a product deleted from the catalog', async () => {
    await Product.deleteOne({ _id: product._id });

    const { body } = await api().get(urlOf(cart));

    expect(body).toMatchObject({ items: [], total: 0 });
  });
});
