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
    // select: false keeps the hash out of query results unless explicitly requested.
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    role: { type: String, required: true, enum: USER_ROLES, default: 'customer' },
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

module.exports = mongoose.model('User', userSchema);
