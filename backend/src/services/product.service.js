const Product = require('../models/product.model');
const { notFound } = require('../utils/api-error');
const { presentProduct } = require('../utils/presenters');

// _id last keeps pages stable when two products are equal on the first criterion.
const SORTS = {
  name: { name: 1, _id: 1 },
  price_asc: { price: 1, _id: 1 },
  price_desc: { price: -1, _id: 1 },
};

function buildFilter({ category, search, minPrice, maxPrice, inStock, incoming }) {
  const filter = {};
  if (category) filter.category = category;
  if (search) filter.$text = { $search: search };
  if (inStock === 'true') filter.stock = { $gt: 0 };
  if (incoming === 'true') {
    filter.incoming = true;
    // Asking for both "in stock" and "on its way" rightly finds nothing.
    filter.stock ??= 0;
  }
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {
      ...(minPrice !== undefined && { $gte: minPrice }),
      ...(maxPrice !== undefined && { $lte: maxPrice }),
    };
  }
  return filter;
}

async function listProducts(query) {
  const { search, sort, page, limit } = query;
  const filter = buildFilter(query);

  // Without an explicit choice: best matches first when searching, alphabetical otherwise.
  const order = SORTS[sort] ?? (search ? { score: { $meta: 'textScore' }, _id: 1 } : SORTS.name);

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort(order)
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
