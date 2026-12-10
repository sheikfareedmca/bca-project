const mongoose = require('mongoose');
const Car = require('../models/Car');
const CarBrand = require('../models/CarBrand');
const CarVariant = require('../models/CarVariant');
const { asyncHandler, ApiError, logActivity, escapeRegex } = require('../utils/helpers');
const { fileUrls } = require('../middleware/upload');
const { estimateExShowroomPrice } = require('../utils/salePricing');

const normaliseArray = (value) => {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  if (typeof value === 'string' && value.trim()) {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

const normaliseImages = (body, files) => {
  const uploaded = fileUrls(files);
  let images = [];
  if (Array.isArray(body.images)) images = body.images.filter(Boolean);
  else if (typeof body.images === 'string' && body.images.trim()) {
    try {
      const parsed = JSON.parse(body.images);
      images = Array.isArray(parsed) ? parsed : [body.images];
    } catch (error) {
      images = body.images.split(',').map((item) => item.trim()).filter(Boolean);
    }
  }
  return [...images, ...uploaded];
};

const buildCarPayload = (body, files) => ({
  brand: body.brand,
  modelName: body.modelName,
  bodyType: body.bodyType,
  fuelType: body.fuelType,
  transmission: body.transmission,
  seatingCapacity: Number(body.seatingCapacity),
  manufacturingYear: Number(body.manufacturingYear),
  engineCapacity: body.engineCapacity,
  mileage: body.mileage,
  power: body.power,
  torque: body.torque,
  features: normaliseArray(body.features),
  images: normaliseImages(body, files),
  rentalPricePerDay: Number(body.rentalPricePerDay),
  exShowroomPrice: body.exShowroomPrice === '' || body.exShowroomPrice === undefined ? undefined : Number(body.exShowroomPrice),
  isForSale: body.isForSale === undefined ? true : body.isForSale === true || body.isForSale === 'true',
  colors: normaliseArray(body.colors),
  securityDeposit: Number(body.securityDeposit || 0),
  availabilityStatus: body.availabilityStatus || 'Available',
  status: body.status || 'current',
  description: body.description,
  isFeatured: body.isFeatured === true || body.isFeatured === 'true',
  rating: body.rating !== undefined ? Number(body.rating) : 4.5,
});

/** GET /api/cars — public catalogue with search, filters, sorting, pagination */
const getCars = asyncHandler(async (req, res) => {
  const {
    q,
    brand,
    bodyType,
    fuelType,
    transmission,
    minPrice,
    maxPrice,
    seats,
    year,
    status,
    availability,
    sort = 'newest',
    featured,
    page = 1,
    limit = 9,
    includeDiscontinued,
    minBudget,
    maxBudget,
    forSale,
  } = req.query;

  const filter = {};
  const pageNumber = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(48, Math.max(1, Number(limit) || 9));

  if (q) {
    const regex = { $regex: escapeRegex(q.trim()), $options: 'i' };
    const brandIds = await CarBrand.find({ name: regex }).select('_id');
    filter.$or = [{ modelName: regex }, { description: regex }, { features: regex }, { brand: { $in: brandIds.map((item) => item._id) } }];
  }

  if (brand) {
    if (mongoose.Types.ObjectId.isValid(brand)) filter.brand = brand;
    else {
      const brandDoc = await CarBrand.findOne({ $or: [{ slug: brand.toLowerCase() }, { name: new RegExp(`^${escapeRegex(brand)}$`, 'i') }] });
      if (!brandDoc) return res.json({ success: true, count: 0, total: 0, page: pageNumber, pages: 0, cars: [] });
      filter.brand = brandDoc._id;
    }
  }

  if (bodyType) filter.bodyType = bodyType;
  if (fuelType) filter.fuelType = fuelType;
  if (transmission) filter.transmission = transmission;
  if (seats) filter.seatingCapacity = Number(seats);
  if (year) filter.manufacturingYear = Number(year);
  if (availability) filter.availabilityStatus = availability;
  if (featured === 'true') filter.isFeatured = true;
  if (minPrice || maxPrice) {
    filter.rentalPricePerDay = {};
    if (minPrice) filter.rentalPricePerDay.$gte = Number(minPrice);
    if (maxPrice) filter.rentalPricePerDay.$lte = Number(maxPrice);
  }

  if (minBudget || maxBudget) {
    filter.exShowroomPrice = {};
    if (minBudget) filter.exShowroomPrice.$gte = Number(minBudget);
    if (maxBudget) filter.exShowroomPrice.$lte = Number(maxBudget);
  }
  if (forSale === 'true') filter.isForSale = true;

  if (status) filter.status = status;
  else if (includeDiscontinued !== 'true') filter.status = { $ne: 'discontinued' };

  const sortMap = {
    newest: { createdAt: -1 },
    'price-asc': { rentalPricePerDay: 1 },
    'price-desc': { rentalPricePerDay: -1 },
    rating: { rating: -1 },
    popular: { totalBookings: -1 },
    name: { modelName: 1 },
    'budget-asc': { exShowroomPrice: 1 },
    'budget-desc': { exShowroomPrice: -1 },
  };

  const [total, cars] = await Promise.all([
    Car.countDocuments(filter),
    Car.find(filter)
      .populate('brand', 'name slug logo country officialWebsite')
      .sort(sortMap[sort] || sortMap.newest)
      .skip((pageNumber - 1) * pageSize)
      .limit(pageSize),
  ]);

  res.json({
    success: true,
    count: cars.length,
    total,
    page: pageNumber,
    pages: Math.ceil(total / pageSize) || 0,
    cars,
  });
});

/** GET /api/cars/meta */
const getCarMeta = asyncHandler(async (req, res) => {
  const [brands, bodyTypes, fuels, transmissions, priceRange, seats, years] = await Promise.all([
    CarBrand.find({ isActive: true }).sort({ name: 1 }).select('name slug'),
    Car.distinct('bodyType'),
    Car.distinct('fuelType'),
    Car.distinct('transmission'),
    Car.aggregate([{ $group: { _id: null, min: { $min: '$rentalPricePerDay' }, max: { $max: '$rentalPricePerDay' } } }]),
    Car.distinct('seatingCapacity'),
    Car.distinct('manufacturingYear'),
  ]);

  const budgetRange = await Car.aggregate([
    { $match: { status: 'current', isForSale: { $ne: false } } },
    { $group: { _id: null, min: { $min: '$exShowroomPrice' }, max: { $max: '$exShowroomPrice' } } },
  ]);

  res.json({
    success: true,
    meta: {
      brands,
      bodyTypes,
      fuelTypes: fuels,
      transmissions,
      seating: seats.sort((a, b) => a - b),
      years: years.sort((a, b) => b - a),
      priceRange: priceRange[0] ? { min: priceRange[0].min, max: priceRange[0].max } : { min: 0, max: 0 },
      budgetRange: budgetRange[0] ? { min: budgetRange[0].min, max: budgetRange[0].max } : { min: 0, max: 0 },
    },
  });
});

/** GET /api/cars/:id */
const getCarById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) throw new ApiError(400, 'Invalid car id.');

  const car = await Car.findById(id).populate('brand', 'name slug logo country description officialWebsite');
  if (!car) throw new ApiError(404, 'Car not found.');

  const variants = await CarVariant.find({ car: car._id, isActive: true }).sort({ pricePerDay: 1 });
  const related = await Car.find({ brand: car.brand._id, _id: { $ne: car._id }, status: 'current' })
    .limit(3)
    .populate('brand', 'name slug');

  res.json({ success: true, car, variants, related });
});

