const express = require('express');
const { register, login, adminLogin, logout } = require('../controllers/authController');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/admin/login', adminLogin);
router.post('/logout', logout); // optional, just placeholder

module.exports = router;
