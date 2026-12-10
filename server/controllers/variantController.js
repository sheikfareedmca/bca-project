const Car = require('../models/Car');
const CarVariant = require('../models/CarVariant');
const Booking = require('../models/Booking');
const { asyncHandler, ApiError, logActivity } = require('../utils/helpers');

/** GET /api/variants?car=<id> */
const getVariants = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.car) filter.car = req.query.car;
  if (req.query.active === 'true') filter.isActive = true;

  const variants = await CarVariant.find(filter).populate('car', 'modelName brand').sort({ createdAt: -1 });
  res.json({ success: true, count: variants.length, variants });
});

/** POST /api/variants */
const createVariant = asyncHandler(async (req, res) => {
  const car = await Car.findById(req.body.car);
  if (!car) throw new ApiError(400, 'Selected car does not exist.');

  const exists = await CarVariant.findOne({ car: car._id, name: new RegExp(`^${req.body.name}$`, 'i') });
  if (exists) throw new ApiError(409, 'This variant already exists for the selected car.');

  const variant = await CarVariant.create({
    car: car._id,
    name: req.body.name,
    fuelType: req.body.fuelType || car.fuelType,
    transmission: req.body.transmission || car.transmission,
    seatingCapacity: Number(req.body.seatingCapacity) || car.seatingCapacity,
    pricePerDay: Number(req.body.pricePerDay) || car.rentalPricePerDay,
    securityDeposit: Number(req.body.securityDeposit) || 0,
    features: Array.isArray(req.body.features) ? req.body.features : [],
    isActive: req.body.isActive !== false,
  });

  await logActivity({ req, action: 'VARIANT_CREATED', description: `Variant ${variant.name} added to ${car.modelName}.`, entity: 'CarVariant', entityId: variant._id });
  res.status(201).json({ success: true, message: 'Variant created successfully.', variant });
});

/** PUT /api/variants/:id */
const updateVariant = asyncHandler(async (req, res) => {
  const variant = await CarVariant.findById(req.params.id);
  if (!variant) throw new ApiError(404, 'Variant not found.');

  const fields = ['name', 'fuelType', 'transmission', 'seatingCapacity', 'pricePerDay', 'securityDeposit', 'features', 'isActive'];
  fields.forEach((field) => {
    if (req.body[field] !== undefined) variant[field] = req.body[field];
  });

  await variant.save();
  await logActivity({ req, action: 'VARIANT_UPDATED', description: `Variant ${variant.name} updated.`, entity: 'CarVariant', entityId: variant._id });
  res.json({ success: true, message: 'Variant updated successfully.', variant });
});

/** DELETE /api/variants/:id */
const deleteVariant = asyncHandler(async (req, res) => {
  const variant = await CarVariant.findById(req.params.id);
  if (!variant) throw new ApiError(404, 'Variant not found.');

  const bookings = await Booking.countDocuments({ variant: variant._id, status: { $in: ['Pending', 'Approved', 'Confirmed', 'Active'] } });
  if (bookings > 0) throw new ApiError(400, 'This variant is used by active bookings and cannot be deleted. Deactivate it instead.');

  await variant.deleteOne();
  await logActivity({ req, action: 'VARIANT_DELETED', description: `Variant ${variant.name} deleted.`, entity: 'CarVariant', entityId: variant._id });
  res.json({ success: true, message: 'Variant deleted successfully.' });
});

module.exports = { getVariants, createVariant, updateVariant, deleteVariant };
