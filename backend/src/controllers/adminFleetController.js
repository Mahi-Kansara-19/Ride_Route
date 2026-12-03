const mongoose = require('mongoose');
const Bus = require('../models/Bus');
const Route = require('../models/Route');
const Driver = require('../models/Driver');
const Booking = require('../models/Booking');

function computeDurationLabel(departureTime, arrivalTime) {
  const dep = new Date(departureTime);
  const arr = new Date(arrivalTime);
  const diffMins = Math.max(0, Math.round((arr.getTime() - dep.getTime()) / (1000 * 60)));
  const hours = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  return `${hours}h ${mins}m`;
}

async function ensureRoutesSeededFromBuses() {
  const routeCount = await Route.countDocuments();
  if (routeCount > 0) return;
  const buses = await Bus.find().sort({ departureTime: 1 });
  if (buses.length === 0) return;

  for (const bus of buses) {
    const existing = await Route.findOne({ bus: bus._id });
    if (!existing) {
      const created = await Route.create({
        source: bus.source,
        destination: bus.destination,
        departureTime: bus.departureTime,
        arrivalTime: bus.arrivalTime,
        travelDuration: computeDurationLabel(bus.departureTime, bus.arrivalTime),
        distanceKm: 0,
        bus: bus._id,
        ticketPrice: bus.fare,
        isActive: bus.isActive !== false,
      });
      bus.route = created._id;
      await bus.save();
    }
  }
}

// ---------------- BUSES ----------------

