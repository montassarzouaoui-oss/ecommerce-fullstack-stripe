const mongoose = require('mongoose');
const env = require('../config/env');
const { ApiError } = require('../utils/api-error');

/** Turns any thrown error into an ApiError whose message is safe to send. */
function toApiError(error) {
  if (error instanceof ApiError) return error;

  // Two requests changed the same document at the same time.
  if (error instanceof mongoose.Error.VersionError) {
    return new ApiError(409, 'CONFLICT', 'The resource changed in the meantime, please retry');
  }

  // The call to Stripe failed (network, configuration, rejected request).
  if (error.type?.startsWith('Stripe')) {
    return new ApiError(502, 'PAYMENT_PROVIDER_ERROR', 'The payment service is unavailable');
  }

  // Errors raised by express.json() carry a 4xx status.
  if (error.type === 'entity.parse.failed') {
    return new ApiError(400, 'INVALID_JSON', 'The request body is not valid JSON');
  }
  if (error.status >= 400 && error.status < 500) {
    return new ApiError(error.status, 'BAD_REQUEST', 'The request could not be processed');
  }

  return new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong');
}

/** Single exit for errors: every one has the shape { error: { code, message, details? } }. */
// Express recognizes an error handler by its four parameters.
// eslint-disable-next-line no-unused-vars
function errorHandler(error, req, res, next) {
  const { status, code, message, details } = toApiError(error);

  // Unexpected errors are logged for us; the client only gets a generic message.
  if (status >= 500 && env.nodeEnv !== 'test') {
    process.stderr.write(`${req.method} ${req.originalUrl} failed: ${error.stack}\n`);
  }

  res.status(status).json({ error: { code, message, details } });
}

module.exports = errorHandler;
