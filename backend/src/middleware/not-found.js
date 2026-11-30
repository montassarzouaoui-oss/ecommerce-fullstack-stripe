const { notFound } = require('../utils/api-error');

/** Reached only when no route matched. */
function routeNotFound(req) {
  throw notFound(`Route ${req.method} ${req.path} does not exist`);
}

module.exports = routeNotFound;
