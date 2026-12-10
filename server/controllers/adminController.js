const mongoose = require('mongoose');
const Car = require('../models/Car');
const CarBrand = require('../models/CarBrand');
const UpcomingCar = require('../models/UpcomingCar');
const Booking = require('../models/Booking');
const PreBooking = require('../models/PreBooking');
const Payment = require('../models/Payment');
const User = require('../models/User');
const { asyncHandler, ApiError, logActivity, createNotification, escapeRegex } = require('../utils/helpers');
const { buildReport } = require('../services/reportService');

const DAY = 24 * 60 * 60 * 1000;

const monthlyRevenue = async (months = 6) => {
  const start = new Date();
  start.setMonth(start.getMonth() - (months - 1));
  start.setDate(1);
  start.setHours(0, 0, 0, 0);

  const rows = await Payment.aggregate([
    { $match: { status: 'Paid', paymentDate: { $gte: start } } },
    {
      $group: {
        _id: { year: { $year: '$paymentDate' }, month: { $month: '$paymentDate' } },
        revenue: { $sum: '$amount' },
        payments: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);

  const series = [];
  for (let index = 0; index < months; index += 1) {
    const cursor = new Date(start.getFullYear(), start.getMonth() + index, 1);
    const found = rows.find((row) => row._id.year === cursor.getFullYear() && row._id.month === cursor.getMonth() + 1);
    series.push({
      label: cursor.toLocaleString('en-IN', { month: 'short' }),
      revenue: found ? found.revenue : 0,
      payments: found ? found.payments : 0,
    });
  }
  return series;
};

const bookingsTrend = async (days = 7) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));

  const rows = await Booking.aggregate([
    { $match: { createdAt: { $gte: start } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: '+05:30' } }, bookings: { $sum: 1 }, amount: { $sum: '$totalAmount' } } },
    { $sort: { _id: 1 } },
  ]);

  const series = [];
  for (let index = 0; index < days; index += 1) {
    const cursor = new Date(start.getTime() + index * DAY);
    const key = new Date(cursor.getTime() - cursor.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const found = rows.find((row) => row._id === key);
    series.push({
      label: cursor.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      bookings: found ? found.bookings : 0,
      amount: found ? found.amount : 0,
    });
  }
  return series;
};

