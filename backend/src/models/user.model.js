const mongoose = require('mongoose');
const { USER_ROLES } = require('../utils/constants');

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'email is not valid'],
    },
    // Absent for accounts that only sign in with Google.
    // select: false keeps the hash out of query results unless explicitly requested.
    passwordHash: {
      type: String,
      select: false,
    },
    // Google's permanent identifier of the person.
    googleId: { type: String },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    role: { type: String, required: true, enum: USER_ROLES, default: 'customer' },
    // Raising it makes every token issued before invalid.
    tokenVersion: { type: Number, required: true, default: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      // Second safety net: the hash never leaves the API.
      transform: (doc, ret) => {
        delete ret.passwordHash;
        return ret;
      },
    },
  },
);

userSchema.index(
  { googleId: 1 },
  { unique: true, partialFilterExpression: { googleId: { $type: 'string' } } },
);

// A new account must have a way to sign in.
userSchema.pre('validate', function requireCredential() {
  if (this.isNew && !this.passwordHash && !this.googleId) {
    this.invalidate('passwordHash', 'a password or a Google account is required');
  }
});

module.exports = mongoose.model('User', userSchema);
