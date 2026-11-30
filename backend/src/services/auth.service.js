const bcrypt = require('bcrypt');
const env = require('../config/env');
const User = require('../models/user.model');
const { ApiError } = require('../utils/api-error');
const { presentUser } = require('../utils/presenters');
const { signToken, assertAccountsEnabled } = require('./token.service');
const { verifyGoogleCredential } = require('./google.service');

// Work factor of the password hash. Lowered in tests to keep them fast.
const HASH_ROUNDS = env.nodeEnv === 'test' ? 4 : 12;

// Compared against when the email is unknown, so that both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', HASH_ROUNDS);

const isDuplicate = (error) => error.code === 11000;
const emailTaken = () => new ApiError(409, 'EMAIL_TAKEN', 'An account already uses this email');

const session = (user) => ({ token: signToken(user), user: presentUser(user) });

async function register({ name, email, password }) {
  // Checked first, so that nothing is written when accounts are off.
  assertAccountsEnabled();
  if (await User.exists({ email })) throw emailTaken();

  const passwordHash = await bcrypt.hash(password, HASH_ROUNDS);
  try {
    return session(await User.create({ name, email, passwordHash }));
  } catch (error) {
    // Registered by a simultaneous request.
    throw isDuplicate(error) ? emailTaken() : error;
  }
}

async function login({ email, password }) {
  assertAccountsEnabled();
  const user = await User.findOne({ email }).select('+passwordHash');
  const matches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  // One message for both cases: it does not reveal which emails have an account.
  if (!user?.passwordHash || !matches) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Wrong email or password');
  }

  return session(user);
}

/** Finds or creates the account of a verified Google identity. */
async function findGoogleUser({ googleId, email, name }) {
  const known = await User.findOne({ googleId });
  if (known) return known;

  const sameEmail = await User.findOne({ email }).select('+passwordHash');
  if (!sameEmail) return User.create({ googleId, email, name });

  sameEmail.googleId = googleId;
  if (sameEmail.passwordHash) {
    // Emails are not verified at registration: someone else may have chosen this password.
    // Google proves who owns the address, so the password and old sessions are dropped.
    sameEmail.passwordHash = undefined;
    sameEmail.tokenVersion += 1;
  }
  return sameEmail.save();
}

async function loginWithGoogle({ credential }) {
  assertAccountsEnabled();
  const identity = await verifyGoogleCredential(credential);

  try {
    return session(await findGoogleUser(identity));
  } catch (error) {
    // Two first sign-ins at once: the account now exists.
    if (!isDuplicate(error)) throw error;
    return session(await findGoogleUser(identity));
  }
}

module.exports = { register, login, loginWithGoogle };
