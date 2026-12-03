const mongoose = require('mongoose');

const RouteSchema = new mongoose.Schema({
  source: { type: String, required: true, trim: true },
  destination: { type: String, required: true, trim: true },
  departureTime: { type: Date, required: true },
  arrivalTime: { type: Date, required: true },
  travelDuration: { type: String, trim: true, default: '' },
  distanceKm: { type: Number, min: 0, default: 0 },
  bus: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus', default: null },
  ticketPrice: { type: Number, required: true, min: 0 },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Route', RouteSchema);
