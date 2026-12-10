const mongoose = require('mongoose');
const PreBooking = require('../models/PreBooking');
const UpcomingCar = require('../models/UpcomingCar');
const Booking = require('../models/Booking');
const Car = require('../models/Car');
const CarVariant = require('../models/CarVariant');
const { asyncHandler, ApiError, generateReference, logActivity, createNotification, escapeRegex } = require('../utils/helpers');
const { calculateRentalDays } = require('../utils/pricing');

const populatePreBooking = (query) =>
  query
    .populate('user', 'name email mobile state city')
    .populate({ path: 'upcomingCar', select: 'modelName image expectedLaunchDate expectedPrice fuelType transmission brand', populate: { path: 'brand', select: 'name' } });

/** POST /api/pre-bookings */
const createPreBooking = asyncHandler(async (req, res) => {
  const { upcomingCarId, preferredVariant, state, city, mobile, expectedDeliveryDate, notes } = req.body;
  if (!mongoose.Types.ObjectId.isValid(upcomingCarId || '')) throw new ApiError(400, 'Select a valid upcoming car.');

  const upcomingCar = await UpcomingCar.findById(upcomingCarId);
  if (!upcomingCar || !upcomingCar.isActive) throw new ApiError(404, 'Upcoming car not found.');
  if (upcomingCar.preBookingStatus !== 'Open') throw new ApiError(400, 'Pre-booking is not open for this model yet.');

  const now = new Date();
  if (upcomingCar.preBookingStartDate && now < new Date(upcomingCar.preBookingStartDate)) {
    throw new ApiError(400, 'Pre-booking has not started for this model.');
  }
  if (upcomingCar.preBookingEndDate && now > new Date(upcomingCar.preBookingEndDate)) {
    throw new ApiError(400, 'The pre-booking window for this model has closed.');
  }

  const existing = await PreBooking.findOne({ user: req.user._id, upcomingCar: upcomingCar._id });
  if (existing) throw new ApiError(409, `You already have a pre-booking (${existing.preBookingId}) for this model.`);

  const preBooking = await PreBooking.create({
    preBookingId: generateReference('PCB'),
    user: req.user._id,
    upcomingCar: upcomingCar._id,
    preferredVariant: preferredVariant || upcomingCar.variant,
    state,
    city,
    mobile,
    expectedDeliveryDate: expectedDeliveryDate || undefined,
    tokenAmount: upcomingCar.tokenAmount,
    notes,
    status: 'Pending',
  });

  await createNotification({
    user: req.user._id,
    title: 'Pre-booking request received',
    message: `Your pre-booking (${preBooking.preBookingId}) for the upcoming ${upcomingCar.modelName} is pending review.`,
    type: 'prebooking',
    link: '/user/pre-bookings',
  });

  await logActivity({
    action: 'PREBOOKING_CREATED',
    description: `Pre-booking ${preBooking.preBookingId} created for ${upcomingCar.modelName}.`,
    entity: 'PreBooking',
    entityId: preBooking._id,
    role: 'user',
    actor: req.user._id,
    actorModel: 'User',
    actorName: req.user.name,
  });

  const full = await populatePreBooking(PreBooking.findById(preBooking._id));
  res.status(201).json({ success: true, message: 'Pre-booking request submitted.', preBooking: full });
});

/** GET /api/pre-bookings/my-requests */
const getMyPreBookings = asyncHandler(async (req, res) => {
  const preBookings = await populatePreBooking(PreBooking.find({ user: req.user._id })).sort({ createdAt: -1 });
  res.json({ success: true, count: preBookings.length, preBookings });
});

/** GET /api/pre-bookings — admin */
const getPreBookings = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.upcomingCar) filter.upcomingCar = req.query.upcomingCar;
  if (req.query.q) {
    const regex = { $regex: escapeRegex(req.query.q), $options: 'i' };
    filter.$or = [{ preBookingId: regex }, { city: regex }, { state: regex }];
  }

  const preBookings = await populatePreBooking(PreBooking.find(filter)).sort({ createdAt: -1 });
  res.json({ success: true, count: preBookings.length, preBookings });
});

/** PUT /api/pre-bookings/:id/status */
const updatePreBookingStatus = asyncHandler(async (req, res) => {
  const { status, adminNote } = req.body;
  if (!['Approved', 'Rejected', 'Cancelled'].includes(status)) {
    throw new ApiError(400, 'Pre-booking can only be approved, rejected or cancelled.');
  }

  const preBooking = await PreBooking.findById(req.params.id).populate('upcomingCar', 'modelName');
  if (!preBooking) throw new ApiError(404, 'Pre-booking not found.');
  if (['Converted', 'Rejected'].includes(preBooking.status)) throw new ApiError(400, 'This pre-booking is already closed.');

  preBooking.status = status;
  preBooking.adminNote = adminNote || preBooking.adminNote;
  preBooking.reviewedBy = req.user._id;
  preBooking.reviewedAt = new Date();
  await preBooking.save();

  await createNotification({
    user: preBooking.user,
    title: `Pre-booking ${status.toLowerCase()}`,
    message: `Your pre-booking ${preBooking.preBookingId} for ${preBooking.upcomingCar.modelName} was ${status.toLowerCase()}.${adminNote ? ` Note: ${adminNote}` : ''}`,
    type: 'prebooking',
    link: '/user/pre-bookings',
  });

  await logActivity({
    req,
    action: `PREBOOKING_${status.toUpperCase()}`,
    description: `Pre-booking ${preBooking.preBookingId} ${status.toLowerCase()}.`,
    entity: 'PreBooking',
    entityId: preBooking._id,
  });

  const updated = await populatePreBooking(PreBooking.findById(preBooking._id));
  res.json({ success: true, message: `Pre-booking ${status.toLowerCase()}.`, preBooking: updated });
});

