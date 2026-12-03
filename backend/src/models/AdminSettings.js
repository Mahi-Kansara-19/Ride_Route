const mongoose = require('mongoose');

const AdminSettingsSchema = new mongoose.Schema({
  key: { type: String, unique: true, default: 'global' },
  companyName: { type: String, default: 'RideRoute Technologies Pvt Ltd' },
  supportEmail: { type: String, default: 'support@rideroute.in' },
  supportPhone: { type: String, default: '+91 98765 43210' },
  gstPercent: { type: Number, default: 5, min: 0, max: 28 },
  highOccupancyAlertThreshold: { type: Number, default: 85, min: 10, max: 100 },
  enableBookingNotifications: { type: Boolean, default: true },
  enablePaymentAlerts: { type: Boolean, default: true },
  readNotificationKeys: { type: [String], default: [] },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('AdminSettings', AdminSettingsSchema);
