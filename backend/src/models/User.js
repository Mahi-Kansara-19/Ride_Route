const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const SALT_ROUNDS = 10;

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  phone: { type: String, trim: true, default: '' },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['passenger', 'admin'], default: 'passenger' },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

// Virtual field for plain password (not stored)
UserSchema.virtual('password')
  .set(function (pwd) {
    this._password = pwd;
  })
  .get(function () {
    return this._password;
  });

// Hash password before save if a plain password was set
// NOTE: Password hashing is handled in the auth controller now.
// The pre‑save hook is kept only for backward compatibility but does nothing.
UserSchema.pre('save', async function (next) {
  // If a plain password was set via the virtual field, hash it.
  if (this._password) {
    try {
      const hash = await bcrypt.hash(this._password, SALT_ROUNDS);
      this.passwordHash = hash;
    } catch (err) {
      return next(err);
    }
  }
  next();
});

module.exports = mongoose.model('User', UserSchema);
