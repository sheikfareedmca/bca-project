const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Car = require('../models/Car');
const PreBooking = require('../models/PreBooking');
const UpcomingCar = require('../models/UpcomingCar');
const User = require('../models/User');

const DAY = 24 * 60 * 60 * 1000;

const startOfDay = (date) => {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
};

const endOfDay = (date) => {
  const value = new Date(date);
  value.setHours(23, 59, 59, 999);
  return value;
};

const monthLabel = (date) => new Date(date).toLocaleString('en-IN', { month: 'short', year: '2-digit' });

const bucketConfig = {
  daily: { days: 14, step: 'day' },
  weekly: { days: 56, step: 'week' },
  monthly: { days: 182, step: 'month' },
  revenue: { days: 365, step: 'month' },
  availability: { days: 30, step: 'day' },
  popular: { days: 90, step: 'month' },
  prebooking: { days: 365, step: 'month' },
  customer: { days: 182, step: 'month' },
};

const buildBuckets = (start, end, step) => {
  const buckets = [];
  const cursor = new Date(start);

  if (step === 'day') {
    cursor.setHours(0, 0, 0, 0);
    while (cursor <= end) {
      buckets.push({ start: new Date(cursor), end: endOfDay(cursor), label: new Date(cursor).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) });
      cursor.setDate(cursor.getDate() + 1);
    }
    return buckets;
  }

  if (step === 'week') {
    cursor.setHours(0, 0, 0, 0);
    while (cursor <= end) {
      const weekStart = new Date(cursor);
      const weekEnd = new Date(cursor.getTime() + 6 * DAY);
      weekEnd.setHours(23, 59, 59, 999);
      buckets.push({ start: weekStart, end: weekEnd, label: `Week ${weekStart.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}` });
      cursor.setDate(cursor.getDate() + 7);
    }
    return buckets;
  }

  cursor.setDate(1);
  cursor.setHours(0, 0, 0, 0);
  while (cursor <= end) {
    const monthEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0, 23, 59, 59, 999);
    buckets.push({ start: new Date(cursor), end: monthEnd, label: monthLabel(cursor) });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return buckets;
};

const inBucket = (date, bucket) => date >= bucket.start && date <= bucket.end;

/**
 * Builds every report used by the Admin and Super Admin report pages.
 * Returns a summary, a chart series and a table of rows.
 */
