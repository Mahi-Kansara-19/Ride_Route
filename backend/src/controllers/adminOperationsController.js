const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Bus = require('../models/Bus');
const User = require('../models/User');

function isPaidBooking(booking) {
  return (
    booking.paymentStatus === 'successful' ||
    (booking.status === 'CONFIRMED' && !booking.paymentStatus)
  );
}

function effectivePaymentStatus(booking) {
  if (booking.paymentStatus) return booking.paymentStatus;
  if (booking.status === 'CONFIRMED') return 'successful';
  if (booking.status === 'FAILED') return 'failed';
  return 'pending';
}

// ---------------- BOOKINGS ----------------

// GET /api/admin/bookings
async function listBookings(req, res, next) {
  try {
    const {
      search = '',
      date = '',
      route = '',
      status = '',
      paymentStatus = '',
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 20,
    } = req.query;

    const allBookings = await Booking.find()
      .populate('user', 'name email phone isActive')
      .populate('bus', 'busNumber busName operator source destination departureTime arrivalTime fare')
      .sort({ [sortBy === 'totalFare' ? 'totalFare' : 'createdAt']: sortOrder === 'asc' ? 1 : -1 })
      .lean();

    let filtered = allBookings;

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter((b) => {
        const idStr = String(b._id).toLowerCase();
        const txnStr = String(b.transactionId || '').toLowerCase();
        const payIdStr = String(b.razorpayPaymentId || '').toLowerCase();
        const orderIdStr = String(b.razorpayOrderId || '').toLowerCase();
        const userName = String(b.user?.name || '').toLowerCase();
        const userEmail = String(b.user?.email || '').toLowerCase();
        const passengerNames = (b.passengers || []).map((p) => String(p.name || '').toLowerCase()).join(' ');
        return (
          idStr.includes(q) ||
          txnStr.includes(q) ||
          payIdStr.includes(q) ||
          orderIdStr.includes(q) ||
          userName.includes(q) ||
          userEmail.includes(q) ||
          passengerNames.includes(q)
        );
      });
    }

    if (date.trim()) {
      filtered = filtered.filter((b) => {
        const d = new Date(b.createdAt);
        const yyyyMmDd = d.toISOString().slice(0, 10);
        return yyyyMmDd === date.trim();
      });
    }

    if (route.trim()) {
      const rLower = route.trim().toLowerCase();
      filtered = filtered.filter((b) => {
        const label = `${b.bus?.source || ''} -> ${b.bus?.destination || ''}`.toLowerCase();
        const altLabel = `${b.bus?.source || ''}-${b.bus?.destination || ''}`.toLowerCase();
        return label.includes(rLower) || altLabel.includes(rLower);
      });
    }

    if (status.trim()) {
      const sUpper = status.trim().toUpperCase();
      filtered = filtered.filter((b) => String(b.status || '').toUpperCase() === sUpper);
    }

    if (paymentStatus.trim()) {
      const pLower = paymentStatus.trim().toLowerCase();
      filtered = filtered.filter((b) => effectivePaymentStatus(b) === pLower);
    }

    const total = filtered.length;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
    const items = filtered
      .slice((pageNum - 1) * pageLimit, pageNum * pageLimit)
      .map((b) => ({
        ...b,
        effectivePaymentStatus: effectivePaymentStatus(b),
      }));

    res.json({
      items,
      total,
      page: pageNum,
      pages: Math.max(1, Math.ceil(total / pageLimit)),
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/bookings/:id
async function getBookingDetails(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid booking ID' });
    }
    const booking = await Booking.findById(id)
      .populate('user', 'name email phone isActive createdAt')
      .populate('bus', '-availableSeats -__v')
      .lean();
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    res.json({
      booking: {
        ...booking,
        effectivePaymentStatus: effectivePaymentStatus(booking),
      },
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/bookings/:id/cancel
async function cancelBookingAsAdmin(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid booking ID' });
    }
    const booking = await Booking.findById(id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    if (booking.status === 'CANCELLED') {
      return res.status(400).json({ error: 'Booking is already cancelled' });
    }

    booking.status = 'CANCELLED';
    await booking.save();

    await Bus.findByIdAndUpdate(booking.bus, {
      $addToSet: { availableSeats: { $each: booking.seats } },
    });

    res.json({ message: 'Booking cancelled and seats restored', booking });
  } catch (err) {
    next(err);
  }
}

// ---------------- PASSENGERS ----------------

// GET /api/admin/passengers
async function listPassengers(req, res, next) {
  try {
    const { search = '', status = '', page = 1, limit = 20 } = req.query;
    const filter = { role: { $ne: 'admin' } };

    if (search.trim()) {
      const rx = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
    }
    if (status === 'active') filter.isActive = { $ne: false };
    if (status === 'inactive') filter.isActive = false;

    const total = await User.countDocuments(filter);
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));

    const users = await User.find(filter)
      .select('-passwordHash -__v')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * pageLimit)
      .limit(pageLimit)
      .lean();

    const userIds = users.map((u) => u._id);
    const userBookings = await Booking.find({ user: { $in: userIds } })
      .select('user totalFare status paymentStatus')
      .lean();

    const statsByUser = new Map();
    for (const b of userBookings) {
      const uid = String(b.user);
      const curr = statsByUser.get(uid) || { totalBookings: 0, confirmedBookings: 0, totalSpent: 0 };
      curr.totalBookings += 1;
      if (b.status === 'CONFIRMED') curr.confirmedBookings += 1;
      if (b.status !== 'CANCELLED' && isPaidBooking(b)) {
        curr.totalSpent += Number(b.totalFare || 0);
      }
      statsByUser.set(uid, curr);
    }

    const items = users.map((u) => {
      const stats = statsByUser.get(String(u._id)) || {
        totalBookings: 0,
        confirmedBookings: 0,
        totalSpent: 0,
      };
      return {
        ...u,
        isActive: u.isActive !== false,
        ...stats,
      };
    });

    res.json({
      items,
      total,
      page: pageNum,
      pages: Math.max(1, Math.ceil(total / pageLimit)),
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/passengers/:id
async function getPassengerDetails(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid passenger ID' });
    }
    const passenger = await User.findOne({ _id: id, role: { $ne: 'admin' } })
      .select('-passwordHash -__v')
      .lean();
    if (!passenger) return res.status(404).json({ error: 'Passenger not found' });

    const bookings = await Booking.find({ user: id })
      .populate('bus', 'busNumber busName operator source destination departureTime arrivalTime')
      .sort({ createdAt: -1 })
      .lean();

    const totalSpent = bookings
      .filter((b) => b.status !== 'CANCELLED' && isPaidBooking(b))
      .reduce((acc, b) => acc + Number(b.totalFare || 0), 0);

    res.json({
      passenger: {
        ...passenger,
        isActive: passenger.isActive !== false,
        totalBookings: bookings.length,
        totalSpent,
      },
      bookings: bookings.map((b) => ({
        ...b,
        effectivePaymentStatus: effectivePaymentStatus(b),
      })),
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/passengers/:id/status
async function togglePassengerStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid passenger ID' });
    }
    const passenger = await User.findOne({ _id: id, role: { $ne: 'admin' } });
    if (!passenger) return res.status(404).json({ error: 'Passenger not found' });

    const nextActive = typeof req.body.isActive === 'boolean'
      ? req.body.isActive
      : passenger.isActive === false;
    passenger.isActive = nextActive;
    await passenger.save();

    res.json({
      passenger: {
        _id: passenger._id,
        name: passenger.name,
        email: passenger.email,
        phone: passenger.phone,
        isActive: passenger.isActive,
        createdAt: passenger.createdAt,
      },
      isActive: passenger.isActive,
    });
  } catch (err) {
    next(err);
  }
}

// ---------------- PAYMENTS (READ-ONLY FROM VERIFIED BOOKING RECORDS) ----------------

// GET /api/admin/payments
async function listPayments(req, res, next) {
  try {
    const { search = '', status = '', startDate = '', endDate = '', page = 1, limit = 20 } = req.query;

    const allBookings = await Booking.find()
      .populate('user', 'name email phone')
      .populate('bus', 'busNumber source destination departureTime')
      .sort({ paymentTimestamp: -1, createdAt: -1 })
      .lean();

    const mapped = allBookings.map((b) => ({
      bookingId: b._id,
      bookingStatus: b.status,
      razorpayOrderId: b.razorpayOrderId || null,
      razorpayPaymentId: b.razorpayPaymentId || null,
      transactionId: b.transactionId,
      amount: b.paymentAmount ?? b.totalFare,
      currency: b.paymentCurrency || 'INR',
      paymentStatus: effectivePaymentStatus(b),
      paymentMethod: b.paymentMethod || null,
      paymentFailureReason: b.paymentFailureReason || null,
      paymentDate: b.paymentTimestamp || b.createdAt,
      passenger: b.user ? { _id: b.user._id, name: b.user.name, email: b.user.email, phone: b.user.phone } : null,
      passengersList: b.passengers || [],
      bus: b.bus || null,
    }));

    // Summary stats computed over verified/tracked payment records
    const summary = {
      totalTransactions: mapped.length,
      totalRevenue: mapped
        .filter((p) => p.paymentStatus === 'successful' && p.bookingStatus !== 'CANCELLED')
        .reduce((acc, p) => acc + Number(p.amount || 0), 0),
      successfulCount: mapped.filter((p) => p.paymentStatus === 'successful').length,
      failedCount: mapped.filter((p) => p.paymentStatus === 'failed').length,
      pendingCount: mapped.filter((p) => p.paymentStatus === 'pending').length,
    };

    let filtered = mapped;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter((p) => {
        return (
          String(p.bookingId).toLowerCase().includes(q) ||
          String(p.razorpayPaymentId || '').toLowerCase().includes(q) ||
          String(p.razorpayOrderId || '').toLowerCase().includes(q) ||
          String(p.transactionId || '').toLowerCase().includes(q) ||
          String(p.passenger?.name || '').toLowerCase().includes(q) ||
          String(p.passenger?.email || '').toLowerCase().includes(q)
        );
      });
    }

    if (status && ['successful', 'failed', 'pending'].includes(status.toLowerCase())) {
      filtered = filtered.filter((p) => p.paymentStatus === status.toLowerCase());
    }

    if (startDate) {
      const start = new Date(startDate);
      if (!Number.isNaN(start.getTime())) {
        filtered = filtered.filter((p) => new Date(p.paymentDate) >= start);
      }
    }
    if (endDate) {
      const end = new Date(endDate);
      if (!Number.isNaN(end.getTime())) {
        end.setHours(23, 59, 59, 999);
        filtered = filtered.filter((p) => new Date(p.paymentDate) <= end);
      }
    }

    const total = filtered.length;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
    const items = filtered.slice((pageNum - 1) * pageLimit, pageNum * pageLimit);

    res.json({
      summary,
      items,
      total,
      page: pageNum,
      pages: Math.max(1, Math.ceil(total / pageLimit)),
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/payments/:bookingId
async function getPaymentDetails(req, res, next) {
  try {
    const { bookingId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ error: 'Invalid booking ID' });
    }
    const b = await Booking.findById(bookingId)
      .populate('user', 'name email phone')
      .populate('bus', 'busNumber busName operator source destination departureTime arrivalTime')
      .lean();
    if (!b) return res.status(404).json({ error: 'Payment record not found' });

    res.json({
      payment: {
        bookingId: b._id,
        bookingStatus: b.status,
        razorpayOrderId: b.razorpayOrderId || null,
        razorpayPaymentId: b.razorpayPaymentId || null,
        transactionId: b.transactionId,
        amount: b.paymentAmount ?? b.totalFare,
        currency: b.paymentCurrency || 'INR',
        paymentStatus: effectivePaymentStatus(b),
        paymentMethod: b.paymentMethod || null,
        paymentFailureReason: b.paymentFailureReason || null,
        paymentDate: b.paymentTimestamp || b.createdAt,
        passenger: b.user,
        passengersList: b.passengers || [],
        seats: b.seats || [],
        bus: b.bus,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  isPaidBooking,
  effectivePaymentStatus,
  listBookings,
  getBookingDetails,
  cancelBookingAsAdmin,
  listPassengers,
  getPassengerDetails,
  togglePassengerStatus,
  listPayments,
  getPaymentDetails,
};
