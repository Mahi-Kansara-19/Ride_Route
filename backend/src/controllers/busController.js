const Bus = require('../models/Bus');
const mongoose = require('mongoose');
const { calculateDynamicFare } = require('../utils/farePricing');

// Helper to zero out time part of a Date for comparison
function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

// GET /api/buses/:id  → returns the full bus document (including availableSeats)
async function getBusById(req, res, next) {
  try {
    const { id } = req.params;

    // Validate that the id looks like a Mongo ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid bus id' });
    }

    const bus = await Bus.findById(id).select('-__v');
    if (!bus) {
      return res.status(404).json({ error: 'Bus not found' });
    }

    const pricing = calculateDynamicFare(bus);
    res.json({
      ...bus.toObject(),
      baseFare: pricing.baseFare,
      fare: pricing.suggestedFare,
      pricing,
    });
  } catch (err) {
    next(err);
  }
}
// GET /api/buses/search?source=...&destination=...&date=YYYY-MM-DD
async function searchBuses(req, res, next) {
  try {
    const { source, destination, date } = req.query;
    if (!source || !destination || !date) {
      return res.status(400).json({ error: 'source, destination and date query params required' });
    }
    const dayStart = startOfDay(date);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);

    // case‑insensitive regex for source/destination
    const sourceRegex = new RegExp(`^${source}$`, 'i');
    const destRegex = new RegExp(`^${destination}$`, 'i');

    const buses = await Bus.find({
      source: { $regex: sourceRegex },
      destination: { $regex: destRegex },
      departureTime: { $gte: dayStart, $lt: dayEnd },
      isActive: { $ne: false },
    }).select('-__v');

    const result = buses.map((b) => {
      const pricing = calculateDynamicFare(b);
      return {
        busId: b._id,
        busNumber: b.busNumber,
        operator: b.operator,
        busType: b.busType,
        rating: b.rating,
        source: b.source,
        destination: b.destination,
        departureTime: b.departureTime,
        arrivalTime: b.arrivalTime,
        totalSeats: b.totalSeats,
        baseFare: pricing.baseFare,
        fare: pricing.suggestedFare,
        pricing,
        seatsAvailable: b.availableSeats.length,
        restStop: b.restStop,
        halts: b.halts || [],
      };
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
}

// Simple helper for debugging – list all buses without filters
async function getAllBuses(req, res, next) {
  try {
    const buses = await Bus.find().select('-__v');
    res.json(buses);
  } catch (err) {
    next(err);
  }
}

module.exports = { searchBuses, getAllBuses, getBusById };
