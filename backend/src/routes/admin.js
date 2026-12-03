const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

const {
  listBuses,
  getBusDetails,
  createBus,
  updateBus,
  toggleBusStatus,
  deleteBus,
  listRoutes,
  createRoute,
  updateRoute,
  toggleRouteStatus,
  deleteRoute,
  listDrivers,
  createDriver,
  updateDriver,
  toggleDriverStatus,
  deleteDriver,
} = require('../controllers/adminFleetController');

const {
  listBookings,
  getBookingDetails,
  cancelBookingAsAdmin,
  listPassengers,
  getPassengerDetails,
  togglePassengerStatus,
  listPayments,
  getPaymentDetails,
} = require('../controllers/adminOperationsController');

const {
  getOverview,
  getReports,
  exportReportCsv,
  getNotifications,
  markNotificationsRead,
  getSettings,
  updateSettings,
} = require('../controllers/adminOverviewController');

const router = express.Router();

// Protect every admin route with JWT verification + live DB admin role verification
router.use(authMiddleware, adminMiddleware);

// Overview & Analytics
router.get('/overview', getOverview);
router.get('/reports', getReports);
router.get('/reports/export', exportReportCsv);

// Notifications & Settings
router.get('/notifications', getNotifications);
router.patch('/notifications/read', markNotificationsRead);
router.get('/settings', getSettings);
router.put('/settings', updateSettings);

// Buses
router.get('/buses', listBuses);
router.get('/buses/:id', getBusDetails);
router.post('/buses', createBus);
router.put('/buses/:id', updateBus);
router.patch('/buses/:id/status', toggleBusStatus);
router.delete('/buses/:id', deleteBus);

// Routes
router.get('/routes', listRoutes);
router.post('/routes', createRoute);
router.put('/routes/:id', updateRoute);
router.patch('/routes/:id/status', toggleRouteStatus);
router.delete('/routes/:id', deleteRoute);

// Drivers
router.get('/drivers', listDrivers);
router.post('/drivers', createDriver);
router.put('/drivers/:id', updateDriver);
router.patch('/drivers/:id/status', toggleDriverStatus);
router.delete('/drivers/:id', deleteDriver);

// Bookings (cancel only per existing rules; no manual mark-paid endpoint)
router.get('/bookings', listBookings);
router.get('/bookings/:id', getBookingDetails);
router.patch('/bookings/:id/cancel', cancelBookingAsAdmin);

// Passengers
router.get('/passengers', listPassengers);
router.get('/passengers/:id', getPassengerDetails);
router.patch('/passengers/:id/status', togglePassengerStatus);

// Payments (read-only verified payment records)
router.get('/payments', listPayments);
router.get('/payments/:bookingId', getPaymentDetails);

module.exports = router;
