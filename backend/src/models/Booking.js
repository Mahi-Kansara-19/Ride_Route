const mongoose = require('mongoose');

const BookingSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  bus: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus', required: true },
  seats: [{ type: Number, required: true }],
  passengers: [{
    name: { type: String, required: true },
    age: { type: Number, required: true },
    gender: { type: String, required: true },
  }],
  totalFare: { type: Number, required: true },
  transactionId: { type: String, required: true, unique: true },
  status: {
    type: String,
    enum: ['PENDING', 'CONFIRMED', 'CANCELLED', 'FAILED'],
    default: 'PENDING',
  },
  razorpayOrderId: { type: String, index: true },
  razorpayPaymentId: { type: String, index: true },
  paymentAmount: { type: Number },
  paymentCurrency: { type: String, default: 'INR' },
  paymentStatus: {
    type: String,
    enum: ['pending', 'successful', 'failed'],
  },
  paymentMethod: { type: String },
  paymentTimestamp: { type: Date },
  paymentFailureReason: { type: String },
  processedWebhookEvents: { type: [String], default: [] },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Booking', BookingSchema);
