const User = require('../models/user.model');
const { verifyToken } = require('../services/token.service');
const { ApiError } = require('../utils/api-error');

/** The user of the "Authorization: Bearer <token>" header, or undefined without a header. */
async function readUser(req) {
  const header = req.get('authorization');
  if (!header) return undefined;

  const [scheme, token] = header.split(' ');
  const payload = verifyToken(scheme === 'Bearer' ? token : '');
  const user = await User.findById(payload.sub);

  // The account was deleted, or its tokens were revoked.
  if (!user || user.tokenVersion !== payload.v) {
    throw new ApiError(401, 'INVALID_TOKEN', 'The session is invalid or has expired');
  }
  return user;
}

/** For routes open to guests: sets req.user when a valid token is sent. */
async function optionalAuth(req, res, next) {
  req.user = await readUser(req);
  next();
}

/** For routes reserved to signed-in users. */
async function requireAuth(req, res, next) {
  req.user = await readUser(req);
  if (!req.user) {
    throw new ApiError(401, 'AUTH_REQUIRED', 'Sign in to continue');
  }
  next();
}

module.exports = { optionalAuth, requireAuth };
