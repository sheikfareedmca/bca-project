const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Car = require('../models/Car');
const CarVariant = require('../models/CarVariant');
const Payment = require('../models/Payment');
const PreBooking = require('../models/PreBooking');
const SystemSetting = require('../models/SystemSetting');
const { asyncHandler, ApiError, generateReference, logActivity, createNotification, escapeRegex } = require('../utils/helpers');
const { calculateRentalDays, calculatePricing, conflictFilter } = require('../utils/pricing');
const { ACTIVE_BOOKING_STATUSES } = require('../utils/constants');

const populated = (query) =>
  query
    .populate('car', 'modelName images bodyType fuelType transmission rentalPricePerDay securityDeposit')
    .populate({ path: 'car', populate: { path: 'brand', select: 'name slug' } })
    .populate('variant', 'name pricePerDay transmission fuelType')
    .populate('user', 'name email mobile');

/** POST /api/bookings/check-availability */
const checkAvailability = asyncHandler(async (req, res) => {
  const { carId, variantId, pickupDate, returnDate, addons } = req.body;
  if (!mongoose.Types.ObjectId.isValid(carId || '')) throw new ApiError(400, 'Select a valid car.');

  const car = await Car.findById(carId);
  if (!car) throw new ApiError(404, 'Car not found.');
  if (car.status !== 'current') throw new ApiError(400, 'This car is not available for booking.');
  if (car.availabilityStatus === 'Discontinued' || car.availabilityStatus === 'Maintenance') {
    throw new ApiError(400, `This car is currently ${car.availabilityStatus.toLowerCase()}.`);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (new Date(pickupDate) < today) throw new ApiError(400, 'Pickup date cannot be in the past.');

  const days = calculateRentalDays(pickupDate, returnDate);
  if (days < 1) throw new ApiError(400, 'Return date must be after the pickup date.');
  if (days > 60) throw new ApiError(400, 'Bookings longer than 60 days need special approval. Please contact us.');

  let variant = null;
  let pricePerDay = car.rentalPricePerDay;
  if (variantId && mongoose.Types.ObjectId.isValid(variantId)) {
    variant = await CarVariant.findOne({ _id: variantId, car: car._id, isActive: true });
    if (!variant) throw new ApiError(400, 'Selected variant is not available for this car.');
    pricePerDay = variant.pricePerDay;
  }

  const conflict = await Booking.findOne(conflictFilter({ carId: car._id, pickupDate, returnDate })).select('pickupDate returnDate bookingId');
  const settings = await SystemSetting.getSettings();

  const pricing = calculatePricing({
    pricePerDay,
    securityDeposit: car.securityDeposit,
    rentalDays: days,
    addons,
    addonPricing: {
      driverPerDay: settings.rentalPricing.driverPerDay,
      insurancePerDay: settings.rentalPricing.insurancePerDay,
    },
  });

  res.json({
    success: true,
    available: !conflict,
    conflict: conflict ? { bookingId: conflict.bookingId, pickupDate: conflict.pickupDate, returnDate: conflict.returnDate } : null,
    car: { _id: car._id, modelName: car.modelName, pricePerDay, securityDeposit: car.securityDeposit },
    variant,
    pricing,
  });
});

/** POST /api/bookings */
const createBooking = asyncHandler(async (req, res) => {
  const {
    carId,
    variantId,
    pickupDate,
    returnDate,
    pickupTime,
    pickupLocation,
    dropLocation,
    customerName,
    mobile,
    drivingLicence,
    addons,
  } = req.body;

  if (!mongoose.Types.ObjectId.isValid(carId || '')) throw new ApiError(400, 'Select a valid car.');

  const car = await Car.findById(carId).populate('brand', 'name');
  if (!car) throw new ApiError(404, 'Car not found.');
  if (car.status !== 'current') throw new ApiError(400, 'This car is not available for booking.');
  if (['Maintenance', 'Discontinued'].includes(car.availabilityStatus)) {
    throw new ApiError(400, `This car is currently ${car.availabilityStatus.toLowerCase()}.`);
  }

  const start = new Date(pickupDate);
  const end = new Date(returnDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) throw new ApiError(400, 'Enter valid pickup and return dates.');

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (start < today) throw new ApiError(400, 'Pickup date cannot be in the past.');

  const rentalDays = calculateRentalDays(start, end);
  if (rentalDays < 1) throw new ApiError(400, 'Return date must be after the pickup date.');
  if (rentalDays > 60) throw new ApiError(400, 'Bookings longer than 60 days need special approval.');

  let variant = null;
  let pricePerDay = car.rentalPricePerDay;
  if (variantId) {
    variant = await CarVariant.findOne({ _id: variantId, car: car._id, isActive: true });
    if (!variant) throw new ApiError(400, 'Selected variant is not available.');
    pricePerDay = variant.pricePerDay;
  }

  const conflict = await Booking.findOne(conflictFilter({ carId: car._id, pickupDate: start, returnDate: end }));
  if (conflict) throw new ApiError(409, 'This car is already booked for the selected dates. Please pick different dates or another car.');

  const settings = await SystemSetting.getSettings();
  const pricing = calculatePricing({
    pricePerDay,
    securityDeposit: car.securityDeposit,
    rentalDays,
    addons,
    addonPricing: {
      driverPerDay: settings.rentalPricing.driverPerDay,
      insurancePerDay: settings.rentalPricing.insurancePerDay,
    },
  });

  const booking = await Booking.create({
    bookingId: generateReference('ICB'),
    user: req.user._id,
    car: car._id,
    variant: variant ? variant._id : undefined,
    pickupDate: start,
    returnDate: end,
    pickupTime,
    pickupLocation,
    dropLocation,
    customerName,
    mobile,
    drivingLicence,
    rentalDays: pricing.rentalDays,
    pricePerDay,
    rentalCharges: pricing.rentalCharges,
    securityDeposit: pricing.securityDeposit,
    additionalCharges: pricing.additionalCharges,
    addons: { driver: Boolean(addons && addons.driver), insurance: Boolean(addons && addons.insurance) },
    totalAmount: pricing.totalAmount,
    status: 'Pending',
    paymentStatus: 'Unpaid',
  });

  await createNotification({
    user: req.user._id,
    title: 'Booking request received',
    message: `Your request for ${car.brand ? `${car.brand.name} ` : ''}${car.modelName} (${booking.bookingId}) is pending admin approval.`,
    type: 'booking',
    link: `/user/bookings/${booking._id}`,
  });

  await logActivity({
    action: 'BOOKING_CREATED',
    description: `Booking ${booking.bookingId} created for ${car.modelName}.`,
    entity: 'Booking',
    entityId: booking._id,
    role: 'user',
    actor: req.user._id,
    actorModel: 'User',
    actorName: req.user.name,
  });

  const full = await populated(Booking.findById(booking._id));
  res.status(201).json({ success: true, message: 'Booking request submitted. Awaiting admin approval.', booking: full });
});

/** GET /api/bookings/my-bookings */
const getMyBookings = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.status) filter.status = req.query.status;

  const bookings = await populated(Booking.find(filter)).sort({ createdAt: -1 });

  const stats = await Booking.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(req.user._id) } },
    { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$totalAmount' } } },
  ]);

  const summary = { total: 0, Pending: 0, Approved: 0, Active: 0, Completed: 0, Cancelled: 0, Rejected: 0, revenue: 0 };
  stats.forEach((item) => {
    summary[item._id] = item.count;
    summary.total += item.count;
    if (['Approved', 'Confirmed', 'Active', 'Completed'].includes(item._id)) summary.revenue += item.amount;
  });

  const preBookingCount = await PreBooking.countDocuments({ user: req.user._id, status: { $ne: 'Cancelled' } });

  res.json({ success: true, count: bookings.length, bookings, summary: { ...summary, preBookings: preBookingCount } });
});

