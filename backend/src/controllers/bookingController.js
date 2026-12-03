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
    // Validate seats array (unique positive integers)
    const uniqueSeats = [...new Set(seats.map(Number))].filter((n) => Number.isInteger(n) && n > 0);
    if (uniqueSeats.length !== seats.length) {
      return res.status(400).json({ error: 'Invalid or duplicate seat numbers provided' });
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    // Atomically lock requested seats only if bus is valid, not in the past, and all seats are available
    const updatedBus = await Bus.findOneAndUpdate(
      {
        _id: busId,
        departureTime: { $gte: startOfToday },
        availableSeats: { $all: uniqueSeats },
      },
      {
        $pull: { availableSeats: { $in: uniqueSeats } },
      },
      { new: true }
    );

    if (!updatedBus) {
      const existingBus = await Bus.findById(busId);
      if (!existingBus) return res.status(404).json({ error: 'Bus not found' });
      if (new Date(existingBus.departureTime) < startOfToday) {
        return res.status(400).json({ error: 'Cannot book buses for past dates' });
      }
      const unavailable = uniqueSeats.filter((s) => !existingBus.availableSeats.includes(s));
      return res.status(409).json({
        error: 'This seat is already booked. Please select another seat.',
        unavailable,
      });
    }

    // Calculate dynamic fare from pre-booking occupancy + 5% GST using trusted backend data
    const preBookingBus = {
      ...updatedBus.toObject(),
      availableSeats: [...updatedBus.availableSeats, ...uniqueSeats],
    };
    const pricing = calculateDynamicFare(preBookingBus);
    const baseFare = pricing.suggestedFare * uniqueSeats.length;
    const gstTax = Math.round(baseFare * 0.05);
    const totalFare = baseFare + gstTax;
    const transactionId = generateTransactionId();

    // Create booking document in pending payment state; roll back seats if save fails
    const booking = new Booking({
      user: userId,
      bus: busId,
      seats: uniqueSeats,
      passengers,
      totalFare,
      transactionId,
      status: 'PENDING',
      paymentStatus: 'pending',
      paymentAmount: totalFare,
      paymentCurrency: 'INR',
    });

    try {
      await booking.save();
    } catch (saveErr) {
      await Bus.findByIdAndUpdate(busId, {
        $addToSet: { availableSeats: { $each: uniqueSeats } },
      });
      throw saveErr;
    }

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
    // Atomically restore seats to the bus without affecting other bookings
    await Bus.findByIdAndUpdate(booking.bus, {
      $addToSet: { availableSeats: { $each: booking.seats } },
    });
    res.json({ message: 'Booking cancelled and seats released' });
  } catch (err) {
    next(err);
  }
}

module.exports = { createBooking, getAllBookings, getBookingById, cancelBooking };
