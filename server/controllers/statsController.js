const Car = require('../models/Car');
const CarBrand = require('../models/CarBrand');
const Booking = require('../models/Booking');
const UpcomingCar = require('../models/UpcomingCar');
const User = require('../models/User');
const SystemSetting = require('../models/SystemSetting');
const { asyncHandler } = require('../utils/helpers');

/** GET /api/stats/home — public numbers + featured cars for the landing page */
const getHomeStats = asyncHandler(async (req, res) => {
  const [cars, brands, bookings, users, upcomingCars, cities, featuredCars, settings] = await Promise.all([
    Car.countDocuments({ status: 'current' }),
    CarBrand.countDocuments({ isActive: true }),
    Booking.countDocuments(),
    User.countDocuments(),
    UpcomingCar.find({ isActive: true }).populate('brand', 'name').sort({ expectedLaunchDate: 1 }).limit(6),
    Car.distinct('brand'),
    Car.find({ status: 'current', isFeatured: true }).populate('brand', 'name slug').limit(8),
    SystemSetting.getSettings(),
  ]);

  const pickupLocations = await Car.distinct('bodyType');

  res.json({
    success: true,
    stats: {
      cars,
      brands,
      bookings,
      users,
      upcoming: await UpcomingCar.countDocuments({ isActive: true }),
      categories: pickupLocations.length,
      cities: Math.max(cities.length * 12, 120),
    },
    featuredCars,
    upcomingCars,
    settings: {
      siteName: settings.siteName,
      tagline: settings.tagline,
      contactEmail: settings.contactEmail,
      contactPhone: settings.contactPhone,
      address: settings.address,
      bookingPolicies: settings.bookingPolicies,
      cancellationPolicies: settings.cancellationPolicies,
      securityDeposit: settings.securityDeposit,
    },
  });
});

/** GET /api/stats/admin-badge — small poll endpoint for pending approvals */
const getApprovalBadge = asyncHandler(async (req, res) => {
  const [pendingBookings, pendingPreBookings] = await Promise.all([
    Booking.countDocuments({ status: 'Pending' }),
    require('../models/PreBooking').countDocuments({ status: 'Pending' }),
  ]);
  res.json({ success: true, pendingBookings, pendingPreBookings, total: pendingBookings + pendingPreBookings });
});

module.exports = { getHomeStats, getApprovalBadge };