/** GET /api/bookings/:id */
const getBookingById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) throw new ApiError(400, 'Invalid booking id.');

  const booking = await populated(Booking.findById(req.params.id));
  if (!booking) throw new ApiError(404, 'Booking not found.');

  const isOwner = booking.user && String(booking.user._id) === String(req.user._id);
  if (req.user.role === 'user' && !isOwner) throw new ApiError(403, 'You cannot view this booking.');

  const payments = await Payment.find({ booking: booking._id }).sort({ createdAt: -1 });
  res.json({ success: true, booking, payments });
});

/** GET /api/bookings — admin list */
const getBookings = asyncHandler(async (req, res) => {
  const { status, paymentStatus, q, from, to, page = 1, limit = 12 } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) filter.createdAt.$lte = new Date(new Date(to).setHours(23, 59, 59, 999));
  }
  if (q) {
    const regex = { $regex: escapeRegex(q), $options: 'i' };
    filter.$or = [{ bookingId: regex }, { customerName: regex }, { mobile: regex }, { pickupLocation: regex }];
  }

  const pageNumber = Math.max(1, Number(page));
  const pageSize = Math.min(100, Math.max(1, Number(limit)));

  const [bookings, total] = await Promise.all([
    populated(Booking.find(filter)).sort({ createdAt: -1 }).skip((pageNumber - 1) * pageSize).limit(pageSize),
    Booking.countDocuments(filter),
  ]);

  res.json({ success: true, count: bookings.length, total, page: pageNumber, pages: Math.ceil(total / pageSize) || 0, bookings });
});

