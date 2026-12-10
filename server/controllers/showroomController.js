const mongoose = require('mongoose');
const Showroom = require('../models/Showroom');
const Admin = require('../models/Admin');
const CarBrand = require('../models/CarBrand');
const CarOrder = require('../models/CarOrder');
const { asyncHandler, ApiError, logActivity, escapeRegex } = require('../utils/helpers');

const BRAND_FIELDS = 'name slug logo officialWebsite';
// Contact email and owner account stay out of the public directory payload.
const PUBLIC_FIELDS = 'name slug city state address pincode phone openingHours description services isVerified createdAt brand';

const withBrand = (query) => query.populate('brand', BRAND_FIELDS);

/** ObjectId of the showroom linked to a signed-in admin, or null. */
const showroomIdOf = (user) => {
  const value = user && user.showroom;
  return value ? String(value._id || value) : null;
};

const requireOwnShowroom = async (req) => {
  const id = showroomIdOf(req.user);
  if (!id) {
    throw new ApiError(403, 'This account is not linked to a showroom yet. Ask the super admin to assign one.');
  }
  const showroom = await withBrand(Showroom.findById(id));
  if (!showroom) throw new ApiError(404, 'The showroom linked to this account no longer exists.');
  return showroom;
};

const orderSummary = async (showroomId) => {
  const rows = await CarOrder.aggregate([
    { $match: { showroom: new mongoose.Types.ObjectId(showroomId) } },
    { $group: { _id: '$status', count: { $sum: 1 }, onRoad: { $sum: '$onRoadPrice' }, booking: { $sum: '$bookingAmount' } } },
  ]);

  const summary = {
    total: 0,
    Pending: 0,
    Confirmed: 0,
    Allocated: 0,
    Delivered: 0,
    Cancelled: 0,
    onRoadValue: 0,
    bookingValue: 0,
    deliveredValue: 0,
  };

  rows.forEach((row) => {
    summary[row._id] = row.count;
    summary.total += row.count;
    if (row._id !== 'Cancelled') {
      summary.onRoadValue += row.onRoad;
      summary.bookingValue += row.booking;
    }
    if (row._id === 'Delivered') summary.deliveredValue += row.onRoad;
  });

  return summary;
};

const duplicateSlug = (error) => {
  if (error && error.code === 11000) return new ApiError(409, 'A showroom with a very similar name already exists in this city. Try adding the locality to the name.');
  return error;
};

/** GET /api/showrooms — public list of partner showrooms */
const listShowrooms = asyncHandler(async (req, res) => {
  const { brand, state, city, q, limit = 60 } = req.query;
  const filter = { isActive: true };

  if (brand) {
    let brandId = null;
    if (mongoose.Types.ObjectId.isValid(brand)) {
      brandId = brand;
    } else {
      const brandDoc = await CarBrand.findOne({ slug: String(brand).toLowerCase() }).select('_id');
      brandId = brandDoc ? brandDoc._id : null;
    }
    if (!brandId) return res.json({ success: true, count: 0, showrooms: [] });
    filter.brand = brandId;
  }

  if (state) filter.state = state;
  if (city) filter.city = city;

  if (q) {
    const regex = { $regex: escapeRegex(String(q).trim()), $options: 'i' };
    filter.$or = [{ name: regex }, { city: regex }, { state: regex }, { address: regex }];
  }

  const showrooms = await withBrand(Showroom.find(filter).select(PUBLIC_FIELDS))
    .sort({ isVerified: -1, name: 1 })
    .limit(Math.min(100, Number(limit) || 60));

  res.json({ success: true, count: showrooms.length, showrooms });
});

/** GET /api/showrooms/meta — filter options for the public directory */
const getMeta = asyncHandler(async (req, res) => {
  const [states, cities] = await Promise.all([
    Showroom.distinct('state', { isActive: true }),
    Showroom.distinct('city', { isActive: true }),
  ]);

  res.json({ success: true, meta: { states: states.sort(), cities: cities.sort() } });
});

