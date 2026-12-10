const mongoose = require('mongoose');
const UpcomingCar = require('../models/UpcomingCar');
const CarBrand = require('../models/CarBrand');
const PreBooking = require('../models/PreBooking');
const { asyncHandler, ApiError, logActivity, escapeRegex } = require('../utils/helpers');
const { fileUrls } = require('../middleware/upload');

const buildPayload = (body, files) => {
  const imageUrls = fileUrls(files);
  const payload = {
    brand: body.brand,
    modelName: body.modelName,
    variant: body.variant,
    bodyType: body.bodyType,
    expectedLaunchDate: body.expectedLaunchDate,
    expectedArrivalDate: body.expectedArrivalDate || undefined,
    expectedPrice: Number(body.expectedPrice),
    fuelType: body.fuelType,
    transmission: body.transmission,
    seatingCapacity: Number(body.seatingCapacity || 5),
    description: body.description,
    preBookingStartDate: body.preBookingStartDate || undefined,
    preBookingEndDate: body.preBookingEndDate || undefined,
    preBookingStatus: body.preBookingStatus,
    tokenAmount: Number(body.tokenAmount || 0),
  };

  if (body.specifications) {
    let specs = body.specifications;
    if (typeof specs === 'string') {
      try {
        specs = JSON.parse(specs);
      } catch (error) {
        specs = { engine: specs };
      }
    }
    payload.specifications = specs;
  }

  let images = [];
  if (Array.isArray(body.images)) images = body.images.filter(Boolean);
  else if (typeof body.images === 'string' && body.images.trim()) {
    try {
      const parsed = JSON.parse(body.images);
      images = Array.isArray(parsed) ? parsed : [body.images];
    } catch (error) {
      images = [body.images];
    }
  }
  const allImages = [...images, ...imageUrls];
  payload.images = allImages;
  payload.image = allImages[0] || body.image || '';

  return payload;
};

/** GET /api/upcoming-cars */
const getUpcomingCars = asyncHandler(async (req, res) => {
  const filter = { isActive: true };
  if (req.query.status) filter.preBookingStatus = req.query.status;
  if (req.query.brand && mongoose.Types.ObjectId.isValid(req.query.brand)) filter.brand = req.query.brand;
  if (req.query.q) filter.modelName = { $regex: escapeRegex(req.query.q), $options: 'i' };
  if (req.query.all === 'true') delete filter.isActive;

  const cars = await UpcomingCar.find(filter).populate('brand', 'name slug logo').sort({ expectedLaunchDate: 1 });

  // A model can be flagged "Open" while its booking window has not started yet.
  // Expose the effective state so the UI never offers a dead pre-book button.
  const now = new Date();
  const withState = cars.map((car) => {
    const startsOk = !car.preBookingStartDate || now >= new Date(car.preBookingStartDate);
    const endsOk = !car.preBookingEndDate || now <= new Date(car.preBookingEndDate);
    return { ...car.toObject(), isPreBookingLive: car.preBookingStatus === 'Open' && startsOk && endsOk };
  });

  res.json({ success: true, count: withState.length, cars: withState });
});

/** GET /api/upcoming-cars/:id */
const getUpcomingCar = asyncHandler(async (req, res) => {
  const car = await UpcomingCar.findById(req.params.id).populate('brand', 'name slug logo');
  if (!car) throw new ApiError(404, 'Upcoming car not found.');
  const requests = await PreBooking.countDocuments({ upcomingCar: car._id, status: { $ne: 'Cancelled' } });
  const now = new Date();
  const isPreBookingLive =
    car.preBookingStatus === 'Open' &&
    (!car.preBookingStartDate || now >= new Date(car.preBookingStartDate)) &&
    (!car.preBookingEndDate || now <= new Date(car.preBookingEndDate));
  res.json({ success: true, car: { ...car.toObject(), requestCount: requests, isPreBookingLive } });
});

/** POST /api/upcoming-cars */
const createUpcomingCar = asyncHandler(async (req, res) => {
  const payload = buildPayload(req.body, req.files);
  const brand = await CarBrand.findById(payload.brand);
  if (!brand) throw new ApiError(400, 'Selected brand does not exist.');

  const exists = await UpcomingCar.findOne({ brand: payload.brand, modelName: new RegExp(`^${escapeRegex(payload.modelName)}$`, 'i') });
  if (exists) throw new ApiError(409, 'This upcoming model already exists for the selected brand.');

  const car = await UpcomingCar.create(payload);
  await logActivity({ req, action: 'UPCOMING_CAR_CREATED', description: `Upcoming car ${brand.name} ${car.modelName} added.`, entity: 'UpcomingCar', entityId: car._id });
  res.status(201).json({ success: true, message: 'Upcoming car added successfully.', car });
});

/** PUT /api/upcoming-cars/:id */
const updateUpcomingCar = asyncHandler(async (req, res) => {
  const car = await UpcomingCar.findById(req.params.id);
  if (!car) throw new ApiError(404, 'Upcoming car not found.');

  const payload = buildPayload({ ...car.toObject(), ...req.body }, req.files);
  if (!payload.images.length) {
    payload.images = car.images;
    payload.image = car.image;
  }
  Object.assign(car, payload);
  await car.save();

  await logActivity({ req, action: 'UPCOMING_CAR_UPDATED', description: `Upcoming car ${car.modelName} updated.`, entity: 'UpcomingCar', entityId: car._id });
  res.json({ success: true, message: 'Upcoming car updated successfully.', car });
});

/** PATCH /api/upcoming-cars/:id/prebooking-status */
const updatePreBookingStatus = asyncHandler(async (req, res) => {
  const { preBookingStatus, preBookingStartDate, preBookingEndDate, expectedLaunchDate } = req.body;
  const car = await UpcomingCar.findById(req.params.id);
  if (!car) throw new ApiError(404, 'Upcoming car not found.');

  if (preBookingStatus) car.preBookingStatus = preBookingStatus;
  if (preBookingStartDate) car.preBookingStartDate = preBookingStartDate;
  if (preBookingEndDate) car.preBookingEndDate = preBookingEndDate;
  if (expectedLaunchDate) car.expectedLaunchDate = expectedLaunchDate;
  await car.save();

  await logActivity({
    req,
    action: 'UPCOMING_CAR_PREBOOKING_STATUS',
    description: `Pre-booking for ${car.modelName} set to ${car.preBookingStatus}.`,
    entity: 'UpcomingCar',
    entityId: car._id,
  });
  res.json({ success: true, message: `Pre-booking ${car.preBookingStatus.toLowerCase()}.`, car });
});

/** DELETE /api/upcoming-cars/:id */
const deleteUpcomingCar = asyncHandler(async (req, res) => {
  const car = await UpcomingCar.findById(req.params.id);
  if (!car) throw new ApiError(404, 'Upcoming car not found.');

  const requests = await PreBooking.countDocuments({ upcomingCar: car._id, status: { $in: ['Pending', 'Approved'] } });
  if (requests > 0) throw new ApiError(400, `This model has ${requests} active pre-booking request(s). Close or resolve them first.`);

  await car.deleteOne();
  await logActivity({ req, action: 'UPCOMING_CAR_DELETED', description: `Upcoming car ${car.modelName} deleted.`, entity: 'UpcomingCar', entityId: car._id });
  res.json({ success: true, message: 'Upcoming car deleted successfully.' });
});

module.exports = { getUpcomingCars, getUpcomingCar, createUpcomingCar, updateUpcomingCar, updatePreBookingStatus, deleteUpcomingCar };