const TRANSITIONS = {
  Pending: ['Approved', 'Rejected', 'Cancelled'],
  Approved: ['Confirmed', 'Cancelled'],
  Confirmed: ['Active', 'Cancelled'],
  Active: ['Completed', 'Cancelled'],
  Completed: [],
  Cancelled: [],
  Rejected: [],
};

/** PUT /api/bookings/:id/status */
const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status, adminNote } = req.body;
  const booking = await Booking.findById(req.params.id).populate('car', 'modelName');
  if (!booking) throw new ApiError(404, 'Booking not found.');

  if (!TRANSITIONS[booking.status].includes(status)) {
    throw new ApiError(400, `Cannot change status from ${booking.status} to ${status}.`);
  }

  if (status === 'Completed' && booking.paymentStatus !== 'Paid') {
    throw new ApiError(400, 'Mark the payment as received before completing this booking.');
  }

  booking.status = status;
  if (adminNote !== undefined) booking.adminNote = adminNote;
  if (['Approved', 'Confirmed'].includes(status)) {
    booking.approvedBy = req.user._id;
    booking.approvedAt = new Date();
  }
  if (status === 'Active') booking.deliveredAt = new Date();
  if (status === 'Completed') {
    booking.returnedAt = new Date();
    await Car.findByIdAndUpdate(booking.car._id, { $inc: { totalBookings: 1 }, availabilityStatus: 'Available' });
  }
  if (status === 'Cancelled' || status === 'Rejected') {
    await Car.findByIdAndUpdate(booking.car._id, { availabilityStatus: 'Available' });
  }
  if (status === 'Active') {
    await Car.findByIdAndUpdate(booking.car._id, { availabilityStatus: 'Booked' });
  }
  await booking.save();

  const titles = {
    Approved: 'Booking approved',
    Confirmed: 'Booking confirmed',
    Active: 'Enjoy your drive',
    Completed: 'Booking completed',
    Cancelled: 'Booking cancelled',
    Rejected: 'Booking rejected',
  };
  const messages = {
    Approved: `Your booking ${booking.bookingId} has been approved. Payment can be completed at pickup or online.`,
    Confirmed: `Your booking ${booking.bookingId} is confirmed. Please carry your driving licence at pickup.`,
    Active: `Your booking ${booking.bookingId} is now active. Drive safe!`,
    Completed: `Your booking ${booking.bookingId} is completed. Thank you for choosing us.`,
    Cancelled: `Your booking ${booking.bookingId} was cancelled.`,
    Rejected: `Your booking ${booking.bookingId} was rejected.${adminNote ? ` Reason: ${adminNote}` : ''}`,
  };

  await createNotification({
    user: booking.user,
    title: titles[status],
    message: messages[status],
    type: 'booking',
    link: `/user/bookings/${booking._id}`,
  });

  await logActivity({
    req,
    action: `BOOKING_${status.toUpperCase()}`,
    description: `Booking ${booking.bookingId} moved to ${status}.`,
    entity: 'Booking',
    entityId: booking._id,
  });

  const updated = await populated(Booking.findById(booking._id));
  res.json({ success: true, message: `Booking ${status.toLowerCase()} successfully.`, booking: updated });
});

/** DELETE /api/bookings/:id — admin cleanup of closed bookings */
const deleteBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found.');

  if (ACTIVE_BOOKING_STATUSES.includes(booking.status)) {
    throw new ApiError(400, 'Cancel the booking before deleting it.');
  }

  await Payment.deleteMany({ booking: booking._id });
  await booking.deleteOne();
  await logActivity({ req, action: 'BOOKING_DELETED', description: `Booking ${booking.bookingId} deleted from records.`, entity: 'Booking', entityId: booking._id });
  res.json({ success: true, message: 'Booking deleted successfully.' });
});

/** PUT /api/bookings/:id/cancel — customer cancellation */
const cancelMyBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found.');
  if (String(booking.user) !== String(req.user._id)) throw new ApiError(403, 'You cannot modify this booking.');
  if (!['Pending', 'Approved', 'Confirmed'].includes(booking.status)) {
    throw new ApiError(400, 'This booking can no longer be cancelled. Please contact support.');
  }

  const pickup = new Date(booking.pickupDate);
  if (pickup.getTime() < Date.now()) throw new ApiError(400, 'Pickup date has already passed.');

  booking.status = 'Cancelled';
  booking.cancellationReason = req.body.reason || 'Cancelled by customer';
  await booking.save();

  await createNotification({
    user: booking.user,
    title: 'Booking cancelled',
    message: `Your booking ${booking.bookingId} has been cancelled. The security deposit (if paid) is refunded as per policy.`,
    type: 'booking',
    link: `/user/bookings/${booking._id}`,
  });

  await logActivity({
    action: 'BOOKING_CANCELLED_BY_USER',
    description: `Customer cancelled booking ${booking.bookingId}.`,
    entity: 'Booking',
    entityId: booking._id,
    role: 'user',
    actor: req.user._id,
    actorModel: 'User',
    actorName: req.user.name,
  });

  res.json({ success: true, message: 'Booking cancelled.', booking });
});

