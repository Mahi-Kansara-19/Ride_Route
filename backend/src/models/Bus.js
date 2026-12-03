const mongoose = require('mongoose');

const BusSchema = new mongoose.Schema({
  busNumber: { type: String, required: true, trim: true },
  busName: { type: String, trim: true, default: '' },
  operator: { type: String, default: 'RideRoute Express' },
  busType: { type: String, default: 'Volvo Multi-Axle AC Sleeper (2+1)' },
  rating: { type: Number, default: 4.8 },
  source: { type: String, required: true },
  destination: { type: String, required: true },
  departureTime: { type: Date, required: true },
  arrivalTime: { type: Date, required: true },
  totalSeats: { type: Number, required: true },
  // Store the numbers of seats that are still free. Initially it will be [1,2,...,totalSeats]
  availableSeats: { type: [Number], default: [] },
  fare: { type: Number, required: true },
  amenities: {
    type: [String],
    default: ['AC', 'WiFi', 'Charging Point', 'GPS Tracking'],
  },
  imageUrl: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  assignedDriver: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver', default: null },
  route: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', default: null },
  restStop: {
    name: { type: String, default: 'Highway Food Plaza' },
    time: { type: String, default: '' },
    duration: { type: String, default: '30 mins Dinner & Rest Break' },
    hygiene: { type: String, default: '4.8 ★ Hygiene Rated' },
    partners: { type: [String], default: ['Pure Veg Dining', 'Clean Washrooms', '24/7 Chai & Snacks'] },
  },
  halts: [
    {
      location: { type: String, required: true },
      offsetMinutes: { type: Number, required: true },
      duration: { type: String, required: true },
      hygiene: { type: String, default: '4.8 ★ Hygiene Rated' },
      amenities: { type: [String], default: [] },
    },
  ],
});

module.exports = mongoose.model('Bus', BusSchema);
