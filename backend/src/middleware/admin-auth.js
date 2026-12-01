const { verifyAdminToken } = require('../services/admin-auth.service');
const { ApiError } = require('../utils/api-error');

/** For the routes of the back office: only its own token opens them. */
function requireAdmin(req, res, next) {
  const [scheme, token] = (req.get('authorization') ?? '').split(' ');
  if (!scheme) {
    throw new ApiError(401, 'AUTH_REQUIRED', 'Sign in to the back office');
  }
  verifyAdminToken(scheme === 'Bearer' ? token : '');
  next();
}

module.exports = { requireAdmin };