/** POST /api/cars */
const createCar = asyncHandler(async (req, res) => {
  const payload = buildCarPayload(req.body, req.files);

  const brand = await CarBrand.findById(payload.brand);
  if (!brand) throw new ApiError(400, 'Selected brand does not exist.');

  const duplicate = await Car.findOne({ brand: payload.brand, modelName: new RegExp(`^${escapeRegex(payload.modelName)}$`, 'i') });
  if (duplicate) throw new ApiError(409, 'This model already exists under the selected brand.');

  if (!payload.images.length) throw new ApiError(400, 'Please upload at least one car image.');
  if (payload.rentalPricePerDay <= 0) throw new ApiError(400, 'Rental price must be greater than zero.');

  const car = await Car.create({ ...payload, createdBy: req.user._id });

  // Seed three sensible variants so the car is immediately bookable.
  const basePrice = car.exShowroomPrice || estimateExShowroomPrice(car.rentalPricePerDay, car.bodyType);
  await CarVariant.insertMany([
    { car: car._id, name: 'Standard', fuelType: car.fuelType, transmission: car.transmission, seatingCapacity: car.seatingCapacity, pricePerDay: car.rentalPricePerDay, exShowroomPrice: basePrice, securityDeposit: 0 },
    { car: car._id, name: 'Premium', fuelType: car.fuelType, transmission: car.transmission, seatingCapacity: car.seatingCapacity, pricePerDay: Math.round(car.rentalPricePerDay * 1.12), exShowroomPrice: Math.round((basePrice * 1.12) / 1000) * 1000, securityDeposit: 0 },
    { car: car._id, name: 'Signature', fuelType: car.fuelType, transmission: car.transmission, seatingCapacity: car.seatingCapacity, pricePerDay: Math.round(car.rentalPricePerDay * 1.28), exShowroomPrice: Math.round((basePrice * 1.28) / 1000) * 1000, securityDeposit: 0 },
  ]);

  await logActivity({ req, action: 'CAR_CREATED', description: `Car ${brand.name} ${car.modelName} added.`, entity: 'Car', entityId: car._id });
  res.status(201).json({ success: true, message: 'Car added successfully.', car });
});