// GET /api/admin/buses
async function listBuses(req, res, next) {
  try {
    const {
      search = '',
      busType = '',
      status = '',
      availability = '',
      sortBy = 'departureTime',
      sortOrder = 'asc',
      page = 1,
      limit = 20,
    } = req.query;

    const filter = {};
    if (search.trim()) {
      const rx = new RegExp(search.trim(), 'i');
      filter.$or = [
        { busNumber: rx },
        { busName: rx },
        { operator: rx },
        { source: rx },
        { destination: rx },
      ];
    }
    if (busType.trim()) {
      filter.busType = new RegExp(busType.trim(), 'i');
    }
    if (status === 'active') filter.isActive = { $ne: false };
    if (status === 'inactive') filter.isActive = false;

    const sortDir = sortOrder === 'desc' ? -1 : 1;
    const allowedSort = ['departureTime', 'fare', 'totalSeats', 'busNumber', 'rating'];
    const sortField = allowedSort.includes(sortBy) ? sortBy : 'departureTime';

    let buses = await Bus.find(filter)
      .populate('assignedDriver', 'fullName contactNumber email availabilityStatus isActive')
      .populate('route', 'source destination distanceKm travelDuration isActive')
      .sort({ [sortField]: sortDir })
      .lean();

    if (availability === 'available') {
      buses = buses.filter((b) => Array.isArray(b.availableSeats) && b.availableSeats.length > 0);
    } else if (availability === 'full') {
      buses = buses.filter((b) => !Array.isArray(b.availableSeats) || b.availableSeats.length === 0);
    }

    const total = buses.length;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
    const paged = buses.slice((pageNum - 1) * pageLimit, pageNum * pageLimit);

    const busIds = paged.map((b) => b._id);
    const bookingStats = await Booking.aggregate([
      { $match: { bus: { $in: busIds }, status: { $ne: 'CANCELLED' } } },
      { $group: { _id: '$bus', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(bookingStats.map((s) => [String(s._id), s.count]));

    const items = paged.map((b) => {
      const freeCount = Array.isArray(b.availableSeats) ? b.availableSeats.length : 0;
      const bookedCount = Math.max(0, (b.totalSeats || 0) - freeCount);
      return {
        ...b,
        busName: b.busName || b.operator || b.busNumber,
        isActive: b.isActive !== false,
        availableCount: freeCount,
        bookedCount,
        occupancyPercent: b.totalSeats ? Math.round((bookedCount / b.totalSeats) * 100) : 0,
        activeBookingsCount: countMap.get(String(b._id)) || 0,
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

// GET /api/admin/buses/:id
async function getBusDetails(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid bus ID' });
    }
    const bus = await Bus.findById(id)
      .populate('assignedDriver', 'fullName contactNumber email licenseNumber availabilityStatus isActive')
      .populate('route')
      .lean();
    if (!bus) return res.status(404).json({ error: 'Bus not found' });

    const bookings = await Booking.find({ bus: id })
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    const freeCount = Array.isArray(bus.availableSeats) ? bus.availableSeats.length : 0;
    const bookedCount = Math.max(0, (bus.totalSeats || 0) - freeCount);

    res.json({
      bus: {
        ...bus,
        busName: bus.busName || bus.operator || bus.busNumber,
        isActive: bus.isActive !== false,
        availableCount: freeCount,
        bookedCount,
        occupancyPercent: bus.totalSeats ? Math.round((bookedCount / bus.totalSeats) * 100) : 0,
      },
      bookings,
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/admin/buses
async function createBus(req, res, next) {
  try {
    const {
      busNumber,
      busName,
      operator,
      busType,
      source,
      destination,
      departureTime,
      arrivalTime,
      totalSeats,
      fare,
      amenities,
      imageUrl,
      isActive = true,
    } = req.body;

    if (!busNumber || !source || !destination || !departureTime || !arrivalTime || !totalSeats || !fare) {
      return res.status(400).json({
        error: 'busNumber, source, destination, departureTime, arrivalTime, totalSeats and fare are required',
      });
    }

    const seatsCount = parseInt(totalSeats, 10);
    const numericFare = Number(fare);
    if (!Number.isInteger(seatsCount) || seatsCount < 1 || seatsCount > 100) {
      return res.status(400).json({ error: 'totalSeats must be an integer between 1 and 100' });
    }
    if (!Number.isFinite(numericFare) || numericFare <= 0) {
      return res.status(400).json({ error: 'fare must be a positive number' });
    }

    const dep = new Date(departureTime);
    const arr = new Date(arrivalTime);
    if (Number.isNaN(dep.getTime()) || Number.isNaN(arr.getTime()) || arr <= dep) {
      return res.status(400).json({ error: 'Valid departureTime and later arrivalTime are required' });
    }

    const availableSeats = Array.from({ length: seatsCount }, (_, i) => i + 1);
    const normalizedAmenities = Array.isArray(amenities)
      ? amenities.map((a) => String(a).trim()).filter(Boolean)
      : typeof amenities === 'string'
        ? amenities.split(',').map((a) => a.trim()).filter(Boolean)
        : ['AC', 'WiFi', 'Charging Point', 'GPS Tracking'];

    const bus = await Bus.create({
      busNumber: String(busNumber).trim(),
      busName: busName ? String(busName).trim() : String(operator || 'RideRoute Express').trim(),
      operator: operator ? String(operator).trim() : String(busName || 'RideRoute Express').trim(),
      busType: busType ? String(busType).trim() : 'AC Sleeper',
      source: String(source).trim(),
      destination: String(destination).trim(),
      departureTime: dep,
      arrivalTime: arr,
      totalSeats: seatsCount,
      availableSeats,
      fare: numericFare,
      amenities: normalizedAmenities,
      imageUrl: imageUrl ? String(imageUrl).trim() : '',
      isActive: Boolean(isActive),
    });

    const route = await Route.create({
      source: bus.source,
      destination: bus.destination,
      departureTime: bus.departureTime,
      arrivalTime: bus.arrivalTime,
      travelDuration: computeDurationLabel(bus.departureTime, bus.arrivalTime),
      bus: bus._id,
      ticketPrice: bus.fare,
      isActive: bus.isActive,
    });
    bus.route = route._id;
    await bus.save();

    res.status(201).json({ bus, route });
  } catch (err) {
    next(err);
  }
}

// PUT /api/admin/buses/:id
async function updateBus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid bus ID' });
    }
    const bus = await Bus.findById(id);
    if (!bus) return res.status(404).json({ error: 'Bus not found' });

    const {
      busNumber,
      busName,
      operator,
      busType,
      source,
      destination,
      departureTime,
      arrivalTime,
      totalSeats,
      fare,
      amenities,
      imageUrl,
      isActive,
    } = req.body;

    if (busNumber !== undefined) bus.busNumber = String(busNumber).trim();
    if (busName !== undefined) bus.busName = String(busName).trim();
    if (operator !== undefined) bus.operator = String(operator).trim();
    if (busType !== undefined) bus.busType = String(busType).trim();
    if (source !== undefined) bus.source = String(source).trim();
    if (destination !== undefined) bus.destination = String(destination).trim();
    if (imageUrl !== undefined) bus.imageUrl = String(imageUrl).trim();
    if (typeof isActive === 'boolean') bus.isActive = isActive;

    if (fare !== undefined) {
      const numericFare = Number(fare);
      if (!Number.isFinite(numericFare) || numericFare <= 0) {
        return res.status(400).json({ error: 'fare must be a positive number' });
      }
      bus.fare = numericFare;
    }

    if (departureTime !== undefined || arrivalTime !== undefined) {
      const dep = new Date(departureTime || bus.departureTime);
      const arr = new Date(arrivalTime || bus.arrivalTime);
      if (Number.isNaN(dep.getTime()) || Number.isNaN(arr.getTime()) || arr <= dep) {
        return res.status(400).json({ error: 'arrivalTime must be after departureTime' });
      }
      bus.departureTime = dep;
      bus.arrivalTime = arr;
    }

    if (totalSeats !== undefined) {
      const newTotal = parseInt(totalSeats, 10);
      if (!Number.isInteger(newTotal) || newTotal < 1 || newTotal > 100) {
        return res.status(400).json({ error: 'totalSeats must be an integer between 1 and 100' });
      }
      const oldTotal = bus.totalSeats || 0;
      const freeSet = new Set(bus.availableSeats || []);
      const bookedSeats = [];
      for (let s = 1; s <= oldTotal; s++) {
        if (!freeSet.has(s)) bookedSeats.push(s);
      }
      if (bookedSeats.some((s) => s > newTotal)) {
        return res.status(400).json({
          error: 'Cannot reduce totalSeats below already-booked seat numbers',
        });
      }
      const updatedAvailable = [];
      for (let s = 1; s <= newTotal; s++) {
        if (!bookedSeats.includes(s)) updatedAvailable.push(s);
      }
      bus.totalSeats = newTotal;
      bus.availableSeats = updatedAvailable;
    }

    if (amenities !== undefined) {
      bus.amenities = Array.isArray(amenities)
        ? amenities.map((a) => String(a).trim()).filter(Boolean)
        : typeof amenities === 'string'
          ? amenities.split(',').map((a) => a.trim()).filter(Boolean)
          : bus.amenities;
    }

    await bus.save();

    if (bus.route) {
      await Route.findByIdAndUpdate(bus.route, {
        source: bus.source,
        destination: bus.destination,
        departureTime: bus.departureTime,
        arrivalTime: bus.arrivalTime,
        travelDuration: computeDurationLabel(bus.departureTime, bus.arrivalTime),
        ticketPrice: bus.fare,
      });
    }

    res.json({ bus });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/buses/:id/status
async function toggleBusStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid bus ID' });
    }
    const bus = await Bus.findById(id);
    if (!bus) return res.status(404).json({ error: 'Bus not found' });

    const nextActive = typeof req.body.isActive === 'boolean'
      ? req.body.isActive
      : bus.isActive === false;
    bus.isActive = nextActive;
    await bus.save();

    res.json({ bus, isActive: bus.isActive });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/admin/buses/:id
async function deleteBus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid bus ID' });
    }
    const bus = await Bus.findById(id);
    if (!bus) return res.status(404).json({ error: 'Bus not found' });

    const hasBookings = await Booking.exists({ bus: id });
    if (hasBookings) {
      return res.status(409).json({
        error: 'Cannot delete a bus that has existing or historical bookings. Deactivate it instead.',
      });
    }

    await Driver.updateMany({ assignedBus: id }, { $set: { assignedBus: null } });
    await Route.updateMany({ bus: id }, { $set: { bus: null } });
    await Bus.findByIdAndDelete(id);

    res.json({ message: 'Bus deleted successfully' });
  } catch (err) {
    next(err);
  }
}

// ---------------- ROUTES ----------------

// GET /api/admin/routes
async function listRoutes(req, res, next) {
  try {
    await ensureRoutesSeededFromBuses();

    const {
      search = '',
      source = '',
      destination = '',
      status = '',
      page = 1,
      limit = 20,
    } = req.query;

    const filter = {};
    if (search.trim()) {
      const rx = new RegExp(search.trim(), 'i');
      filter.$or = [{ source: rx }, { destination: rx }, { travelDuration: rx }];
    }
    if (source.trim()) filter.source = new RegExp(`^${source.trim()}`, 'i');
    if (destination.trim()) filter.destination = new RegExp(`^${destination.trim()}`, 'i');
    if (status === 'active') filter.isActive = { $ne: false };
    if (status === 'inactive') filter.isActive = false;

    const routes = await Route.find(filter)
      .populate('bus', 'busNumber busName operator busType totalSeats availableSeats isActive')
      .sort({ departureTime: 1 })
      .lean();

    const busIds = routes.map((r) => r.bus?._id).filter(Boolean);
    const bookingAgg = await Booking.aggregate([
      { $match: { bus: { $in: busIds }, status: { $ne: 'CANCELLED' } } },
      { $group: { _id: '$bus', bookingsCount: { $sum: 1 } } },
    ]);
    const bookingMap = new Map(bookingAgg.map((b) => [String(b._id), b.bookingsCount]));

    const total = routes.length;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
    const paged = routes.slice((pageNum - 1) * pageLimit, pageNum * pageLimit).map((r) => ({
      ...r,
      isActive: r.isActive !== false,
      bookingsCount: r.bus ? bookingMap.get(String(r.bus._id)) || 0 : 0,
    }));

    res.json({
      items: paged,
      total,
      page: pageNum,
      pages: Math.max(1, Math.ceil(total / pageLimit)),
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/admin/routes
async function createRoute(req, res, next) {
  try {
    const {
      source,
      destination,
      departureTime,
      arrivalTime,
      travelDuration,
      distanceKm = 0,
      busId,
      ticketPrice,
      isActive = true,
    } = req.body;

    if (!source || !destination || !departureTime || !arrivalTime || ticketPrice === undefined) {
      return res.status(400).json({
        error: 'source, destination, departureTime, arrivalTime and ticketPrice are required',
      });
    }

    const dep = new Date(departureTime);
    const arr = new Date(arrivalTime);
    if (Number.isNaN(dep.getTime()) || Number.isNaN(arr.getTime()) || arr <= dep) {
      return res.status(400).json({ error: 'Valid departureTime and later arrivalTime are required' });
    }

    const price = Number(ticketPrice);
    if (!Number.isFinite(price) || price <= 0) {
      return res.status(400).json({ error: 'ticketPrice must be a positive number' });
    }

    let linkedBus = null;
    if (busId) {
      if (!mongoose.Types.ObjectId.isValid(busId)) {
        return res.status(400).json({ error: 'Invalid busId' });
      }
      linkedBus = await Bus.findById(busId);
      if (!linkedBus) return res.status(404).json({ error: 'Assigned bus not found' });
    }

    const route = await Route.create({
      source: String(source).trim(),
      destination: String(destination).trim(),
      departureTime: dep,
      arrivalTime: arr,
      travelDuration: travelDuration ? String(travelDuration).trim() : computeDurationLabel(dep, arr),
      distanceKm: Math.max(0, Number(distanceKm) || 0),
      bus: linkedBus ? linkedBus._id : null,
      ticketPrice: price,
      isActive: Boolean(isActive),
    });

    if (linkedBus) {
      if (linkedBus.route && String(linkedBus.route) !== String(route._id)) {
        await Route.findByIdAndUpdate(linkedBus.route, { bus: null });
      }
      linkedBus.source = route.source;
      linkedBus.destination = route.destination;
      linkedBus.departureTime = route.departureTime;
      linkedBus.arrivalTime = route.arrivalTime;
      linkedBus.fare = route.ticketPrice;
      linkedBus.route = route._id;
      await linkedBus.save();
    }

    const populated = await Route.findById(route._id).populate(
      'bus',
      'busNumber busName operator busType totalSeats availableSeats isActive'
    );
    res.status(201).json({ route: populated });
  } catch (err) {
    next(err);
  }
}

// PUT /api/admin/routes/:id
async function updateRoute(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid route ID' });
    }
    const route = await Route.findById(id);
    if (!route) return res.status(404).json({ error: 'Route not found' });

    const {
      source,
      destination,
      departureTime,
      arrivalTime,
      travelDuration,
      distanceKm,
      busId,
      ticketPrice,
      isActive,
    } = req.body;

    if (source !== undefined) route.source = String(source).trim();
    if (destination !== undefined) route.destination = String(destination).trim();
    if (distanceKm !== undefined) route.distanceKm = Math.max(0, Number(distanceKm) || 0);
    if (typeof isActive === 'boolean') route.isActive = isActive;

    if (ticketPrice !== undefined) {
      const price = Number(ticketPrice);
      if (!Number.isFinite(price) || price <= 0) {
        return res.status(400).json({ error: 'ticketPrice must be positive' });
      }
      route.ticketPrice = price;
    }

    if (departureTime !== undefined || arrivalTime !== undefined) {
      const dep = new Date(departureTime || route.departureTime);
      const arr = new Date(arrivalTime || route.arrivalTime);
      if (Number.isNaN(dep.getTime()) || Number.isNaN(arr.getTime()) || arr <= dep) {
        return res.status(400).json({ error: 'arrivalTime must be after departureTime' });
      }
      route.departureTime = dep;
      route.arrivalTime = arr;
      route.travelDuration = travelDuration
        ? String(travelDuration).trim()
        : computeDurationLabel(dep, arr);
    } else if (travelDuration !== undefined) {
      route.travelDuration = String(travelDuration).trim();
    }

    if (busId !== undefined) {
      if (route.bus && String(route.bus) !== String(busId)) {
        await Bus.findByIdAndUpdate(route.bus, { route: null });
      }
      if (!busId) {
        route.bus = null;
      } else {
        if (!mongoose.Types.ObjectId.isValid(busId)) {
          return res.status(400).json({ error: 'Invalid busId' });
        }
        const newBus = await Bus.findById(busId);
        if (!newBus) return res.status(404).json({ error: 'Assigned bus not found' });
        if (newBus.route && String(newBus.route) !== String(route._id)) {
          await Route.findByIdAndUpdate(newBus.route, { bus: null });
        }
        route.bus = newBus._id;
      }
    }

    await route.save();

    if (route.bus) {
      await Bus.findByIdAndUpdate(route.bus, {
        source: route.source,
        destination: route.destination,
        departureTime: route.departureTime,
        arrivalTime: route.arrivalTime,
        fare: route.ticketPrice,
        route: route._id,
      });
    }

    const populated = await Route.findById(route._id).populate(
      'bus',
      'busNumber busName operator busType totalSeats availableSeats isActive'
    );
    res.json({ route: populated });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/routes/:id/status
async function toggleRouteStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid route ID' });
    }
    const route = await Route.findById(id);
    if (!route) return res.status(404).json({ error: 'Route not found' });

    const nextActive = typeof req.body.isActive === 'boolean'
      ? req.body.isActive
      : route.isActive === false;
    route.isActive = nextActive;
    await route.save();

    if (route.bus) {
      await Bus.findByIdAndUpdate(route.bus, { isActive: nextActive });
    }

    res.json({ route, isActive: route.isActive });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/admin/routes/:id
async function deleteRoute(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid route ID' });
    }
    const route = await Route.findById(id);
    if (!route) return res.status(404).json({ error: 'Route not found' });

    if (route.bus) {
      const hasBusBookings = await Booking.exists({ bus: route.bus });
      if (hasBusBookings) {
        return res.status(409).json({
          error: 'Cannot delete route because its assigned bus has existing bookings. Deactivate the route instead.',
        });
      }
      await Bus.findByIdAndUpdate(route.bus, { route: null });
    }

    await Route.findByIdAndDelete(id);
    res.json({ message: 'Route deleted successfully' });
  } catch (err) {
    next(err);
  }
}

// ---------------- DRIVERS ----------------

// GET /api/admin/drivers
async function listDrivers(req, res, next) {
  try {
    const { search = '', status = '', availability = '', page = 1, limit = 20 } = req.query;
    const filter = {};
    if (search.trim()) {
      const rx = new RegExp(search.trim(), 'i');
      filter.$or = [
        { fullName: rx },
        { contactNumber: rx },
        { email: rx },
        { licenseNumber: rx },
      ];
    }
    if (status === 'active') filter.isActive = { $ne: false };
    if (status === 'inactive') filter.isActive = false;
    if (availability && ['available', 'on_trip', 'off_duty'].includes(availability)) {
      filter.availabilityStatus = availability;
    }

    const total = await Driver.countDocuments(filter);
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));

    const items = await Driver.find(filter)
      .populate('assignedBus', 'busNumber busName operator source destination departureTime isActive')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * pageLimit)
      .limit(pageLimit)
      .lean();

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

// POST /api/admin/drivers
async function createDriver(req, res, next) {
  try {
    const {
      fullName,
      contactNumber,
      email,
      licenseNumber,
      assignedBus,
      availabilityStatus = 'available',
      isActive = true,
    } = req.body;

    if (!fullName || !contactNumber || !email || !licenseNumber) {
      return res.status(400).json({
        error: 'fullName, contactNumber, email and licenseNumber are required',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const normalizedLicense = String(licenseNumber).trim().toUpperCase();

    const duplicate = await Driver.findOne({
      $or: [{ email: normalizedEmail }, { licenseNumber: normalizedLicense }],
    });
    if (duplicate) {
      return res.status(409).json({
        error: 'A driver with this email or driving licence number already exists',
      });
    }

    let busDoc = null;
    if (assignedBus) {
      if (!mongoose.Types.ObjectId.isValid(assignedBus)) {
        return res.status(400).json({ error: 'Invalid assignedBus ID' });
      }
      busDoc = await Bus.findById(assignedBus);
      if (!busDoc) return res.status(404).json({ error: 'Assigned bus not found' });
    }

    const driver = await Driver.create({
      fullName: String(fullName).trim(),
      contactNumber: String(contactNumber).trim(),
      email: normalizedEmail,
      licenseNumber: normalizedLicense,
      assignedBus: busDoc ? busDoc._id : null,
      availabilityStatus: ['available', 'on_trip', 'off_duty'].includes(availabilityStatus)
        ? availabilityStatus
        : 'available',
      isActive: Boolean(isActive),
    });

    if (busDoc) {
      await Driver.updateMany(
        { assignedBus: busDoc._id, _id: { $ne: driver._id } },
        { $set: { assignedBus: null } }
      );
      busDoc.assignedDriver = driver._id;
      await busDoc.save();
    }

    const populated = await Driver.findById(driver._id).populate(
      'assignedBus',
      'busNumber busName operator source destination departureTime'
    );
    res.status(201).json({ driver: populated });
  } catch (err) {
    next(err);
  }
}

// PUT /api/admin/drivers/:id
async function updateDriver(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid driver ID' });
    }
    const driver = await Driver.findById(id);
    if (!driver) return res.status(404).json({ error: 'Driver not found' });

    const {
      fullName,
      contactNumber,
      email,
      licenseNumber,
      assignedBus,
      availabilityStatus,
      isActive,
    } = req.body;

    if (fullName !== undefined) driver.fullName = String(fullName).trim();
    if (contactNumber !== undefined) driver.contactNumber = String(contactNumber).trim();

    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();
      const dup = await Driver.findOne({ email: normalizedEmail, _id: { $ne: id } });
      if (dup) return res.status(409).json({ error: 'Email already used by another driver' });
      driver.email = normalizedEmail;
    }

    if (licenseNumber !== undefined) {
      const normalizedLic = String(licenseNumber).trim().toUpperCase();
      const dup = await Driver.findOne({ licenseNumber: normalizedLic, _id: { $ne: id } });
      if (dup) return res.status(409).json({ error: 'Licence number already used by another driver' });
      driver.licenseNumber = normalizedLic;
    }

    if (availabilityStatus && ['available', 'on_trip', 'off_duty'].includes(availabilityStatus)) {
      driver.availabilityStatus = availabilityStatus;
    }
    if (typeof isActive === 'boolean') {
      driver.isActive = isActive;
    }

    if (assignedBus !== undefined) {
      if (driver.assignedBus && String(driver.assignedBus) !== String(assignedBus)) {
        await Bus.findByIdAndUpdate(driver.assignedBus, { assignedDriver: null });
      }
      if (!assignedBus) {
        driver.assignedBus = null;
      } else {
        if (!mongoose.Types.ObjectId.isValid(assignedBus)) {
          return res.status(400).json({ error: 'Invalid assignedBus ID' });
        }
        const newBus = await Bus.findById(assignedBus);
        if (!newBus) return res.status(404).json({ error: 'Assigned bus not found' });

        await Driver.updateMany(
          { assignedBus: newBus._id, _id: { $ne: driver._id } },
          { $set: { assignedBus: null } }
        );
        driver.assignedBus = newBus._id;
        newBus.assignedDriver = driver._id;
        await newBus.save();
      }
    }

    await driver.save();
    const populated = await Driver.findById(driver._id).populate(
      'assignedBus',
      'busNumber busName operator source destination departureTime'
    );
    res.json({ driver: populated });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/drivers/:id/status
async function toggleDriverStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid driver ID' });
    }
    const driver = await Driver.findById(id);
    if (!driver) return res.status(404).json({ error: 'Driver not found' });

    const nextActive = typeof req.body.isActive === 'boolean'
      ? req.body.isActive
      : driver.isActive === false;
    driver.isActive = nextActive;
    if (!nextActive && driver.availabilityStatus === 'available') {
      driver.availabilityStatus = 'off_duty';
    }
    await driver.save();
    res.json({ driver, isActive: driver.isActive });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/admin/drivers/:id
async function deleteDriver(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid driver ID' });
    }
    const driver = await Driver.findById(id);
    if (!driver) return res.status(404).json({ error: 'Driver not found' });

    if (driver.availabilityStatus === 'on_trip') {
      return res.status(409).json({
        error: 'Cannot delete a driver currently marked as on trip.',
      });
    }

    if (driver.assignedBus) {
      const hasUpcomingConfirmed = await Booking.exists({
        bus: driver.assignedBus,
        status: { $in: ['CONFIRMED', 'PENDING'] },
      });
      if (hasUpcomingConfirmed) {
        return res.status(409).json({
          error: 'Driver is assigned to a bus with active bookings. Unassign or deactivate instead.',
        });
      }
      await Bus.findByIdAndUpdate(driver.assignedBus, { assignedDriver: null });
    }

    await Driver.findByIdAndDelete(id);
    res.json({ message: 'Driver deleted successfully' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  ensureRoutesSeededFromBuses,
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
};