/** POST /api/pre-bookings/:id/convert — approved pre-booking becomes a real booking */
const convertPreBooking = asyncHandler(async (req, res) => {
  const { carId, variantId, pickupDate, returnDate, pickupTime, pickupLocation, dropLocation } = req.body;
  const preBooking = await PreBooking.findById(req.params.id).populate('user', 'name mobile drivingLicence');
  if (!preBooking) throw new ApiError(404, 'Pre-booking not found.');
  if (preBooking.status !== 'Approved') throw new ApiError(400, 'Only approved pre-bookings can be converted.');
  if (preBooking.booking) throw new ApiError(400, 'This pre-booking is already converted.');

  const car = await Car.findById(carId);
  if (!car) throw new ApiError(400, 'Select the car that was launched for this customer.');
  if (car.availabilityStatus !== 'Available') throw new ApiError(400, 'Selected car is not marked available.');

  const rentalDays = calculateRentalDays(pickupDate, returnDate);
  if (rentalDays < 1) throw new ApiError(400, 'Return date must be after pickup date.');

  let pricePerDay = car.rentalPricePerDay;
  let variant = null;
  if (variantId) {
    variant = await CarVariant.findOne({ _id: variantId, car: car._id });
    if (!variant) throw new ApiError(400, 'Invalid variant for the selected car.');
    pricePerDay = variant.pricePerDay;
  }

  const booking = await Booking.create({
    bookingId: generateReference('ICB'),
    user: preBooking.user._id,
    car: car._id,
    variant: variant ? variant._id : undefined,
    pickupDate,
    returnDate,
    pickupTime: pickupTime || '10:00',
    pickupLocation: pickupLocation || `${preBooking.city}, ${preBooking.state}`,
    dropLocation: dropLocation || `${preBooking.city}, ${preBooking.state}`,
    customerName: preBooking.user.name,
    mobile: preBooking.mobile,
    drivingLicence: preBooking.user.drivingLicence || 'PENDING',
    rentalDays,
    pricePerDay,
    rentalCharges: pricePerDay * rentalDays,
    securityDeposit: car.securityDeposit,
    additionalCharges: 0,
    totalAmount: pricePerDay * rentalDays + car.securityDeposit,
    status: 'Pending',
    paymentStatus: 'Unpaid',
    convertedFrom: preBooking._id,
  });

  preBooking.status = 'Converted';
  preBooking.booking = booking._id;
  await preBooking.save();

  await createNotification({
    user: preBooking.user._id,
    title: 'Pre-booking converted to booking',
    message: `Great news! Your pre-booking ${preBooking.preBookingId} is now booking ${booking.bookingId}. Please review and confirm.`,
    type: 'booking',
    link: `/user/bookings/${booking._id}`,
  });

  await logActivity({
    req,
    action: 'PREBOOKING_CONVERTED',
    description: `Pre-booking ${preBooking.preBookingId} converted to booking ${booking.bookingId}.`,
    entity: 'PreBooking',
    entityId: preBooking._id,
  });

  res.status(201).json({ success: true, message: 'Pre-booking converted to a booking request.', booking });
});

/** GET /api/pre-bookings/upcoming/:id/customers */
const getUpcomingCustomers = asyncHandler(async (req, res) => {
  const upcomingCar = await UpcomingCar.findById(req.params.id).populate('brand', 'name');
  if (!upcomingCar) throw new ApiError(404, 'Upcoming car not found.');

  const customers = await populatePreBooking(PreBooking.find({ upcomingCar: upcomingCar._id })).sort({ createdAt: -1 });
  res.json({ success: true, upcomingCar, count: customers.length, customers });
});

/** PUT /api/pre-bookings/:id/cancel */
const cancelMyPreBooking = asyncHandler(async (req, res) => {
  const preBooking = await PreBooking.findById(req.params.id);
  if (!preBooking) throw new ApiError(404, 'Pre-booking not found.');
  if (String(preBooking.user) !== String(req.user._id)) throw new ApiError(403, 'You cannot modify this pre-booking.');
  if (!['Pending', 'Approved'].includes(preBooking.status)) throw new ApiError(400, 'This pre-booking can no longer be cancelled.');

  preBooking.status = 'Cancelled';
  preBooking.adminNote = req.body.reason || 'Cancelled by customer';
  await preBooking.save();

  await logActivity({
    action: 'PREBOOKING_CANCELLED_BY_USER',
    description: `Customer cancelled pre-booking ${preBooking.preBookingId}.`,
    entity: 'PreBooking',
    entityId: preBooking._id,
    role: 'user',
    actor: req.user._id,
    actorModel: 'User',
    actorName: req.user.name,
  });

  res.json({ success: true, message: 'Pre-booking cancelled.', preBooking });
});

module.exports = {
  createPreBooking,
  getMyPreBookings,
  getPreBookings,
  updatePreBookingStatus,
  convertPreBooking,
  getUpcomingCustomers,
  cancelMyPreBooking,
};
