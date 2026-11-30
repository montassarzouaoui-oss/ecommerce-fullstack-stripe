const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { ApiError } = require('../utils/api-error');

const ALGORITHM = 'HS256';
const LIFETIME = '7d';

function secret() {
  if (!env.jwtSecret) {
    throw new ApiError(503, 'AUTH_UNAVAILABLE', 'Accounts are not enabled on this server');
  }
  return env.jwtSecret;
}

/** A signed token carrying only the user id and token version. Its content is not secret. */
function signToken(user) {
  return jwt.sign({ v: user.tokenVersion }, secret(), {
    algorithm: ALGORITHM,
    expiresIn: LIFETIME,
    subject: String(user._id),
  });
}

/** The payload of a genuine, unexpired token; throws otherwise. */
function verifyToken(token) {
  const key = secret();
  try {
    // The algorithm is fixed here, never taken from the token itself.
    return jwt.verify(token, key, { algorithms: [ALGORITHM] });
  } catch {
    throw new ApiError(401, 'INVALID_TOKEN', 'The session is invalid or has expired');
  }
}

module.exports = { signToken, verifyToken, assertAccountsEnabled: secret };
