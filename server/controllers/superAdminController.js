const mongoose = require('mongoose');
const User = require('../models/User');
const Admin = require('../models/Admin');
const SuperAdmin = require('../models/SuperAdmin');
const Car = require('../models/Car');
const CarBrand = require('../models/CarBrand');
const UpcomingCar = require('../models/UpcomingCar');
const Booking = require('../models/Booking');
const PreBooking = require('../models/PreBooking');
const Payment = require('../models/Payment');
const ActivityLog = require('../models/ActivityLog');
const SystemSetting = require('../models/SystemSetting');
const Showroom = require('../models/Showroom');
const { asyncHandler, ApiError, logActivity, createNotification, escapeRegex } = require('../utils/helpers');
const { buildReport } = require('../services/reportService');

/** GET /api/superadmin/dashboard */
const getDashboard = asyncHandler(async (req, res) => {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [
    totalUsers,
    totalAdmins,
    totalCars,
    availableCars,
    upcomingCars,
    totalBookings,
    totalPreBookings,
    pendingBookings,
    pendingPreBookings,
    revenueAgg,
    monthRevenueAgg,
    recentActivities,
    bookingsByAdmin,
    topBrands,
    newUsers,
  ] = await Promise.all([
    User.countDocuments(),
    Admin.countDocuments(),
    Car.countDocuments(),
    Car.countDocuments({ availabilityStatus: 'Available', status: 'current' }),
    UpcomingCar.countDocuments({ isActive: true }),
    Booking.countDocuments(),
    PreBooking.countDocuments({ status: { $ne: 'Cancelled' } }),
    Booking.countDocuments({ status: 'Pending' }),
    PreBooking.countDocuments({ status: 'Pending' }),
    Payment.aggregate([{ $match: { status: 'Paid' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Payment.aggregate([{ $match: { status: 'Paid', paymentDate: { $gte: startOfMonth } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    ActivityLog.find().sort({ createdAt: -1 }).limit(10),
    Booking.aggregate([
      { $match: { approvedBy: { $exists: true } } },
      { $group: { _id: '$approvedBy', approvals: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
      { $lookup: { from: 'admins', localField: '_id', foreignField: '_id', as: 'admin' } },
      { $unwind: { path: '$admin', preserveNullAndEmptyArrays: true } },
      { $project: { _id: 0, adminId: '$_id', name: { $ifNull: ['$admin.name', 'Super Admin'] }, approvals: 1, revenue: 1 } },
      { $sort: { approvals: -1 } },
      { $limit: 6 },
    ]),
    Booking.aggregate([
      { $lookup: { from: 'cars', localField: 'car', foreignField: '_id', as: 'car' } },
      { $unwind: '$car' },
      { $group: { _id: '$car.brand', bookings: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
      { $sort: { bookings: -1 } },
      { $limit: 6 },
      { $lookup: { from: 'carbrands', localField: '_id', foreignField: '_id', as: 'brand' } },
      { $unwind: { path: '$brand', preserveNullAndEmptyArrays: true } },
      { $project: { _id: 0, name: { $ifNull: ['$brand.name', 'Unknown'] }, bookings: 1, revenue: 1 } },
    ]),
    User.countDocuments({ createdAt: { $gte: startOfMonth } }),
  ]);

  const bookingsByStatus = await Booking.aggregate([{ $group: { _id: '$status', value: { $sum: 1 } } }]);
  const paymentsByMethod = await Payment.aggregate([{ $match: { status: 'Paid' } }, { $group: { _id: '$method', value: { $sum: '$amount' } } }]);

  const revenueSeries = await Payment.aggregate([
    { $match: { status: 'Paid' } },
    { $group: { _id: { year: { $year: '$paymentDate' }, month: { $month: '$paymentDate' } }, revenue: { $sum: '$amount' } } },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
    { $limit: 12 },
  ]);

  res.json({
    success: true,
    stats: {
      totalUsers,
      totalAdmins,
      totalCars,
      availableCars,
      upcomingCars,
      totalBookings,
      totalPreBookings,
      pendingBookings,
      pendingPreBookings,
      pendingApprovals: pendingBookings + pendingPreBookings,
      newUsersThisMonth: newUsers,
      totalRevenue: revenueAgg[0] ? revenueAgg[0].total : 0,
      monthlyRevenue: monthRevenueAgg[0] ? monthRevenueAgg[0].total : 0,
    },
    charts: {
      bookingsByStatus: bookingsByStatus.map((item) => ({ label: item._id, value: item.value })),
      revenueByMethod: paymentsByMethod.map((item) => ({ label: item._id, value: item.value })),
      revenueSeries: revenueSeries.map((item) => ({ label: `${String(item._id.month).padStart(2, '0')}/${String(item._id.year).slice(2)}`, revenue: item.revenue })),
      bookingsByAdmin,
      topBrands,
    },
    recentActivities,
  });
});

/** GET /api/superadmin/users */
const getUsers = asyncHandler(async (req, res) => {
  const { q, status, page = 1, limit = 12 } = req.query;
  const filter = {};
  if (q) {
    const regex = { $regex: escapeRegex(q), $options: 'i' };
    filter.$or = [{ name: regex }, { email: regex }, { mobile: regex }, { city: regex }];
  }
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;
  if (status === 'blocked') filter.isBlocked = true;

  const pageNumber = Math.max(1, Number(page));
  const pageSize = Math.min(100, Math.max(1, Number(limit)));

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((pageNumber - 1) * pageSize).limit(pageSize),
    User.countDocuments(filter),
  ]);

  const counts = await Booking.aggregate([{ $group: { _id: '$user', bookings: { $sum: 1 } } }]);
  const map = counts.reduce((acc, item) => ({ ...acc, [String(item._id)]: item.bookings }), {});

  res.json({
    success: true,
    total,
    page: pageNumber,
    pages: Math.ceil(total / pageSize) || 0,
    users: users.map((user) => ({ ...user.toObject(), totalBookings: map[String(user._id)] || 0 })),
  });
});

/** POST /api/superadmin/users */
const createUser = asyncHandler(async (req, res) => {
  const { name, email, mobile, password, state, city, address, isActive } = req.body;
  const exists = await User.findOne({ email: String(email).toLowerCase() });
  if (exists) throw new ApiError(409, 'A user with this email already exists.');

  const user = await User.create({
    name,
    email,
    mobile,
    password: password || 'User@123',
    state,
    city,
    address,
    isActive: isActive !== false,
  });

  await logActivity({ req, action: 'USER_CREATED_BY_SUPERADMIN', description: `Super admin created user ${user.email}.`, entity: 'User', entityId: user._id });
  res.status(201).json({ success: true, message: 'User created successfully.', user });
});

/** PUT /api/superadmin/users/:id */
const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.');

  ['name', 'mobile', 'state', 'city', 'address', 'isActive', 'isBlocked', 'drivingLicence'].forEach((field) => {
    if (req.body[field] !== undefined) user[field] = req.body[field];
  });
  if (req.body.email && req.body.email !== user.email) {
    const clash = await User.findOne({ email: req.body.email.toLowerCase(), _id: { $ne: user._id } });
    if (clash) throw new ApiError(409, 'Another user already uses this email.');
    user.email = req.body.email;
  }
  if (req.body.password) {
    if (String(req.body.password).length < 6) throw new ApiError(400, 'Password must be at least 6 characters.');
    user.password = req.body.password;
  }

  await user.save();
  await logActivity({ req, action: 'USER_UPDATED_BY_SUPERADMIN', description: `Super admin updated user ${user.email}.`, entity: 'User', entityId: user._id });
  res.json({ success: true, message: 'User updated successfully.', user });
});

/** PUT /api/superadmin/users/:id/status */
const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.');
  if (req.body.isActive !== undefined) user.isActive = Boolean(req.body.isActive);
  if (req.body.isBlocked !== undefined) user.isBlocked = Boolean(req.body.isBlocked);
  await user.save();

  const state = user.isBlocked ? 'blocked' : user.isActive ? 'activated' : 'deactivated';
  await logActivity({
    req,
    action: user.isActive && !user.isBlocked ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
    description: `Super admin ${state} user ${user.email}.`,
    entity: 'User',
    entityId: user._id,
  });

  res.json({ success: true, message: `User ${state}.`, user });
});

/** DELETE /api/superadmin/users/:id */
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.');

  // Never orphan financial records: a customer with any booking history must
  // be deactivated instead of deleted.
  const bookingHistory = await Booking.countDocuments({ user: user._id });
  if (bookingHistory > 0) {
    throw new ApiError(
      400,
      `This customer has ${bookingHistory} booking record(s) and cannot be deleted without losing history. Deactivate the account instead.`
    );
  }

  await user.deleteOne();
  await logActivity({ req, action: 'USER_DELETED', description: `Super admin deleted user ${user.email}.`, entity: 'User', entityId: user._id });
  res.json({ success: true, message: 'User deleted successfully.' });
});

/** GET /api/superadmin/admins */
const getAdmins = asyncHandler(async (req, res) => {
  const admins = await Admin.find().sort({ createdAt: -1 }).populate('showroom', 'name city state slug');
  const activity = await ActivityLog.aggregate([
    { $match: { role: 'admin' } },
    { $group: { _id: '$actor', actions: { $sum: 1 }, lastActive: { $max: '$createdAt' } } },
  ]);
  const map = activity.reduce((acc, item) => ({ ...acc, [String(item._id)]: item }), {});

  res.json({
    success: true,
    admins: admins.map((admin) => ({
      ...admin.toObject(),
      actions: map[String(admin._id)] ? map[String(admin._id)].actions : 0,
      lastActive: map[String(admin._id)] ? map[String(admin._id)].lastActive : admin.lastLogin,
    })),
  });
});

/** POST /api/superadmin/admins */
const createAdmin = asyncHandler(async (req, res) => {
  const { name, email, mobile, password, permissions, showroom } = req.body;
  const existingAdmin = await Admin.findOne({ email: String(email).toLowerCase() });
  const existingSuper = await SuperAdmin.findOne({ email: String(email).toLowerCase() });
  if (existingAdmin || existingSuper) throw new ApiError(409, 'An admin with this email already exists.');

  if (!password || String(password).length < 6) throw new ApiError(400, 'Password must be at least 6 characters.');

  let showroomDoc = null;
  if (showroom) {
    showroomDoc = await Showroom.findById(showroom);
    if (!showroomDoc) throw new ApiError(400, 'Select a valid showroom.');
    if (showroomDoc.owner) throw new ApiError(409, 'That showroom already has an owner account. Edit the showroom to reassign it.');
  }

  const admin = await Admin.create({
    name,
    email,
    mobile,
    password,
    permissions: Array.isArray(permissions) && permissions.length ? permissions : undefined,
    showroom: showroomDoc ? showroomDoc._id : undefined,
    createdBy: req.user._id,
  });

  if (showroomDoc) {
    showroomDoc.owner = admin._id;
    await showroomDoc.save();
  }

  await logActivity({
    req,
    action: 'ADMIN_CREATED',
    description: `Super admin created admin ${admin.email}${showroomDoc ? ` for showroom ${showroomDoc.name}` : ''}.`,
    entity: 'Admin',
    entityId: admin._id,
  });
  res.status(201).json({ success: true, message: 'Admin account created successfully.', admin });
});

/** PUT /api/superadmin/admins/:id */
const updateAdmin = asyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.params.id);
  if (!admin) throw new ApiError(404, 'Admin not found.');

  ['name', 'mobile', 'permissions', 'isActive'].forEach((field) => {
    if (req.body[field] !== undefined) admin[field] = req.body[field];
  });

  if (req.body.showroom !== undefined) {
    const nextShowroomId = req.body.showroom || null;
    const previousId = admin.showroom ? String(admin.showroom) : null;

    if (previousId && previousId !== (nextShowroomId || '')) {
      await Showroom.updateOne({ _id: previousId, owner: admin._id }, { $unset: { owner: '' } });
      admin.showroom = undefined;
    }

    if (nextShowroomId) {
      const showroomDoc = await Showroom.findById(nextShowroomId);
      if (!showroomDoc) throw new ApiError(400, 'Select a valid showroom.');
      await Admin.updateMany({ showroom: showroomDoc._id, _id: { $ne: admin._id } }, { $unset: { showroom: '' } });
      showroomDoc.owner = admin._id;
      await showroomDoc.save();
      admin.showroom = showroomDoc._id;
    }
  }

  if (req.body.email && req.body.email !== admin.email) {
    const clash = await Admin.findOne({ email: req.body.email.toLowerCase(), _id: { $ne: admin._id } });
    if (clash) throw new ApiError(409, 'Another admin already uses this email.');
    admin.email = req.body.email;
  }

  await admin.save();
  await logActivity({ req, action: 'ADMIN_UPDATED', description: `Admin ${admin.email} updated.`, entity: 'Admin', entityId: admin._id });
  res.json({ success: true, message: 'Admin updated successfully.', admin });
});

/** PUT /api/superadmin/admins/:id/reset-password */
const resetAdminPassword = asyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.params.id);
  if (!admin) throw new ApiError(404, 'Admin not found.');
  if (!req.body.password || String(req.body.password).length < 6) throw new ApiError(400, 'Password must be at least 6 characters.');

  admin.password = req.body.password;
  await admin.save();
  await logActivity({ req, action: 'ADMIN_PASSWORD_RESET', description: `Password reset for admin ${admin.email}.`, entity: 'Admin', entityId: admin._id });
  res.json({ success: true, message: 'Admin password reset successfully.' });
});