/** GET /api/bookings/:id/receipt — printable receipt */
const getReceipt = asyncHandler(async (req, res) => {
  const booking = await populated(Booking.findById(req.params.id));
  if (!booking) throw new ApiError(404, 'Booking not found.');

  if (req.user.role === 'user' && String(booking.user._id) !== String(req.user._id)) {
    throw new ApiError(403, 'You cannot view this receipt.');
  }

  const settings = await SystemSetting.getSettings();
  const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;
  const brand = booking.car.brand ? booking.car.brand.name : '';

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8" />
<title>Receipt ${booking.bookingId}</title>
<style>
  body{font-family:Arial,Helvetica,sans-serif;background:#f5f5f5;padding:24px;color:#111}
  .sheet{max-width:760px;margin:0 auto;background:#fff;padding:32px;border-top:6px solid #111;box-shadow:0 10px 30px rgba(0,0,0,.08)}
  h1{margin:0;font-size:22px;letter-spacing:.5px}
  .muted{color:#666;font-size:13px}
  .gold{color:#a8842b}
  table{width:100%;border-collapse:collapse;margin-top:20px;font-size:14px}
  td,th{padding:10px 8px;border-bottom:1px solid #eee;text-align:left}
  th{background:#fafafa;font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#555}
  .total td{font-weight:700;border-top:2px solid #111;font-size:16px}
  .badge{display:inline-block;padding:4px 10px;border-radius:999px;background:#111;color:#d4af37;font-size:11px;letter-spacing:.12em;text-transform:uppercase}
  @media print{body{background:#fff;padding:0}.sheet{box-shadow:none}}
</style></head>
<body><div class="sheet">
  <div style="display:flex;justify-content:space-between;align-items:flex-start">
    <div><h1>${settings.siteName}</h1><div class="muted">${settings.address}</div><div class="muted">${settings.contactPhone} · ${settings.contactEmail}</div></div>
    <div style="text-align:right"><span class="badge">${booking.status}</span><div class="muted" style="margin-top:8px">Receipt ${booking.bookingId}</div><div class="muted">${new Date(booking.createdAt).toLocaleString('en-IN')}</div></div>
  </div>
  <table>
    <tr><th>Customer</th><td>${booking.customerName}</td><th>Mobile</th><td>${booking.mobile}</td></tr>
    <tr><th>Car</th><td>${brand} ${booking.car.modelName}</td><th>Variant</th><td>${booking.variant ? booking.variant.name : 'Standard'}</td></tr>
    <tr><th>Pickup</th><td>${new Date(booking.pickupDate).toLocaleDateString('en-IN')} · ${booking.pickupTime}</td><th>Return</th><td>${new Date(booking.returnDate).toLocaleDateString('en-IN')}</td></tr>
    <tr><th>Pickup location</th><td>${booking.pickupLocation}</td><th>Drop location</th><td>${booking.dropLocation}</td></tr>
    <tr><th>Driving licence</th><td>${booking.drivingLicence}</td><th>Payment status</th><td>${booking.paymentStatus}</td></tr>
  </table>
  <table>
    <tr><th>Description</th><th style="text-align:right">Amount</th></tr>
    <tr><td>Rental charges (${booking.rentalDays} day(s) × ${money(booking.pricePerDay)})</td><td style="text-align:right">${money(booking.rentalCharges)}</td></tr>
    <tr><td>Additional charges (add-ons)</td><td style="text-align:right">${money(booking.additionalCharges)}</td></tr>
    <tr><td>Refundable security deposit</td><td style="text-align:right">${money(booking.securityDeposit)}</td></tr>
    <tr class="total"><td>Total payable</td><td style="text-align:right">${money(booking.totalAmount)}</td></tr>
  </table>
  <p class="muted" style="margin-top:22px">${settings.cancellationPolicies}</p>
  <p class="muted">This is a computer generated receipt. Generated on ${new Date().toLocaleString('en-IN')}.</p>
</div></body></html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(html);
});

module.exports = {
  checkAvailability,
  createBooking,
  getMyBookings,
  getBookingById,
  getBookings,
  updateBookingStatus,
  deleteBooking,
  cancelMyBooking,
  getReceipt,
};