/** GET /api/showrooms/mine — the signed-in showroom owner's business data */
const getMyShowroom = asyncHandler(async (req, res) => {
  const showroom = await requireOwnShowroom(req);

  const [summary, recentOrders] = await Promise.all([
    orderSummary(showroom._id),
    CarOrder.find({ showroom: showroom._id })
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('car', 'modelName images')
      .populate('user', 'name email'),
  ]);

  res.json({
    success: true,
    showroom,
    summary,
    recentOrders,
    owner: { name: req.user.name, email: req.user.email, mobile: req.user.mobile },
  });
});

/** PUT /api/showrooms/mine — owner updates their own business profile */
const updateMyShowroom = asyncHandler(async (req, res) => {
  const showroom = await requireOwnShowroom(req);

  const editable = ['name', 'contactName', 'email', 'phone', 'address', 'city', 'state', 'pincode', 'openingHours', 'description'];
  editable.forEach((field) => {
    if (req.body[field] !== undefined) showroom[field] = req.body[field];
  });
  if (req.body.services !== undefined) {
    showroom.services = Array.isArray(req.body.services)
      ? req.body.services.map((item) => String(item).trim()).filter(Boolean).slice(0, 12)
      : [];
  }

  try {
    await showroom.save();
  } catch (error) {
    throw duplicateSlug(error);
  }

  await logActivity({
    req,
    action: 'SHOWROOM_UPDATED',
    description: `${req.user.name} updated showroom ${showroom.name} (${showroom.city}).`,
    entity: 'Showroom',
    entityId: showroom._id,
  });

  res.json({ success: true, message: 'Showroom profile saved.', showroom });
});

/** GET /api/showrooms/:idOrSlug — public showroom detail */
const getShowroom = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = mongoose.Types.ObjectId.isValid(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: String(idOrSlug).toLowerCase() };

  const showroom = await withBrand(Showroom.findOne({ ...query, isActive: true }).select(PUBLIC_FIELDS));
  if (!showroom) throw new ApiError(404, 'Showroom not found.');

  res.json({ success: true, showroom });
});

/** GET /api/showrooms/admin/all — super admin console data */
const getShowroomsForAdmin = asyncHandler(async (req, res) => {
  const [showrooms, admins, brands] = await Promise.all([
    withBrand(Showroom.find().populate('owner', 'name email')).sort({ createdAt: -1 }),
    Admin.find().select('name email showroom').sort({ name: 1 }),
    CarBrand.find({ isActive: true }).select('name slug').sort({ name: 1 }),
  ]);

  const counts = await CarOrder.aggregate([
    { $group: { _id: '$showroom', orders: { $sum: 1 }, value: { $sum: '$onRoadPrice' } } },
  ]);
  const stats = counts.reduce((acc, item) => ({ ...acc, [String(item._id)]: item }), {});

  res.json({
    success: true,
    showrooms: showrooms.map((showroom) => ({
      ...showroom.toObject(),
      orders: stats[String(showroom._id)] ? stats[String(showroom._id)].orders : 0,
      orderValue: stats[String(showroom._id)] ? stats[String(showroom._id)].value : 0,
    })),
    admins,
    brands,
  });
});

/** POST /api/showrooms — super admin creates a dealer business */
const createShowroom = asyncHandler(async (req, res) => {
  const { name, brand, city, state, owner } = req.body;

  const brandDoc = await CarBrand.findById(brand);
  if (!brandDoc) throw new ApiError(400, 'Select a valid car brand.');

  const clash = await Showroom.findOne({ brand: brandDoc._id, name: String(name).trim(), city: String(city).trim() });
  if (clash) throw new ApiError(409, 'This showroom already exists for that brand and city.');

  let ownerAccount = null;
  if (owner) {
    ownerAccount = await Admin.findById(owner);
    if (!ownerAccount) throw new ApiError(400, 'Select a valid owner account.');
    if (ownerAccount.showroom) throw new ApiError(409, 'That admin already manages a showroom. Unlink it first.');
  }

  let showroom;
  try {
    showroom = await Showroom.create({
      name,
      brand: brandDoc._id,
      city,
      state,
      owner: ownerAccount ? ownerAccount._id : undefined,
      contactName: req.body.contactName || (ownerAccount ? ownerAccount.name : ''),
      email: req.body.email || (ownerAccount ? ownerAccount.email : ''),
      phone: req.body.phone || (ownerAccount ? ownerAccount.mobile : ''),
      address: req.body.address,
      pincode: req.body.pincode,
      openingHours: req.body.openingHours,
      description: req.body.description,
      services: Array.isArray(req.body.services) ? req.body.services : undefined,
      isVerified: Boolean(req.body.isVerified),
    });
  } catch (error) {
    throw duplicateSlug(error);
  }

  if (ownerAccount) {
    ownerAccount.showroom = showroom._id;
    await ownerAccount.save({ validateBeforeSave: false });
  }

  await logActivity({
    req,
    action: 'SHOWROOM_CREATED',
    description: `Showroom ${showroom.name} (${showroom.city}) created${ownerAccount ? ` for ${ownerAccount.email}` : ''}.`,
    entity: 'Showroom',
    entityId: showroom._id,
  });

  res.status(201).json({ success: true, message: 'Showroom created successfully.', showroom });
});

