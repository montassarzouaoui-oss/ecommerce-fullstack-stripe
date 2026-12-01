const mongoose = require('mongoose');
const { PRODUCT_CATEGORIES } = require('../utils/constants');
const { integerField, amountField } = require('./fields');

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
    price: amountField(),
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
// Keyword search on the name and description (French stemming).
productSchema.index(
  { name: 'text', description: 'text' },
  { weights: { name: 5, description: 1 }, default_language: 'french' },
);

module.exports = mongoose.model('Product', productSchema);
