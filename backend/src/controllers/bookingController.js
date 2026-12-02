const Booking = require('../models/Booking');
const Bus = require('../models/Bus');
const User = require('../models/User');
const { calculateDynamicFare } = require('../utils/farePricing');

// Helper to generate a UUID‑like transaction id
function generateTransactionId() {
  // Node 14+ has crypto.randomUUID; fallback to random bytes
  return (typeof require('crypto').randomUUID === 'function')
    ? require('crypto').randomUUID()
    : require('crypto').randomBytes(16).toString('hex');
}

/**
 * POST /api/bookings
 * Body: { busId, seats: [num], passengers: [{name, age, gender}] }
 */
async function createBooking(req, res, next) {
  try {
    const userId = req.userId; // set by auth middleware
    const { busId, seats, passengers } = req.body;
    if (!busId || !Array.isArray(seats) || seats.length === 0 || !Array.isArray(passengers) || passengers.length === 0) {
      return res.status(400).json({ error: 'busId, seats and passengers are required' });
    }
    // Verify bus exists
    const bus = await Bus.findById(busId);
    if (!bus) return res.status(404).json({ error: 'Bus not found' });

    // Ensure requested seats are actually available
    const unavailable = seats.filter(s => !bus.availableSeats.includes(s));
    if (unavailable.length) {
      return res.status(409).json({ error: 'Some selected seats are already booked', unavailable });
    }

    // Dynamic fare calculation based on occupancy & demand
    const pricing = calculateDynamicFare(bus);
    const totalFare = pricing.suggestedFare * seats.length;
    const transactionId = generateTransactionId();

    // Create booking document
    const booking = new Booking({
      user: userId,
      bus: busId,
      seats,
      passengers,
      totalFare,
      transactionId,
    });
    await booking.save();

    // Update bus's availableSeats by removing booked seats
    bus.availableSeats = bus.availableSeats.filter(s => !seats.includes(s));
    await bus.save();

    res.status(201).json({ booking, transactionId });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/bookings – list bookings of the logged‑in user
 */
async function getAllBookings(req, res, next) {
  try {
    const userId = req.userId;
    const bookings = await Booking.find({ user: userId })
      .populate('bus', '-availableSeats -__v')
      .select('-__v');
    res.json(bookings);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/bookings/:id – single booking (owner only)
 */
async function getBookingById(req, res, next) {
  try {
    const userId = req.userId;
    const booking = await Booking.findOne({ _id: req.params.id, user: userId })
      .populate('bus', '-availableSeats -__v')
      .select('-__v');
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    res.json(booking);
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/bookings/:id – cancel (if still allowed)
 */
async function cancelBooking(req, res, next) {
  try {
    const userId = req.userId;
    const booking = await Booking.findOne({ _id: req.params.id, user: userId });
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (booking.status === 'CANCELLED') {
      return res.status(400).json({ error: 'Booking already cancelled' });
    }
    // Mark cancelled
    booking.status = 'CANCELLED';
    await booking.save();
    // Restore seats to the bus
    const bus = await Bus.findById(booking.bus);
    if (bus) {
      bus.availableSeats = bus.availableSeats.concat(booking.seats);
      // Keep seats array sorted for consistency (optional)
      bus.availableSeats.sort((a, b) => a - b);
      await bus.save();
    }
    res.json({ message: 'Booking cancelled and seats released' });
  } catch (err) {
    next(err);
  }
}

module.exports = { createBooking, getAllBookings, getBookingById, cancelBooking };