/** PUT /api/showrooms/:id — super admin edits a dealer business */
const updateShowroom = asyncHandler(async (req, res) => {
  const showroom = await Showroom.findById(req.params.id);
  if (!showroom) throw new ApiError(404, 'Showroom not found.');

  if (req.body.brand) {
    const brandDoc = await CarBrand.findById(req.body.brand);
    if (!brandDoc) throw new ApiError(400, 'Select a valid car brand.');
    showroom.brand = brandDoc._id;
  }

  ['name', 'contactName', 'email', 'phone', 'address', 'city', 'state', 'pincode', 'openingHours', 'description', 'isActive', 'isVerified'].forEach((field) => {
    if (req.body[field] !== undefined) showroom[field] = req.body[field];
  });
  if (req.body.services !== undefined) {
    showroom.services = Array.isArray(req.body.services) ? req.body.services.map((item) => String(item).trim()).filter(Boolean).slice(0, 12) : [];
  }

  if (req.body.owner !== undefined) {
    const nextOwner = req.body.owner || null;
    if (!nextOwner) {
      await Admin.updateMany({ showroom: showroom._id }, { $unset: { showroom: '' } });
      showroom.owner = undefined;
    } else {
      const ownerAccount = await Admin.findById(nextOwner);
      if (!ownerAccount) throw new ApiError(400, 'Select a valid owner account.');
      if (ownerAccount.showroom && String(ownerAccount.showroom) !== String(showroom._id)) {
        throw new ApiError(409, 'That admin already manages a different showroom.');
      }
      await Admin.updateMany({ showroom: showroom._id, _id: { $ne: ownerAccount._id } }, { $unset: { showroom: '' } });
      ownerAccount.showroom = showroom._id;
      await ownerAccount.save({ validateBeforeSave: false });
      showroom.owner = ownerAccount._id;
    }
  }

  try {
    await showroom.save();
  } catch (error) {
    throw duplicateSlug(error);
  }

  await logActivity({
    req,
    action: 'SHOWROOM_UPDATED_BY_SUPERADMIN',
    description: `Super admin updated showroom ${showroom.name} (${showroom.city}).`,
    entity: 'Showroom',
    entityId: showroom._id,
  });

  res.json({ success: true, message: 'Showroom updated successfully.', showroom });
});

/** DELETE /api/showrooms/:id — super admin removes a dealer business */
const deleteShowroom = asyncHandler(async (req, res) => {
  const showroom = await Showroom.findById(req.params.id);
  if (!showroom) throw new ApiError(404, 'Showroom not found.');

  const orders = await CarOrder.countDocuments({ showroom: showroom._id });
  if (orders > 0) {
    throw new ApiError(400, `This showroom has ${orders} sales order(s) and cannot be deleted without losing history. Deactivate it instead.`);
  }

  await Admin.updateMany({ showroom: showroom._id }, { $unset: { showroom: '' } });
  await showroom.deleteOne();

  await logActivity({
    req,
    action: 'SHOWROOM_DELETED',
    description: `Super admin deleted showroom ${showroom.name} (${showroom.city}).`,
    entity: 'Showroom',
  });

  res.json({ success: true, message: 'Showroom deleted successfully.' });
});

module.exports = {
  listShowrooms,
  getMeta,
  getMyShowroom,
  updateMyShowroom,
  getShowroom,
  getShowroomsForAdmin,
  createShowroom,
  updateShowroom,
  deleteShowroom,
};
