const Bus = require('../models/Bus');
const Route = require('../models/Route');
const Driver = require('../models/Driver');
const User = require('../models/User');
const Booking = require('../models/Booking');
const AdminSettings = require('../models/AdminSettings');
const { ensureRoutesSeededFromBuses } = require('./adminFleetController');
const { isPaidBooking, effectivePaymentStatus } = require('./adminOperationsController');

function monthKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

function isoWeekKey(date) {
  const d = new Date(date);
  const utc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc - yearStart) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function csvCell(val) {
  const str = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

async function getOrCreateSettings() {
  let settings = await AdminSettings.findOne({ key: 'global' });
  if (!settings) {
    settings = await AdminSettings.create({ key: 'global' });
  }
  return settings;
}

// GET /api/admin/overview
async function getOverview(req, res, next) {
  try {
    await ensureRoutesSeededFromBuses();

    const [buses, routes, drivers, passengers, bookings] = await Promise.all([
      Bus.find().sort({ _id: -1 }).lean(),
      Route.find().lean(),
      Driver.find().lean(),
      User.find({ role: { $ne: 'admin' } }).select('-passwordHash -__v').sort({ createdAt: -1 }).lean(),
      Booking.find()
        .populate('user', 'name email phone')
        .populate('bus', 'busNumber busName operator source destination departureTime totalSeats availableSeats')
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const totalBuses = buses.length;
    const activeBuses = buses.filter((b) => b.isActive !== false).length;
    const totalRoutes = routes.length;
    const totalDrivers = drivers.length;
    const totalPassengers = passengers.length;
    const totalBookings = bookings.length;
    const confirmedBookings = bookings.filter((b) => b.status === 'CONFIRMED').length;
    const pendingBookings = bookings.filter((b) => b.status === 'PENDING').length;
    const failedBookings = bookings.filter((b) => b.status === 'FAILED').length;
    const cancelledBookings = bookings.filter((b) => b.status === 'CANCELLED').length;

    const totalRevenue = bookings
      .filter((b) => b.status !== 'CANCELLED' && isPaidBooking(b))
      .reduce((acc, b) => acc + Number(b.totalFare || 0), 0);

    // Monthly booking & revenue series (last 6 months including current month)
    const now = new Date();
    const monthKeys = [];
    for (let i = 5; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      monthKeys.push(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
    }
    const monthlyMap = new Map(
      monthKeys.map((k) => [k, { month: monthLabel(k), key: k, bookings: 0, revenue: 0 }])
    );

    for (const b of bookings) {
      const k = monthKey(b.createdAt);
      if (!monthlyMap.has(k)) continue;
      const bucket = monthlyMap.get(k);
      bucket.bookings += 1;
      if (b.status !== 'CANCELLED' && isPaidBooking(b)) {
        bucket.revenue += Number(b.totalFare || 0);
      }
    }
    const monthlyStats = Array.from(monthlyMap.values());

    // Booking status distribution
    const statusDistribution = [
      { label: 'Confirmed', value: confirmedBookings, color: '#16A36A' },
      { label: 'Pending', value: pendingBookings, color: '#F59E0B' },
      { label: 'Failed', value: failedBookings, color: '#EF4444' },
      { label: 'Cancelled', value: cancelledBookings, color: '#64748B' },
    ];

    // Popular routes
    const routeStatsMap = new Map();
    for (const b of bookings) {
      if (!b.bus?.source || !b.bus?.destination) continue;
      const routeLabel = `${b.bus.source} → ${b.bus.destination}`;
      const curr = routeStatsMap.get(routeLabel) || { route: routeLabel, bookings: 0, revenue: 0 };
      curr.bookings += 1;
      if (b.status !== 'CANCELLED' && isPaidBooking(b)) {
        curr.revenue += Number(b.totalFare || 0);
      }
      routeStatsMap.set(routeLabel, curr);
    }
    const popularRoutes = Array.from(routeStatsMap.values())
      .sort((a, b) => b.bookings - a.bookings)
      .slice(0, 6);

    // Bus occupancy statistics
    const busOccupancy = buses
      .map((b) => {
        const totalSeats = b.totalSeats || 0;
        const available = Array.isArray(b.availableSeats) ? b.availableSeats.length : 0;
        const booked = Math.max(0, totalSeats - available);
        const occupancyPercent = totalSeats > 0 ? Math.round((booked / totalSeats) * 100) : 0;
        return {
          busId: b._id,
          busNumber: b.busNumber,
          route: `${b.source} → ${b.destination}`,
          totalSeats,
          bookedSeats: booked,
          occupancyPercent,
        };
      })
      .sort((a, b) => b.occupancyPercent - a.occupancyPercent)
      .slice(0, 6);

    // Recent activity
    const recentBookings = bookings.slice(0, 6).map((b) => ({
      _id: b._id,
      status: b.status,
      paymentStatus: effectivePaymentStatus(b),
      totalFare: b.totalFare,
      seats: b.seats,
      createdAt: b.createdAt,
      passengerName: b.user?.name || b.passengers?.[0]?.name || 'Passenger',
      route: b.bus ? `${b.bus.source} → ${b.bus.destination}` : 'N/A',
    }));

    const recentPayments = bookings
      .filter((b) => b.razorpayOrderId || b.razorpayPaymentId || b.paymentStatus)
      .sort((a, b) => new Date(b.paymentTimestamp || b.createdAt) - new Date(a.paymentTimestamp || a.createdAt))
      .slice(0, 6)
      .map((b) => ({
        bookingId: b._id,
        razorpayPaymentId: b.razorpayPaymentId || null,
        razorpayOrderId: b.razorpayOrderId || null,
        amount: b.paymentAmount ?? b.totalFare,
        paymentStatus: effectivePaymentStatus(b),
        paymentMethod: b.paymentMethod || null,
        passengerName: b.user?.name || 'Passenger',
        date: b.paymentTimestamp || b.createdAt,
      }));

    const recentPassengers = passengers.slice(0, 6).map((p) => ({
      _id: p._id,
      name: p.name,
      email: p.email,
      isActive: p.isActive !== false,
      createdAt: p.createdAt,
    }));

    const recentBuses = buses.slice(0, 6).map((b) => ({
      _id: b._id,
      busNumber: b.busNumber,
      busName: b.busName || b.operator || b.busNumber,
      route: `${b.source} → ${b.destination}`,
      fare: b.fare,
      isActive: b.isActive !== false,
    }));

    res.json({
      stats: {
        totalBuses,
        activeBuses,
        totalRoutes,
        totalDrivers,
        totalPassengers,
        totalBookings,
        confirmedBookings,
        pendingBookings,
        failedBookings,
        cancelledBookings,
        totalRevenue,
      },
      charts: {
        monthlyStats,
        statusDistribution,
        popularRoutes,
        busOccupancy,
      },
      recentActivity: {
        recentBookings,
        recentPayments,
        recentPassengers,
        recentBuses,
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/reports
async function getReports(req, res, next) {
  try {
    const { startDate = '', endDate = '' } = req.query;

    const dateFilter = {};
    if (startDate) {
      const s = new Date(startDate);
      if (!Number.isNaN(s.getTime())) dateFilter.$gte = s;
    }
    if (endDate) {
      const e = new Date(endDate);
      if (!Number.isNaN(e.getTime())) {
        e.setHours(23, 59, 59, 999);
        dateFilter.$lte = e;
      }
    }

    const bookingQuery = Object.keys(dateFilter).length ? { createdAt: dateFilter } : {};
    const userQuery = {
      role: { $ne: 'admin' },
      ...(Object.keys(dateFilter).length ? { createdAt: dateFilter } : {}),
    };

    const [bookings, passengers, buses] = await Promise.all([
      Booking.find(bookingQuery)
        .populate('bus', 'busNumber source destination totalSeats availableSeats')
        .populate('user', 'name email')
        .sort({ createdAt: 1 })
        .lean(),
      User.find(userQuery).select('createdAt').sort({ createdAt: 1 }).lean(),
      Bus.find().lean(),
    ]);

    const dailyMap = new Map();
    const weeklyMap = new Map();
    const monthlyMap = new Map();
    const annualMap = new Map();
    const routeMap = new Map();

    let successfulPayments = 0;
    let failedPayments = 0;
    let pendingPayments = 0;
    let totalRevenue = 0;

    for (const b of bookings) {
      const d = new Date(b.createdAt);
      const dayKey = d.toISOString().slice(0, 10);
      const wKey = isoWeekKey(d);
      const mKey = monthKey(d);
      const yKey = String(d.getFullYear());
      const paid = b.status !== 'CANCELLED' && isPaidBooking(b);
      const fare = paid ? Number(b.totalFare || 0) : 0;

      if (paid) totalRevenue += fare;
      const pStatus = effectivePaymentStatus(b);
      if (pStatus === 'successful') successfulPayments += 1;
      else if (pStatus === 'failed') failedPayments += 1;
      else pendingPayments += 1;

      const addBucket = (map, key, label) => {
        const cur = map.get(key) || { key, label, bookings: 0, revenue: 0 };
        cur.bookings += 1;
        cur.revenue += fare;
        map.set(key, cur);
      };

      addBucket(dailyMap, dayKey, dayKey);
      addBucket(weeklyMap, wKey, wKey);
      addBucket(monthlyMap, mKey, monthLabel(mKey));
      addBucket(annualMap, yKey, yKey);

      if (b.bus?.source && b.bus?.destination) {
        const rName = `${b.bus.source} → ${b.bus.destination}`;
        const cur = routeMap.get(rName) || { route: rName, bookings: 0, seatsBooked: 0, revenue: 0 };
        cur.bookings += 1;
        cur.seatsBooked += Array.isArray(b.seats) ? b.seats.length : 0;
        cur.revenue += fare;
        routeMap.set(rName, cur);
      }
    }

    const passengerGrowthMap = new Map();
    for (const p of passengers) {
      const mKey = monthKey(p.createdAt);
      const cur = passengerGrowthMap.get(mKey) || { key: mKey, month: monthLabel(mKey), count: 0 };
      cur.count += 1;
      passengerGrowthMap.set(mKey, cur);
    }

    const busUtilization = buses.map((b) => {
      const total = b.totalSeats || 0;
      const available = Array.isArray(b.availableSeats) ? b.availableSeats.length : 0;
      const occupied = Math.max(0, total - available);
      return {
        busNumber: b.busNumber,
        route: `${b.source} → ${b.destination}`,
        totalSeats: total,
        occupiedSeats: occupied,
        utilizationPercent: total ? Math.round((occupied / total) * 100) : 0,
      };
    });

    res.json({
      summary: {
        totalBookings: bookings.length,
        totalRevenue,
        newPassengers: passengers.length,
        successfulPayments,
        failedPayments,
        pendingPayments,
      },
      dailyBookings: Array.from(dailyMap.values()).slice(-30),
      weeklyBookings: Array.from(weeklyMap.values()).slice(-12),
      monthlyBookings: Array.from(monthlyMap.values()),
      annualRevenue: Array.from(annualMap.values()),
      popularRoutes: Array.from(routeMap.values()).sort((a, b) => b.bookings - a.bookings),
      busUtilization: busUtilization.sort((a, b) => b.utilizationPercent - a.utilizationPercent),
      passengerGrowth: Array.from(passengerGrowthMap.values()),
      paymentBreakdown: {
        successful: successfulPayments,
        failed: failedPayments,
        pending: pendingPayments,
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/reports/export?type=bookings|payments|routes&startDate=...&endDate=...
async function exportReportCsv(req, res, next) {
  try {
    const { type = 'bookings', startDate = '', endDate = '' } = req.query;

    const dateFilter = {};
    if (startDate) {
      const s = new Date(startDate);
      if (!Number.isNaN(s.getTime())) dateFilter.$gte = s;
    }
    if (endDate) {
      const e = new Date(endDate);
      if (!Number.isNaN(e.getTime())) {
        e.setHours(23, 59, 59, 999);
        dateFilter.$lte = e;
      }
    }

    const query = Object.keys(dateFilter).length ? { createdAt: dateFilter } : {};
    const bookings = await Booking.find(query)
      .populate('user', 'name email')
      .populate('bus', 'busNumber source destination departureTime')
      .sort({ createdAt: -1 })
      .lean();

    let rows = [];
    if (type === 'payments') {
      rows.push(['Booking ID', 'Razorpay Order ID', 'Razorpay Payment ID', 'Passenger', 'Amount (INR)', 'Currency', 'Payment Status', 'Method', 'Date']);
      for (const b of bookings) {
        rows.push([
          b._id,
          b.razorpayOrderId || '',
          b.razorpayPaymentId || '',
          b.user?.name || '',
          b.paymentAmount ?? b.totalFare,
          b.paymentCurrency || 'INR',
          effectivePaymentStatus(b),
          b.paymentMethod || '',
          new Date(b.paymentTimestamp || b.createdAt).toISOString(),
        ]);
      }
    } else if (type === 'routes') {
      const routeMap = new Map();
      for (const b of bookings) {
        if (!b.bus?.source || !b.bus?.destination) continue;
        const route = `${b.bus.source} -> ${b.bus.destination}`;
        const cur = routeMap.get(route) || { route, bookings: 0, seats: 0, revenue: 0 };
        cur.bookings += 1;
        cur.seats += Array.isArray(b.seats) ? b.seats.length : 0;
        if (b.status !== 'CANCELLED' && isPaidBooking(b)) cur.revenue += Number(b.totalFare || 0);
        routeMap.set(route, cur);
      }
      rows.push(['Route', 'Total Bookings', 'Seats Booked', 'Revenue (INR)']);
      for (const r of routeMap.values()) {
        rows.push([r.route, r.bookings, r.seats, r.revenue]);
      }
    } else {
      rows.push(['Booking ID', 'Passenger Name', 'Email', 'Bus Number', 'Route', 'Seats', 'Total Fare (INR)', 'Booking Status', 'Payment Status', 'Created At']);
      for (const b of bookings) {
        rows.push([
          b._id,
          b.user?.name || '',
          b.user?.email || '',
          b.bus?.busNumber || '',
          b.bus ? `${b.bus.source} -> ${b.bus.destination}` : '',
          (b.seats || []).join(' '),
          b.totalFare,
          b.status,
          effectivePaymentStatus(b),
          new Date(b.createdAt).toISOString(),
        ]);
      }
    }

    const csv = rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="rideroute_${type}_report.csv"`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/notifications
async function getNotifications(req, res, next) {
  try {
    const settings = await getOrCreateSettings();
    const readSet = new Set(settings.readNotificationKeys || []);

    const [bookings, passengers, buses] = await Promise.all([
      Booking.find()
        .populate('user', 'name email')
        .populate('bus', 'busNumber source destination')
        .sort({ createdAt: -1 })
        .limit(25)
        .lean(),
      User.find({ role: { $ne: 'admin' } })
        .select('name email createdAt')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      Bus.find().lean(),
    ]);

    const items = [];

    for (const b of bookings) {
      const route = b.bus ? `${b.bus.source} → ${b.bus.destination}` : 'Bus Trip';
      const passengerName = b.user?.name || b.passengers?.[0]?.name || 'Passenger';
      const pStatus = effectivePaymentStatus(b);

      if (b.status === 'CANCELLED') {
        const key = `cancel:${b._id}`;
        items.push({
          key,
          type: 'cancellation',
          severity: 'warning',
          title: 'Booking Cancelled',
          message: `${passengerName} cancelled booking on ${route} (Seats: ${(b.seats || []).join(', ')}).`,
          timestamp: b.createdAt,
          read: readSet.has(key),
        });
      } else {
        const bKey = `booking:${b._id}`;
        items.push({
          key: bKey,
          type: 'booking',
          severity: 'info',
          title: 'New Booking Created',
          message: `${passengerName} booked ${route} for ₹${b.totalFare}.`,
          timestamp: b.createdAt,
          read: readSet.has(bKey),
        });
      }

      if (pStatus === 'successful' && b.razorpayPaymentId) {
        const pKey = `pay_ok:${b._id}:${b.razorpayPaymentId}`;
        items.push({
          key: pKey,
          type: 'payment_success',
          severity: 'success',
          title: 'Payment Successful',
          message: `₹${b.paymentAmount ?? b.totalFare} captured (${b.razorpayPaymentId}) from ${passengerName}.`,
          timestamp: b.paymentTimestamp || b.createdAt,
          read: readSet.has(pKey),
        });
      } else if (pStatus === 'failed') {
        const fKey = `pay_fail:${b._id}`;
        items.push({
          key: fKey,
          type: 'payment_failed',
          severity: 'danger',
          title: 'Payment Failed',
          message: `Payment failed for ${passengerName} (₹${b.totalFare})${b.paymentFailureReason ? `: ${b.paymentFailureReason}` : '.'}`,
          timestamp: b.paymentTimestamp || b.createdAt,
          read: readSet.has(fKey),
        });
      }
    }

    for (const p of passengers) {
      const uKey = `passenger:${p._id}`;
      items.push({
        key: uKey,
        type: 'passenger',
        severity: 'info',
        title: 'New Passenger Registered',
        message: `${p.name} (${p.email}) joined RideRoute.`,
        timestamp: p.createdAt,
        read: readSet.has(uKey),
      });
    }

    const threshold = settings.highOccupancyAlertThreshold || 85;
    for (const bus of buses) {
      if (bus.isActive === false) continue;
      const totalSeats = bus.totalSeats || 0;
      const freeSeats = Array.isArray(bus.availableSeats) ? bus.availableSeats.length : 0;
      const occupancy = totalSeats > 0 ? Math.round(((totalSeats - freeSeats) / totalSeats) * 100) : 0;
      if (occupancy >= threshold) {
        const aKey = `alert_occ:${bus._id}:${occupancy}`;
        items.push({
          key: aKey,
          type: 'system_alert',
          severity: 'warning',
          title: 'High Bus Occupancy Alert',
          message: `${bus.busNumber} (${bus.source} → ${bus.destination}) is ${occupancy}% occupied (${freeSeats} seats left).`,
          timestamp: bus.departureTime || new Date(),
          read: readSet.has(aKey),
        });
      }
      if (!bus.assignedDriver) {
        const dKey = `alert_nodriver:${bus._id}`;
        items.push({
          key: dKey,
          type: 'system_alert',
          severity: 'warning',
          title: 'Unassigned Driver Alert',
          message: `Bus ${bus.busNumber} (${bus.source} → ${bus.destination}) does not have an assigned driver.`,
          timestamp: new Date(),
          read: readSet.has(dKey),
        });
      }
    }

    items.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    const unreadCount = items.filter((i) => !i.read).length;

    res.json({
      items: items.slice(0, 60),
      unreadCount,
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/notifications/read
async function markNotificationsRead(req, res, next) {
  try {
    const { keys = [] } = req.body;
    const settings = await getOrCreateSettings();
    const existing = new Set(settings.readNotificationKeys || []);
    for (const k of Array.isArray(keys) ? keys : [keys]) {
      if (k) existing.add(String(k));
    }
    settings.readNotificationKeys = Array.from(existing).slice(-500);
    settings.updatedAt = new Date();
    await settings.save();
    res.json({ readCount: settings.readNotificationKeys.length });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/settings
async function getSettings(req, res, next) {
  try {
    const settings = await getOrCreateSettings();
    res.json({
      settings: {
        companyName: settings.companyName,
        supportEmail: settings.supportEmail,
        supportPhone: settings.supportPhone,
        gstPercent: settings.gstPercent,
        highOccupancyAlertThreshold: settings.highOccupancyAlertThreshold,
        enableBookingNotifications: settings.enableBookingNotifications,
        enablePaymentAlerts: settings.enablePaymentAlerts,
        updatedAt: settings.updatedAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

// PUT /api/admin/settings
async function updateSettings(req, res, next) {
  try {
    const settings = await getOrCreateSettings();
    const {
      companyName,
      supportEmail,
      supportPhone,
      gstPercent,
      highOccupancyAlertThreshold,
      enableBookingNotifications,
      enablePaymentAlerts,
    } = req.body;

    if (companyName !== undefined) settings.companyName = String(companyName).trim();
    if (supportEmail !== undefined) settings.supportEmail = String(supportEmail).trim();
    if (supportPhone !== undefined) settings.supportPhone = String(supportPhone).trim();
    if (gstPercent !== undefined) {
      const gst = Number(gstPercent);
      if (!Number.isFinite(gst) || gst < 0 || gst > 28) {
        return res.status(400).json({ error: 'gstPercent must be between 0 and 28' });
      }
      settings.gstPercent = gst;
    }
    if (highOccupancyAlertThreshold !== undefined) {
      const thr = Number(highOccupancyAlertThreshold);
      if (!Number.isFinite(thr) || thr < 10 || thr > 100) {
        return res.status(400).json({ error: 'highOccupancyAlertThreshold must be between 10 and 100' });
      }
      settings.highOccupancyAlertThreshold = thr;
    }
    if (typeof enableBookingNotifications === 'boolean') {
      settings.enableBookingNotifications = enableBookingNotifications;
    }
    if (typeof enablePaymentAlerts === 'boolean') {
      settings.enablePaymentAlerts = enablePaymentAlerts;
    }

    settings.updatedAt = new Date();
    await settings.save();

    res.json({ settings });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getOverview,
  getReports,
  exportReportCsv,
  getNotifications,
  markNotificationsRead,
  getSettings,
  updateSettings,
};