/** DELETE /api/superadmin/admins/:id */
const deleteAdmin = asyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.params.id);
  if (!admin) throw new ApiError(404, 'Admin not found.');

  const handled = await Booking.countDocuments({ approvedBy: admin._id });
  if (handled > 0) throw new ApiError(400, 'This admin has handled bookings and cannot be deleted. Deactivate the account instead.');

  await admin.deleteOne();
  await logActivity({ req, action: 'ADMIN_DELETED', description: `Admin ${admin.email} deleted.`, entity: 'Admin', entityId: admin._id });
  res.json({ success: true, message: 'Admin deleted successfully.' });
});

/** GET /api/superadmin/reports */
const getReports = asyncHandler(async (req, res) => {
  const report = await buildReport({ type: req.query.type || 'revenue', from: req.query.from, to: req.query.to, days: req.query.days });
  res.json({ success: true, report });
});

/** GET /api/superadmin/activity-logs */
const getActivityLogs = asyncHandler(async (req, res) => {
  const { q, role, action, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (action) filter.action = action;
  if (q) {
    const regex = { $regex: escapeRegex(q), $options: 'i' };
    filter.$or = [{ actorName: regex }, { description: regex }, { action: regex }, { entity: regex }];
  }

  const pageNumber = Math.max(1, Number(page));
  const pageSize = Math.min(100, Math.max(1, Number(limit)));

  const [logs, total] = await Promise.all([
    ActivityLog.find(filter).sort({ createdAt: -1 }).skip((pageNumber - 1) * pageSize).limit(pageSize),
    ActivityLog.countDocuments(filter),
  ]);

  res.json({ success: true, total, page: pageNumber, pages: Math.ceil(total / pageSize) || 0, logs });
});

/** GET /api/superadmin/settings */
const getSettings = asyncHandler(async (req, res) => {
  const settings = await SystemSetting.getSettings();
  res.json({ success: true, settings });
});

/** PUT /api/superadmin/settings */
const updateSettings = asyncHandler(async (req, res) => {
  const settings = await SystemSetting.getSettings();
  const editable = [
    'siteName',
    'tagline',
    'logo',
    'contactEmail',
    'contactPhone',
    'address',
    'bookingPolicies',
    'cancellationPolicies',
    'securityDeposit',
    'rentalPricing',
    'notifications',
    'social',
  ];

  editable.forEach((field) => {
    if (req.body[field] !== undefined) settings[field] = req.body[field];
  });

  await settings.save();
  await logActivity({ req, action: 'SETTINGS_UPDATED', description: 'System settings updated.', entity: 'SystemSetting' });
  res.json({ success: true, message: 'Settings saved successfully.', settings });
});

/** GET /api/superadmin/overview — compact data for management screens */
const getOverview = asyncHandler(async (req, res) => {
  const [brands, models, variants, users, admins] = await Promise.all([
    CarBrand.countDocuments(),
    Car.countDocuments(),
    mongoose.model('CarVariant').countDocuments(),
    User.countDocuments(),
    Admin.countDocuments(),
  ]);
  res.json({ success: true, overview: { brands, models, variants, users, admins } });
});

module.exports = {
  getDashboard,
  getUsers,
  createUser,
  updateUser,
  updateUserStatus,
  deleteUser,
  getAdmins,
  createAdmin,
  updateAdmin,
  resetAdminPassword,
  deleteAdmin,
  getReports,
  getActivityLogs,
  getSettings,
  updateSettings,
  getOverview,
};
