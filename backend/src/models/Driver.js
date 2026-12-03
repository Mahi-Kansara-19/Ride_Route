const mongoose = require('mongoose');

const DriverSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true },
  contactNumber: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true },
  licenseNumber: { type: String, required: true, trim: true, uppercase: true, unique: true },
  assignedBus: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus', default: null },
  availabilityStatus: {
    type: String,
    enum: ['available', 'on_trip', 'off_duty'],
    default: 'available',
  },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Driver', DriverSchema);
