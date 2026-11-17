const express = require('express');
const { getAllBookings, createBooking, getBookingById, cancelBooking } = require('../controllers/bookingController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// All booking routes require authentication
router.use(authMiddleware);

router.post('/', createBooking);
router.get('/', getAllBookings);
router.get('/:id', getBookingById);
router.delete('/:id', cancelBooking);

module.exports = router;
