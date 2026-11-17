// Buses routes
const express = require('express');
const { searchBuses, getAllBuses, getBusById } = require('../controllers/busController');
// If you want to protect routes later, uncomment and use the middleware:
// const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Public endpoints
router.get('/search', searchBuses);
router.get('/:id', getBusById);
router.get('/', getAllBuses);

module.exports = router;

