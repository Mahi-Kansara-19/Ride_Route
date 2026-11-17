const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwt';
const JWT_EXPIRES_IN = '1d'; // token validity
const SALT_ROUNDS = 10; // bcrypt salt rounds

// Register a new user
async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }
    // Check for existing email
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ error: 'Email already in use' });
    }
    // Create user – set virtual password so pre‑save hash runs
    // Hash password here (pre‑save hook runs after validation, so we hash before creating the document)
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = new User({ name, email, passwordHash });
    await user.save();

    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    const userDto = { id: user._id, name: user.name, email: user.email, createdAt: user.createdAt };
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
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    const userDto = { id: user._id, name: user.name, email: user.email, createdAt: user.createdAt };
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

module.exports = { register, login, logout };
