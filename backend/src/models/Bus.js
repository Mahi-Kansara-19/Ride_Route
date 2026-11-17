const mongoose = require('mongoose');

const BusSchema = new mongoose.Schema({
  busNumber: { type: String, required: true },
  source: { type: String, required: true },
  destination: { type: String, required: true },
  departureTime: { type: Date, required: true },
  arrivalTime: { type: Date, required: true },
  totalSeats: { type: Number, required: true },
  // Store the numbers of seats that are still free. Initially it will be [1,2,...,totalSeats]
  availableSeats: { type: [Number], default: [] },
  fare: { type: Number, required: true },
});

module.exports = mongoose.model('Bus', BusSchema);
