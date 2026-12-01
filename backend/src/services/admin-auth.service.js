// The back office has its own sign-in, apart from customer accounts: one fixed account,
// and tokens signed with a different key, so neither kind is ever accepted for the other.
const { createHash, createHmac, timingSafeEqual } = require('node:crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { ApiError } = require('../utils/api-error');

const ALGORITHM = 'HS256';
const LIFETIME = '8h';

function key() {
  if (!env.jwtSecret) {
    throw new ApiError(503, 'AUTH_UNAVAILABLE', 'The back office is not enabled on this server');
  }
  // Derived from the password too: changing it ends the sessions already open.
  return createHmac('sha256', env.jwtSecret).update(`admin:${env.adminPassword}`).digest('hex');
}

/** Compared through hashes, in a time that does not depend on how much matches. */
function sameText(a, b) {
  const hash = (text) => createHash('sha256').update(text).digest();
  return timingSafeEqual(hash(a), hash(b));
}

function signIn({ username, password }) {
  const signingKey = key();
  const known = sameText(username, env.adminUsername);
  const matches = sameText(password, env.adminPassword);
  if (!known || !matches) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Wrong user name or password');
  }

  return {
    token: jwt.sign({}, signingKey, {
      algorithm: ALGORITHM,
      expiresIn: LIFETIME,
      subject: 'admin',
    }),
  };
}

/** Throws unless the token was issued by signIn. */
function verifyAdminToken(token) {
  const signingKey = key();
  try {
    jwt.verify(token, signingKey, { algorithms: [ALGORITHM], subject: 'admin' });
  } catch {
    throw new ApiError(401, 'INVALID_TOKEN', 'The session is invalid or has expired');
  }
}

module.exports = { signIn, verifyAdminToken };
