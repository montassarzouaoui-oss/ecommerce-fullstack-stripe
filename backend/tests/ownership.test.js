// What belongs to an account: carts, orders, and the merge of a guest's belongings.
jest.mock('stripe', () => require('./helpers/stripe-mock'));

const request = require('supertest');
const stripe = require('stripe');
const app = require('../src/app');
const Cart = require('../src/models/cart.model');
const Order = require('../src/models/order.model');
const Product = require('../src/models/product.model');
const User = require('../src/models/user.model');
const { signToken } = require('../src/services/token.service');
const { useDatabase, createProduct, createCart, CUSTOMER } = require('./helpers/db');

useDatabase();
beforeEach(() => stripe.reset());

let alice;
let bob;
let product;

async function createUser(name) {
  const user = await User.create({ name, email: `${name}@example.com`, passwordHash: 'x' });
  return { user, auth: { Authorization: `Bearer ${signToken(user)}` } };
}

beforeEach(async () => {
  [alice, bob] = [await createUser('alice'), await createUser('bob')];
  product = await createProduct({ stock: 5 });
});

const api = (who) => {
  const send = (method, url) =>
    request(app)
      [method](url)
      .set(who?.auth ?? {});
  return {
    get: (url) => send('get', url),
    post: (url, body) => send('post', url).send(body),
    delete: (url) => send('delete', url),
  };
};
const merge = (who, cartId) => api(who).post('/api/cart/merge', { cartId });
const checkout = (who, cartId) =>
  api(who).post('/api/checkout/create-payment-intent', { cartId, customer: CUSTOMER });
const quantities = (body) => body.cart.items.map((item) => item.quantity);

describe('account carts', () => {
  it('gives each account a single cart', async () => {
    const first = await api(alice).post('/api/cart');
    const second = await api(alice).post('/api/cart');

    expect(second.body.cartId).toBe(first.body.cartId);
    expect(await Cart.countDocuments({ user: alice.user._id })).toBe(1);
  });

  it('creates one cart for simultaneous requests', async () => {
    const responses = await Promise.all([
      api(alice).post('/api/cart'),
      api(alice).post('/api/cart'),
    ]);

    expect(new Set(responses.map((r) => r.body.cartId)).size).toBe(1);
  });

  it('replaces an expired cart', async () => {
    const old = (await api(alice).post('/api/cart')).body;
    await Cart.updateOne({ cartId: old.cartId }, { expiresAt: new Date(0) });

    const next = await api(alice).post('/api/cart');

    expect(next.body.cartId).not.toBe(old.cartId);
  });

  it.each([
    ['a guest', () => undefined],
    ['another account', () => bob],
  ])('is hidden from %s', async (_label, who) => {
    const { cartId } = (await api(alice).post('/api/cart')).body;
    const intruder = api(who());

    const attempts = await Promise.all([
      intruder.get(`/api/cart/${cartId}`),
      intruder.post(`/api/cart/${cartId}/items`, { productId: product.id }),
      intruder.delete(`/api/cart/${cartId}`),
      checkout(who(), cartId),
    ]);

    expect(attempts.map((r) => r.status)).toEqual([404, 404, 404, 404]);
    expect((await api(alice).get(`/api/cart/${cartId}`)).status).toBe(200);
  });
});

describe('POST /api/cart/merge', () => {
  it('requires an account', async () => {
    expect((await merge(undefined)).status).toBe(401);
  });

  it('returns null when there is nothing', async () => {
    expect((await merge(alice)).body).toEqual({ cart: null });
  });

  it('gives the guest cart to an account that has none', async () => {
    const guest = await createCart([product, 2]);

    const response = await merge(alice, guest.cartId);

    expect(response.body.cart.cartId).toBe(guest.cartId);
    expect(quantities(response.body)).toEqual([2]);
    expect(String((await Cart.findById(guest._id)).user)).toBe(alice.user.id);
  });

  it('adds the guest lines to the existing cart, within the stock', async () => {
    const other = await createProduct({ stock: 9 });
    const mine = await createCart([product, 3]);
    await merge(alice, mine.cartId);
    const guest = await createCart([product, 4], [other, 1]);

    const response = await merge(alice, guest.cartId);

    expect(response.body.cart.cartId).toBe(mine.cartId);
    expect(quantities(response.body)).toEqual([5, 1]);
    expect(await Cart.findById(guest._id)).toBeNull();
  });

  it('skips deleted or sold-out products', async () => {
    const mine = await createCart();
    await merge(alice, mine.cartId);
    const soldOut = await createProduct({ stock: 0 });
    const gone = await createProduct();
    const guest = await createCart([soldOut, 1], [gone, 1]);
    await Product.deleteOne({ _id: gone._id });

    expect(quantities((await merge(alice, guest.cartId)).body)).toEqual([]);
  });

  it('is harmless when repeated', async () => {
    const guest = await createCart([product, 2]);
    await merge(alice, guest.cartId);

    expect(quantities((await merge(alice, guest.cartId)).body)).toEqual([2]);
  });

  it('never takes the cart or orders of another account', async () => {
    const theirs = await createCart([product, 1]);
    await merge(bob, theirs.cartId);

    const response = await merge(alice, theirs.cartId);

    expect(response.body.cart).toBeNull();
    expect(String((await Cart.findById(theirs._id)).user)).toBe(bob.user.id);
  });

  it('moves the guest orders to the account and its cart', async () => {
    const mine = await createCart();
    await merge(alice, mine.cartId);
    const guest = await createCart([product, 1]);
    const { orderId } = (await checkout(undefined, guest.cartId)).body;

    await merge(alice, guest.cartId);

    const order = await Order.findById(orderId);
    expect(String(order.user)).toBe(alice.user.id);
    expect(order.cartId).toBe(mine.cartId);
  });
});

describe('orders', () => {
  async function orderOf(who) {
    const cart = await createCart([product, 1]);
    if (who) await merge(who, cart.cartId);
    const { body } = await checkout(who, cart.cartId);
    return { cartId: cart.cartId, orderId: body.orderId };
  }

  it('records the account at checkout', async () => {
    const { orderId } = await orderOf(alice);

    expect(String((await Order.findById(orderId)).user)).toBe(alice.user.id);
  });

  it('shows an account its own orders only', async () => {
    const mine = await orderOf(alice);
    await orderOf(bob);

    const { body } = await api(alice).get('/api/orders');

    expect(body.data.map((order) => order.id)).toEqual([mine.orderId]);
  });

  it('hides an account order from guests and other accounts', async () => {
    const { orderId, cartId } = await orderOf(alice);

    expect((await api(alice).get(`/api/orders/${orderId}`)).status).toBe(200);
    expect((await api(bob).get(`/api/orders/${orderId}`)).status).toBe(404);
    expect((await api().get(`/api/orders/${orderId}`)).status).toBe(404);
    expect((await api().get(`/api/orders?cartId=${cartId}`)).body.data).toEqual([]);
  });

  it('keeps guest checkout working without any account', async () => {
    const { orderId, cartId } = await orderOf();

    expect((await api().get(`/api/orders/${orderId}`)).status).toBe(200);
    expect((await api().get(`/api/orders?cartId=${cartId}`)).body.data).toHaveLength(1);
  });
});