/** PUT /api/cars/:id */
const updateCar = asyncHandler(async (req, res) => {
  const car = await Car.findById(req.params.id);
  if (!car) throw new ApiError(404, 'Car not found.');

  const payload = buildCarPayload({ ...car.toObject(), ...req.body }, req.files);
  if (req.body.images === undefined && (!req.files || !req.files.length)) payload.images = car.images;
  else payload.images = [...normaliseImages(req.body, req.files)];

  if (req.body.brand) {
    const brand = await CarBrand.findById(req.body.brand);
    if (!brand) throw new ApiError(400, 'Selected brand does not exist.');
  }

  const duplicate = await Car.findOne({
    brand: payload.brand,
    modelName: new RegExp(`^${escapeRegex(payload.modelName)}$`, 'i'),
    _id: { $ne: car._id },
  });
  if (duplicate) throw new ApiError(409, 'Another car already uses this brand and model name.');

  Object.assign(car, payload);
  await car.save();

  await logActivity({ req, action: 'CAR_UPDATED', description: `Car ${car.modelName} updated.`, entity: 'Car', entityId: car._id });
  res.json({ success: true, message: 'Car updated successfully.', car });
});

/** PATCH /api/cars/:id/availability */
const updateAvailability = asyncHandler(async (req, res) => {
  const { availabilityStatus, status } = req.body;
  const car = await Car.findById(req.params.id);
  if (!car) throw new ApiError(404, 'Car not found.');

  if (availabilityStatus) car.availabilityStatus = availabilityStatus;
  if (status) car.status = status;
  await car.save();

  await logActivity({
    req,
    action: 'CAR_AVAILABILITY_UPDATED',
    description: `${car.modelName} set to ${car.availabilityStatus} / ${car.status}.`,
    entity: 'Car',
    entityId: car._id,
  });
  res.json({ success: true, message: 'Availability updated.', car });
});

/** DELETE /api/cars/:id */
const deleteCar = asyncHandler(async (req, res) => {
  const Booking = require('../models/Booking');
  const car = await Car.findById(req.params.id);
  if (!car) throw new ApiError(404, 'Car not found.');

  const activeBookings = await Booking.countDocuments({
    car: car._id,
    status: { $in: ['Pending', 'Approved', 'Confirmed', 'Active'] },
  });
  if (activeBookings > 0) {
    throw new ApiError(400, `This car has ${activeBookings} active booking(s). Cancel or complete them, or mark the car discontinued instead.`);
  }

  await CarVariant.deleteMany({ car: car._id });
  await car.deleteOne();
  await logActivity({ req, action: 'CAR_DELETED', description: `Car ${car.modelName} deleted.`, entity: 'Car', entityId: car._id });
  res.json({ success: true, message: 'Car deleted successfully.' });
});

module.exports = { getCars, getCarMeta, getCarById, createCar, updateCar, updateAvailability, deleteCar };