const buildReport = async ({ type = 'monthly', from, to, days } = {}) => {
  const config = bucketConfig[type] || bucketConfig.monthly;
  const end = to ? endOfDay(to) : new Date();
  const start = from ? startOfDay(from) : new Date(end.getTime() - (Number(days) || config.days) * DAY);

  if (type === 'availability') {
    const cars = await Car.find().populate('brand', 'name').sort({ availabilityStatus: 1, modelName: 1 });
    const summary = {
      total: cars.length,
      available: cars.filter((car) => car.availabilityStatus === 'Available').length,
      booked: cars.filter((car) => car.availabilityStatus === 'Booked').length,
      maintenance: cars.filter((car) => car.availabilityStatus === 'Maintenance').length,
      discontinued: cars.filter((car) => car.status === 'discontinued').length,
    };
    return {
      type,
      title: 'Car availability report',
      range: { from: start, to: end },
      summary,
      series: [
        { label: 'Available', value: summary.available },
        { label: 'Booked', value: summary.booked },
        { label: 'Maintenance', value: summary.maintenance },
        { label: 'Discontinued', value: summary.discontinued },
      ],
      rows: cars.map((car) => ({
        id: car._id,
        car: `${car.brand ? car.brand.name : ''} ${car.modelName}`.trim(),
        bodyType: car.bodyType,
        availability: car.availabilityStatus,
        status: car.status,
        pricePerDay: car.rentalPricePerDay,
        totalBookings: car.totalBookings,
      })),
    };
  }

  const bookings = await Booking.find({ createdAt: { $gte: start, $lte: end } })
    .populate({ path: 'car', select: 'modelName', populate: { path: 'brand', select: 'name' } })
    .lean();

  const payments = await Payment.find({ status: 'Paid', paymentDate: { $gte: start, $lte: end } }).lean();
  const buckets = buildBuckets(start, end, config.step);

  const series = buckets.map((bucket) => {
    const bucketBookings = bookings.filter((booking) => inBucket(new Date(booking.createdAt), bucket));
    const bucketRevenue = payments.filter((payment) => inBucket(new Date(payment.paymentDate), bucket));
    return {
      label: bucket.label,
      bookings: bucketBookings.length,
      revenue: bucketRevenue.reduce((sum, item) => sum + item.amount, 0),
      cancelled: bucketBookings.filter((booking) => ['Cancelled', 'Rejected'].includes(booking.status)).length,
    };
  });

  const revenueTotal = payments.reduce((sum, item) => sum + item.amount, 0);
  const summary = {
    bookings: bookings.length,
    completed: bookings.filter((booking) => booking.status === 'Completed').length,
    cancelled: bookings.filter((booking) => ['Cancelled', 'Rejected'].includes(booking.status)).length,
    revenue: revenueTotal,
    averageBookingValue: bookings.length ? Math.round(bookings.reduce((sum, item) => sum + item.totalAmount, 0) / bookings.length) : 0,
    paidPayments: payments.length,
  };

  if (type === 'popular') {
    const carCounts = new Map();
    bookings.forEach((booking) => {
      if (!booking.car) return;
      const key = String(booking.car._id);
      const label = `${booking.car.brand ? `${booking.car.brand.name} ` : ''}${booking.car.modelName}`;
      const current = carCounts.get(key) || { id: key, car: label, bookings: 0, revenue: 0 };
      carCounts.set(key, { ...current, bookings: current.bookings + 1, revenue: current.revenue + booking.totalAmount });
    });
    const rows = [...carCounts.values()].sort((a, b) => b.bookings - a.bookings).slice(0, 20);
    return { type, title: 'Popular cars report', range: { from: start, to: end }, summary, series: rows.slice(0, 8).map((row) => ({ label: row.car, value: row.bookings })), rows };
  }

  if (type === 'prebooking') {
    const upcoming = await UpcomingCar.find().populate('brand', 'name').lean();
    const requests = await PreBooking.find().populate('user', 'name email').lean();
    const rows = upcoming.map((car) => {
      const related = requests.filter((request) => String(request.upcomingCar) === String(car._id));
      return {
        id: car._id,
        car: `${car.brand ? `${car.brand.name} ` : ''}${car.modelName}`,
        expectedLaunchDate: car.expectedLaunchDate,
        expectedPrice: car.expectedPrice,
        preBookingStatus: car.preBookingStatus,
        requests: related.length,
        pending: related.filter((item) => item.status === 'Pending').length,
        approved: related.filter((item) => item.status === 'Approved').length,
        converted: related.filter((item) => item.status === 'Converted').length,
        tokens: related.reduce((sum, item) => sum + (item.tokenAmount || 0), 0),
      };
    });
    return {
      type,
      title: 'Pre-booking report',
      range: { from: start, to: end },
      summary: {
        models: rows.length,
        requests: requests.length,
        pending: requests.filter((item) => item.status === 'Pending').length,
        approved: requests.filter((item) => item.status === 'Approved').length,
        converted: requests.filter((item) => item.status === 'Converted').length,
      },
      series: rows.slice(0, 8).map((row) => ({ label: row.car, value: row.requests })),
      rows,
    };
  }

  if (type === 'customer') {
    const users = await User.find().select('name email state city createdAt').lean();
    const bookingRows = await Booking.find().select('user totalAmount').lean();
    const rows = users.map((user) => {
      const related = bookingRows.filter((booking) => String(booking.user) === String(user._id));
      return {
        id: user._id,
        name: user.name,
        email: user.email,
        location: [user.city, user.state].filter(Boolean).join(', '),
        joined: user.createdAt,
        bookings: related.length,
        spend: related.reduce((sum, item) => sum + item.totalAmount, 0),
      };
    });
    const newUsers = users.filter((user) => inBucket(new Date(user.createdAt), { start, end }));
    return {
      type,
      title: 'Customer analytics',
      range: { from: start, to: end },
      summary: { customers: users.length, newCustomers: newUsers.length, repeatCustomers: rows.filter((row) => row.bookings > 1).length },
      series: series.map((bucket) => ({ ...bucket })),
      rows: rows.sort((a, b) => b.spend - a.spend),
    };
  }

  const titles = {
    daily: 'Daily booking report',
    weekly: 'Weekly booking report',
    monthly: 'Monthly booking report',
    revenue: 'Revenue report',
  };

  return {
    type,
    title: titles[type] || 'Booking report',
    range: { from: start, to: end },
    summary,
    series,
    rows: bookings
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 100)
      .map((booking) => ({
        id: booking._id,
        bookingId: booking.bookingId,
        customer: booking.customerName,
        car: booking.car ? `${booking.car.brand ? `${booking.car.brand.name} ` : ''}${booking.car.modelName}` : '—',
        pickupDate: booking.pickupDate,
        returnDate: booking.returnDate,
        amount: booking.totalAmount,
        status: booking.status,
        paymentStatus: booking.paymentStatus,
        createdAt: booking.createdAt,
      })),
  };
};

module.exports = { buildReport };
