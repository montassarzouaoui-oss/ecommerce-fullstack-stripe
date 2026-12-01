const mongoose = require('mongoose');
const { PRODUCT_CATEGORIES } = require('../utils/constants');
const { integerField, amountField } = require('./fields');

// One line of the technical sheet, e.g. { name: 'RAM', value: '16 Go' }.
const specSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 40 },
    value: { type: String, required: true, trim: true, maxlength: 80 },
  },
  { _id: false },
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    // Readable unique identifier, e.g. "ecran-27-pouces-qhd".
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug may only contain a-z, 0-9 and single hyphens'],
    },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    brand: { type: String, trim: true, maxlength: 60, default: '' },
    // The shop's code for the product, quoted by customers.
    reference: { type: String, trim: true, maxlength: 40, default: '' },
    specs: { type: [specSchema], default: [] },
    price: amountField(),
    // The price before a promotion, shown crossed out. Only "price" is ever charged.
    oldPrice: {
      type: Number,
      default: null,
      validate: {
        validator(oldPrice) {
          return oldPrice === null || (Number.isInteger(oldPrice) && oldPrice > this.price);
        },
        message: 'oldPrice must be a whole amount above the current price',
      },
    },
    // Shown with a "Nouveau" badge. ("isNew" is a name Mongoose keeps for itself.)
    newArrival: { type: Boolean, default: false },
    // Put forward on the home page, chosen by the shop.
    trending: { type: Boolean, default: false },
    category: { type: String, required: true, enum: PRODUCT_CATEGORIES },
    stock: integerField(0, { default: 0 }),
    // "En arrivage": announced and not yet in stock.
    incoming: {
      type: Boolean,
      default: false,
      validate: {
        validator(incoming) {
          return !incoming || this.stock === 0;
        },
        message: 'a product on its way cannot have stock yet',
      },
    },
    imageUrl: { type: String, trim: true, default: '' },
  },
  { timestamps: true },
);

// Catalog filtering by category, sorted or filtered by price.
productSchema.index({ category: 1, price: 1 });
// Brand and specification filters.
productSchema.index({ brand: 1 });
productSchema.index({ 'specs.name': 1, 'specs.value': 1 });
// Keyword search on the name and description (French stemming).
productSchema.index(
  { name: 'text', description: 'text' },
  { weights: { name: 5, description: 1 }, default_language: 'french' },
);

module.exports = mongoose.model('Product', productSchema);
