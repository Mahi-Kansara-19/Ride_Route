const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwt';
const JWT_EXPIRES_IN = '1d'; // token validity
const SALT_ROUNDS = 10; // bcrypt salt rounds

// Register a new passenger user (always role: 'passenger')
async function register(req, res, next) {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    // Check for existing email
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'Email already in use' });
    }
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = new User({
      name: String(name).trim(),
      email: normalizedEmail,
      phone: phone ? String(phone).trim() : '',
      passwordHash,
      role: 'passenger',
      isActive: true,
    });
    await user.save();

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    const userDto = {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
    };
    res.status(201).json({ token, user: userDto });
  } catch (err) {
    next(err);
  }
}

// Login existing user
async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    if (user.isActive === false) {
      return res.status(403).json({ error: 'Your account has been deactivated. Please contact support.' });
    }
    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const role = user.role || 'passenger';
    const token = jwt.sign({ id: user._id, role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    const userDto = {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      role,
      isActive: user.isActive !== false,
      createdAt: user.createdAt,
    };
    res.json({ token, user: userDto });
  } catch (err) {
    next(err);
  }
}

// Admin-only login endpoint
async function adminLogin(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ error: 'Invalid admin credentials' });
    }
    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid admin credentials' });
    }
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied. Admin privileges required.' });
    }
    if (user.isActive === false) {
      return res.status(403).json({ error: 'Admin account is deactivated' });
    }
    const token = jwt.sign({ id: user._id, role: 'admin' }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    const userDto = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: 'admin',
      isActive: true,
      createdAt: user.createdAt,
    };
    res.json({ token, user: userDto });
  } catch (err) {
    next(err);
  }
}

// Simple logout (frontend can just discard the token)
function logout(req, res) {
  // No server‑side session; just inform client
  res.json({ message: 'Logged out' });
}

module.exports = { register, login, adminLogin, logout };
