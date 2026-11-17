const express = require('express');
const { getMe } = require('../controllers/userController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// All routes here require authentication
router.use(authMiddleware);

router.get('/me', getMe);

module.exports = router;
