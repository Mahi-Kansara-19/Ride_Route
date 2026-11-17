const User = require('../models/User');
require('dotenv').config();

// GET /api/users/me – returns the logged‑in user's profile (no password hash)
async function getMe(req, res, next) {
  try {
    const userId = req.userId; // set by authMiddleware
    if (!userId) return res.status(401).json({ error: 'Unauthenticated' });
    const user = await User.findById(userId).select('-passwordHash -__v');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

module.exports = { getMe };
