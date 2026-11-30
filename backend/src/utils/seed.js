const mongoose = require('mongoose');
const { connectDatabase } = require('../config/db');
const env = require('../config/env');
const Cart = require('../models/cart.model');
const Order = require('../models/order.model');
const Product = require('../models/product.model');
const User = require('../models/user.model');
const products = require('./seed-data');

/**
 * Inserts or updates the sample catalog, matching products by slug.
 * Safe to run again: ids stay the same, and carts and orders are not touched.
 */
async function seedProducts(data = products) {
  // Upserts skip document validation, so validate everything before writing anything.
  await Promise.all(data.map((item) => new Product(item).validate()));

  const result = await Product.bulkWrite(
    data.map((item) => ({
      updateOne: { filter: { slug: item.slug }, update: { $set: item }, upsert: true },
    })),
  );

  return { created: result.upsertedCount, matched: result.matchedCount };
}

async function main() {
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI is missing (see backend/.env.example)');
  }

  await connectDatabase(env.mongodbUri);
  try {
    // Name the target (never the credentials) so the wrong database is noticed.
    const { host, name } = mongoose.connection;
    process.stdout.write(`Seeding database "${name}" on ${host}\n`);

    await Promise.all([Cart, Order, Product, User].map((model) => model.init()));
    const { created, matched } = await seedProducts();

    process.stdout.write(`Products created: ${created}, already present: ${matched}\n`);
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  main().catch((error) => {
    process.stderr.write(`Seed failed: ${error.message}\n`);
    process.exit(1);
  });
}

module.exports = { seedProducts };
