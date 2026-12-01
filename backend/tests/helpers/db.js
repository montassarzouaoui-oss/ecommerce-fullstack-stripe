const { randomUUID } = require('node:crypto');
const os = require('node:os');
const mongoose = require('mongoose');
const Cart = require('../../src/models/cart.model');
const Order = require('../../src/models/order.model');
const Product = require('../../src/models/product.model');
const User = require('../../src/models/user.model');

/** Connects the current test file to a fresh database and empties it between tests. */
function useDatabase() {
  beforeAll(async () => {
    await mongoose.connect(process.env.MONGO_TEST_URI, {
      dbName: `test-${randomUUID()}`,
      // The driver loads "os" with import(), which Jest does not support: pass it in.
      runtimeAdapters: { os },
    });
    // Unique and TTL indexes must exist before the tests rely on them.
    await Promise.all([Cart, Order, Product, User].map((model) => model.init()));
  });

  afterEach(async () => {
    await Promise.all(
      Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({})),
    );
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
}

let counter = 0;

function createProduct(overrides = {}) {
  counter += 1;
  return Product.create({
    name: `Produit ${counter}`,
    slug: `produit-${counter}`,
    // 10,000 DT: above the card minimum.
    price: 10000,
    stock: 10,
    category: 'accessories',
    ...overrides,
  });
}

/** A cart holding the given [product, quantity] lines. */
function createCart(...lines) {
  return Cart.create({
    items: lines.map(([product, quantity]) => ({
      product: product._id,
      quantity,
      priceAtAdd: product.price,
    })),
  });
}

/** Valid checkout details. */
const CUSTOMER = {
  fullName: 'Amina Ben Ali',
  email: 'amina@example.com',
  phone: '+216 20 123 456',
  address: '12 rue des Jasmins',
  city: 'Tunis',
  postalCode: '1002',
  country: 'Tunisie',
};

module.exports = { useDatabase, createProduct, createCart, CUSTOMER };
