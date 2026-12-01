const Product = require('../models/product.model');
const { notFound } = require('../utils/api-error');
const { DIGITAL_CATEGORY, FILTERABLE_SPECS } = require('../utils/constants');
const { presentProduct } = require('../utils/presenters');

// _id last keeps pages stable when two products are equal on the first criterion.
const SORTS = {
  name: { name: 1, _id: 1 },
  price_asc: { price: 1, _id: 1 },
  price_desc: { price: -1, _id: 1 },
};

/** Without a category, only computer products: a search still looks everywhere. */
const hardwareOnly = { $ne: DIGITAL_CATEGORY };

/** Words of the search that name a brand narrow the results to it. */
async function readSearch(search = '') {
  if (!search) return { text: '', named: [] };

  const known = await Product.distinct('brand');
  const words = search.split(/\s+/);
  const isBrand = (word) => known.find((brand) => brand.toLowerCase() === word.toLowerCase());

  return {
    text: words.filter((word) => !isBrand(word)).join(' '),
    named: words.map(isBrand).filter(Boolean),
  };
}

function buildFilter(query, { text, named }) {
  const { category, minPrice, maxPrice, inStock, incoming, promo, trending, brand, specs } = query;
  const filter = {};
  if (category) filter.category = category;
  else if (!query.search) filter.category = hardwareOnly;
  if (trending === 'true') filter.trending = true;
  // Compares two fields of the same product: a reduction is an old price above today's.
  if (promo === 'true') filter.$expr = { $gt: ['$oldPrice', '$price'] };
  if (text) filter.$text = { $search: text };

  // Several brands widen the choice; a named brand and a ticked one must both match.
  const brandChoices = [named, brand ?? []].filter((list) => list.length > 0);
  if (brandChoices.length > 0) {
    filter.$and = brandChoices.map((list) => ({ brand: { $in: list } }));
  }
  // Values of one specification widen the choice; different specifications narrow it.
  if (specs) {
    filter.$and = [
      ...(filter.$and ?? []),
      ...specs.map(([name, values]) => ({
        specs: { $elemMatch: { name, value: { $in: values } } },
      })),
    ];
  }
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
  const { sort, page, limit } = query;
  const search = await readSearch(query.search);
  const filter = buildFilter(query, search);

  // Without an explicit choice: best matches first when searching, alphabetical otherwise.
  const order =
    SORTS[sort] ?? (search.text ? { score: { $meta: 'textScore' }, _id: 1 } : SORTS.name);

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

/** "16 Go" before "1 To": sizes are compared by what they measure. */
function compareValues(a, b) {
  const size = (value) => {
    const match = /^([\d,]+)\s*(Go|To)$/.exec(value);
    if (!match) return null;
    return Number(match[1].replace(',', '.')) * (match[2] === 'To' ? 1000 : 1);
  };
  if (size(a) !== null && size(b) !== null) return size(a) - size(b);
  return a.localeCompare(b, 'fr', { numeric: true });
}

/** The brands and specification values available in a category, with their counts. */
async function listFacets({ category }) {
  const [result] = await Product.aggregate([
    { $match: { category: category ?? hardwareOnly } },
    {
      $facet: {
        brands: [
          { $match: { brand: { $nin: ['', null] } } },
          { $group: { _id: '$brand', count: { $sum: 1 } } },
        ],
        specs: [
          { $unwind: '$specs' },
          { $match: { 'specs.name': { $in: [...FILTERABLE_SPECS] } } },
          {
            $group: {
              _id: { name: '$specs.name', value: '$specs.value' },
              count: { $sum: 1 },
            },
          },
        ],
      },
    },
  ]);

  const brands = result.brands
    .map(({ _id, count }) => ({ value: _id, count }))
    .sort((a, b) => compareValues(a.value, b.value));

  const specs = FILTERABLE_SPECS.map((name) => ({
    name,
    values: result.specs
      .filter((entry) => entry._id.name === name)
      .map((entry) => ({ value: entry._id.value, count: entry.count }))
      .sort((a, b) => compareValues(a.value, b.value)),
  }))
    // A single value would filter nothing.
    .filter((spec) => spec.values.length > 1);

  return { brands, specs };
}

async function getProduct(id) {
  const product = await Product.findById(id).lean();
  if (!product) throw notFound('Product not found');

  return presentProduct(product);
}

module.exports = { listProducts, listFacets, getProduct };
