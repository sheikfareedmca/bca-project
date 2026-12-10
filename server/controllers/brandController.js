const mongoose = require('mongoose');
const CarBrand = require('../models/CarBrand');
const Car = require('../models/Car');
const UpcomingCar = require('../models/UpcomingCar');
const { asyncHandler, ApiError, logActivity, slugify, escapeRegex } = require('../utils/helpers');

/** GET /api/brands */
const getBrands = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.active === 'true') filter.isActive = true;
  if (req.query.q) filter.name = { $regex: escapeRegex(req.query.q), $options: 'i' };

  const brands = await CarBrand.find(filter).sort({ name: 1 }).lean();
  const carCounts = await Car.aggregate([{ $group: { _id: '$brand', count: { $sum: 1 } } }]);
  const countMap = carCounts.reduce((acc, item) => ({ ...acc, [String(item._id)]: item.count }), {});

  res.json({
    success: true,
    count: brands.length,
    brands: brands.map((brand) => ({ ...brand, carCount: countMap[String(brand._id)] || 0 })),
  });
});

/** POST /api/brands */
const createBrand = asyncHandler(async (req, res) => {
  const { name, country, logo, description, isActive, officialWebsite } = req.body;
  const exists = await CarBrand.findOne({ name: new RegExp(`^${escapeRegex(name)}$`, 'i') });
  if (exists) throw new ApiError(409, 'A brand with this name already exists.');

  const brand = await CarBrand.create({ name, country, logo, description, isActive, officialWebsite, slug: slugify(name) });
  await logActivity({ req, action: 'BRAND_CREATED', description: `Brand "${brand.name}" added.`, entity: 'CarBrand', entityId: brand._id });
  res.status(201).json({ success: true, message: 'Brand created successfully.', brand });
});

/** PUT /api/brands/:id */
const updateBrand = asyncHandler(async (req, res) => {
  const brand = await CarBrand.findById(req.params.id);
  if (!brand) throw new ApiError(404, 'Brand not found.');

  const { name, country, logo, description, isActive, officialWebsite } = req.body;
  if (name && name !== brand.name) {
    const clash = await CarBrand.findOne({ name: new RegExp(`^${escapeRegex(name)}$`, 'i'), _id: { $ne: brand._id } });
    if (clash) throw new ApiError(409, 'Another brand already uses this name.');
    brand.name = name;
    brand.slug = slugify(name);
  }
  if (country !== undefined) brand.country = country;
  if (logo !== undefined) brand.logo = logo;
  if (description !== undefined) brand.description = description;
  if (officialWebsite !== undefined) brand.officialWebsite = officialWebsite;
  if (isActive !== undefined) brand.isActive = isActive;

  await brand.save();
  await logActivity({ req, action: 'BRAND_UPDATED', description: `Brand "${brand.name}" updated.`, entity: 'CarBrand', entityId: brand._id });
  res.json({ success: true, message: 'Brand updated successfully.', brand });
});

/** DELETE /api/brands/:id */
const deleteBrand = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) throw new ApiError(400, 'Invalid brand id.');

  const brand = await CarBrand.findById(req.params.id);
  if (!brand) throw new ApiError(404, 'Brand not found.');

  const [carCount, upcomingCount] = await Promise.all([
    Car.countDocuments({ brand: brand._id }),
    UpcomingCar.countDocuments({ brand: brand._id }),
  ]);

  if (carCount > 0 || upcomingCount > 0) {
    throw new ApiError(400, `This brand is referenced by ${carCount} car(s) and ${upcomingCount} upcoming car(s). Reassign or delete them first.`);
  }

  await brand.deleteOne();
  await logActivity({ req, action: 'BRAND_DELETED', description: `Brand "${brand.name}" deleted.`, entity: 'CarBrand', entityId: brand._id });
  res.json({ success: true, message: 'Brand deleted successfully.' });
});

module.exports = { getBrands, createBrand, updateBrand, deleteBrand };
