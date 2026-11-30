const Product = require('../models/product.model');
const { notFound } = require('../utils/api-error');
const { presentProduct } = require('../utils/presenters');

async function listProducts({ category, search, page, limit }) {
  const filter = {};
  if (category) filter.category = category;
  if (search) filter.$text = { $search: search };

  // Best matches first when searching, alphabetical otherwise. _id keeps pages stable.
  const sort = search ? { score: { $meta: 'textScore' }, _id: 1 } : { name: 1, _id: 1 };

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return {
    data: products.map(presentProduct),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

async function getProduct(id) {
  const product = await Product.findById(id).lean();
  if (!product) throw notFound('Product not found');

  return presentProduct(product);
}

module.exports = { listProducts, getProduct };