/** GET /api/admin/dashboard */
const getDashboard = asyncHandler(async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [
    totalCars,
    availableCars,
    bookedCars,
    upcomingCars,
    totalUsers,
    totalBookings,
    pendingBookings,
    preBookingRequests,
    pendingPreBookings,
    revenueAgg,
    bookingsToday,
    recentBookings,
    statusDistribution,
  ] = await Promise.all([
    Car.countDocuments(),
    Car.countDocuments({ availabilityStatus: 'Available', status: 'current' }),
    Car.countDocuments({ availabilityStatus: 'Booked' }),
    UpcomingCar.countDocuments({ isActive: true }),
    User.countDocuments(),
    Booking.countDocuments(),
    Booking.countDocuments({ status: 'Pending' }),
    PreBooking.countDocuments({ status: { $ne: 'Cancelled' } }),
    PreBooking.countDocuments({ status: 'Pending' }),
    Payment.aggregate([{ $match: { status: 'Paid' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Booking.countDocuments({ createdAt: { $gte: today } }),
    Booking.find().sort({ createdAt: -1 }).limit(6).populate('user', 'name email').populate({ path: 'car', select: 'modelName', populate: { path: 'brand', select: 'name' } }),
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);

  const [revenueSeries, trend, popularCars, topBrands] = await Promise.all([
    monthlyRevenue(6),
    bookingsTrend(7),
    Booking.aggregate([
      { $group: { _id: '$car', bookings: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
      { $sort: { bookings: -1 } },
      { $limit: 5 },
      { $lookup: { from: 'cars', localField: '_id', foreignField: '_id', as: 'car' } },
      { $unwind: '$car' },
      { $lookup: { from: 'carbrands', localField: 'car.brand', foreignField: '_id', as: 'brand' } },
      { $unwind: { path: '$brand', preserveNullAndEmptyArrays: true } },
      { $project: { _id: 0, carId: '$_id', name: { $concat: [{ $ifNull: ['$brand.name', ''] }, ' ', '$car.modelName'] }, bookings: 1, revenue: 1 } },
    ]),
    Car.aggregate([
      { $group: { _id: '$brand', cars: { $sum: 1 }, bookings: { $sum: '$totalBookings' } } },
      { $sort: { cars: -1 } },
      { $limit: 6 },
      { $lookup: { from: 'carbrands', localField: '_id', foreignField: '_id', as: 'brand' } },
      { $unwind: { path: '$brand', preserveNullAndEmptyArrays: true } },
      { $project: { _id: 0, name: { $ifNull: ['$brand.name', 'Unknown'] }, cars: 1, bookings: 1 } },
    ]),
  ]);

  res.json({
    success: true,
    stats: {
      totalCars,
      availableCars,
      bookedCars,
      upcomingCars,
      totalUsers,
      totalBookings,
      pendingBookings,
      preBookingRequests,
      pendingPreBookings,
      bookingsToday,
      totalRevenue: revenueAgg[0] ? revenueAgg[0].total : 0,
    },
    charts: {
      revenueSeries,
      bookingsTrend: trend,
      statusDistribution: statusDistribution.map((item) => ({ label: item._id, value: item.count })),
      popularCars,
      topBrands,
    },
    recentBookings,
  });
});

/** GET /api/admin/customers */
const getCustomers = asyncHandler(async (req, res) => {
  const { q, status, page = 1, limit = 12 } = req.query;
  const filter = {};
  if (q) {
    const regex = { $regex: escapeRegex(q), $options: 'i' };
    filter.$or = [{ name: regex }, { email: regex }, { mobile: regex }, { city: regex }, { state: regex }];
  }
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;

  const pageNumber = Math.max(1, Number(page));
  const pageSize = Math.min(100, Math.max(1, Number(limit)));

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((pageNumber - 1) * pageSize).limit(pageSize),
    User.countDocuments(filter),
  ]);

  const stats = await Booking.aggregate([
    {
      $group: {
        _id: '$user',
        bookings: { $sum: 1 },
        spend: { $sum: { $cond: [{ $in: ['$status', ['Approved', 'Confirmed', 'Active', 'Completed']] }, '$totalAmount', 0] } },
        lastBooking: { $max: '$createdAt' },
      },
    },
  ]);

  const statMap = stats.reduce((acc, item) => ({ ...acc, [String(item._id)]: item }), {});

  res.json({
    success: true,
    total,
    page: pageNumber,
    pages: Math.ceil(total / pageSize) || 0,
    customers: users.map((user) => ({
      ...user.toObject(),
      totalBookings: statMap[String(user._id)] ? statMap[String(user._id)].bookings : 0,
      totalSpend: statMap[String(user._id)] ? statMap[String(user._id)].spend : 0,
      lastBooking: statMap[String(user._id)] ? statMap[String(user._id)].lastBooking : null,
    })),
  });
});

/** GET /api/admin/customers/:id */
const getCustomerById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) throw new ApiError(400, 'Invalid customer id.');
  const customer = await User.findById(req.params.id);
  if (!customer) throw new ApiError(404, 'Customer not found.');

  const bookings = await Booking.find({ user: customer._id })
    .sort({ createdAt: -1 })
    .populate({ path: 'car', select: 'modelName', populate: { path: 'brand', select: 'name' } });

  res.json({
    success: true,
    customer,
    bookings,
    totals: {
      bookings: bookings.length,
      spend: bookings.filter((item) => ['Approved', 'Confirmed', 'Active', 'Completed'].includes(item.status)).reduce((sum, item) => sum + item.totalAmount, 0),
      cancelled: bookings.filter((item) => ['Cancelled', 'Rejected'].includes(item.status)).length,
    },
  });
});

/** PUT /api/admin/customers/:id/status */
const updateCustomerStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'Customer not found.');

  if (req.body.isActive !== undefined) user.isActive = Boolean(req.body.isActive);
  if (req.body.isBlocked !== undefined) user.isBlocked = Boolean(req.body.isBlocked);
  await user.save();

  const state = user.isBlocked ? 'blocked' : user.isActive ? 'activated' : 'deactivated';

  await createNotification({
    user: user._id,
    title: `Account ${state}`,
    message: `Your account has been ${state} by the administrator. Contact support if you need help.`,
    type: 'account',
  });

  await logActivity({
    req,
    action: user.isActive && !user.isBlocked ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
    description: `Customer ${user.name} (${user.email}) ${state}.`,
    entity: 'User',
    entityId: user._id,
  });

  res.json({ success: true, message: `Customer ${state} successfully.`, customer: user });
});

/** GET /api/admin/reports */
const getReports = asyncHandler(async (req, res) => {
  const report = await buildReport({ type: req.query.type || 'monthly', from: req.query.from, to: req.query.to, days: req.query.days });
  res.json({ success: true, report });
});

/** GET /api/admin/brands-summary */
const getBrandSummary = asyncHandler(async (req, res) => {
  const brands = await CarBrand.find().sort({ name: 1 }).lean();
  const counts = await Car.aggregate([{ $group: { _id: '$brand', cars: { $sum: 1 }, bookings: { $sum: '$totalBookings' } } }]);
  const map = counts.reduce((acc, item) => ({ ...acc, [String(item._id)]: item }), {});
  res.json({
    success: true,
    brands: brands.map((brand) => ({
      ...brand,
      cars: map[String(brand._id)] ? map[String(brand._id)].cars : 0,
      bookings: map[String(brand._id)] ? map[String(brand._id)].bookings : 0,
    })),
  });
});

module.exports = { getDashboard, getCustomers, getCustomerById, updateCustomerStatus, getReports, getBrandSummary };
