const productService = require('../services/product.service');

// Express 5 passes errors from async handlers to the error middleware.

async function list(req, res) {
  res.json(await productService.listProducts(req.validated.query));
}

async function facets(req, res) {
  res.json(await productService.listFacets(req.validated.query));
}

async function getById(req, res) {
  res.json(await productService.getProduct(req.validated.params.id));
}

module.exports = { list, facets, getById };
