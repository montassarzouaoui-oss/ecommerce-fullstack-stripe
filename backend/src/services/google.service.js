const { OAuth2Client } = require('google-auth-library');
const env = require('../config/env');
const { ApiError } = require('../utils/api-error');

const client = new OAuth2Client();

const invalid = () =>
  new ApiError(401, 'INVALID_GOOGLE_TOKEN', 'Google sign-in could not be verified');

/**
 * Checks the ID token that Google gave to the browser: signature, issuer, expiry,
 * and that it was issued for this application (audience).
 */
async function verifyGoogleCredential(credential) {
  if (!env.googleClientId) {
    throw new ApiError(503, 'GOOGLE_UNAVAILABLE', 'Google sign-in is not enabled on this server');
  }

  let payload;
  try {
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: env.googleClientId,
    });
    payload = ticket.getPayload();
  } catch {
    throw invalid();
  }

  if (!payload?.sub || !payload.email || !payload.email_verified) throw invalid();

  return {
    googleId: payload.sub,
    email: payload.email.toLowerCase(),
    name: (payload.name || payload.email.split('@')[0]).slice(0, 80),
  };
}

module.exports = { verifyGoogleCredential };
