const crypto = require('crypto');
const mongoose = require('mongoose');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const { asyncHandler, ApiError, generateReference, logActivity, createNotification, escapeRegex } = require('../utils/helpers');

const populatePayment = (query) =>
  query
    .populate('booking', 'bookingId totalAmount status paymentStatus pickupDate returnDate')
    .populate('user', 'name email mobile');

const syncBookingPayment = async (bookingId) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) return;
  const payments = await Payment.find({ booking: bookingId });
  const paid = payments.filter((item) => item.status === 'Paid');
  const paidTotal = paid.reduce((sum, item) => sum + item.amount, 0);
  const pending = payments.some((item) => item.status === 'Pending');
  const refunded = payments.length > 0 && payments.every((item) => item.status === 'Refunded');

  if (refunded) booking.paymentStatus = 'Refunded';
  else if (paidTotal >= booking.totalAmount) booking.paymentStatus = 'Paid';
  else if (pending) booking.paymentStatus = 'Pending';
  else if (paid.length > 0) booking.paymentStatus = 'Pending';
  else booking.paymentStatus = 'Unpaid';

  await booking.save();
};

/** POST /api/payments */
const createPayment = asyncHandler(async (req, res) => {
  const { bookingId, method, transactionId, notes } = req.body;
  if (!mongoose.Types.ObjectId.isValid(bookingId || '')) throw new ApiError(400, 'Invalid booking.');

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found.');
  if (String(booking.user) !== String(req.user._id) && req.user.role === 'user') {
    throw new ApiError(403, 'You cannot pay for this booking.');
  }
  if (['Cancelled', 'Rejected'].includes(booking.status)) throw new ApiError(400, 'Cannot pay for a cancelled booking.');
  if (booking.paymentStatus === 'Paid') throw new ApiError(400, 'This booking is already fully paid.');

  const paidSoFar = await Payment.aggregate([
    { $match: { booking: new mongoose.Types.ObjectId(booking._id), status: 'Paid' } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  const paidAmount = paidSoFar[0] ? paidSoFar[0].total : 0;
  const balance = Math.max(0, booking.totalAmount - paidAmount);
  const amount = req.body.amount ? Math.min(Number(req.body.amount), balance) : balance;
  if (amount <= 0) throw new ApiError(400, 'Nothing left to pay for this booking.');

  const immediate = method === 'Cash on Pickup' || method === 'Cash on Return' || method === 'UPI';

  const payment = await Payment.create({
    paymentId: generateReference('PAY'),
    booking: booking._id,
    user: booking.user,
    amount,
    method,
    transactionId: transactionId || '',
    status: immediate ? 'Pending' : 'Pending',
    notes: notes || '',
  });

  await syncBookingPayment(booking._id);

  await createNotification({
    user: booking.user,
    title: 'Payment recorded',
    message: `${payment.paymentId}: ${method} payment of ₹${amount.toLocaleString('en-IN')} for booking ${booking.bookingId} is pending confirmation.`,
    type: 'payment',
    link: `/user/bookings/${booking._id}`,
  });

  await logActivity({
    action: 'PAYMENT_CREATED',
    description: `Payment ${payment.paymentId} (₹${amount}) recorded for booking ${booking.bookingId} via ${method}.`,
    entity: 'Payment',
    entityId: payment._id,
    role: req.user.role,
    actor: req.user._id,
    actorModel: req.user.role === 'user' ? 'User' : req.user.role === 'admin' ? 'Admin' : 'SuperAdmin',
    actorName: req.user.name,
  });

  const full = await populatePayment(Payment.findById(payment._id));
  res.status(201).json({
    success: true,
    message: 'Payment recorded. It will be marked paid once received/verified.',
    payment: full,
    razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
  });
});

/** GET /api/payments/my-payments */
const getMyPayments = asyncHandler(async (req, res) => {
  const payments = await populatePayment(Payment.find({ user: req.user._id })).sort({ createdAt: -1 });
  res.json({ success: true, count: payments.length, payments });
});

/** GET /api/payments — admin */
const getPayments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.method) filter.method = req.query.method;
  if (req.query.q) {
    const regex = { $regex: escapeRegex(req.query.q), $options: 'i' };
    filter.$or = [{ paymentId: regex }, { transactionId: regex }];
  }

  const payments = await populatePayment(Payment.find(filter)).sort({ createdAt: -1 });
  const totals = await Payment.aggregate([{ $group: { _id: '$status', total: { $sum: '$amount' }, count: { $sum: 1 } } }]);
  res.json({ success: true, count: payments.length, payments, totals });
});

/** PUT /api/payments/:id/status */
const updatePaymentStatus = asyncHandler(async (req, res) => {
  const { status, notes } = req.body;
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw new ApiError(404, 'Payment not found.');
  if (!['Pending', 'Paid', 'Failed', 'Refunded'].includes(status)) throw new ApiError(400, 'Invalid payment status.');

  payment.status = status;
  if (notes !== undefined) payment.notes = notes;
  if (status === 'Paid') payment.paymentDate = new Date();
  payment.recordedBy = req.user._id;
  await payment.save();

  await syncBookingPayment(payment.booking);

  const booking = await Booking.findById(payment.booking);
  await createNotification({
    user: payment.user,
    title: `Payment ${status.toLowerCase()}`,
    message: `Payment ${payment.paymentId} of ₹${payment.amount.toLocaleString('en-IN')} is now ${status.toLowerCase()}.`,
    type: 'payment',
    link: booking ? `/user/bookings/${booking._id}` : '/user/payments',
  });

  await logActivity({
    req,
    action: `PAYMENT_${status.toUpperCase()}`,
    description: `Payment ${payment.paymentId} marked ${status}.`,
    entity: 'Payment',
    entityId: payment._id,
  });

  const full = await populatePayment(Payment.findById(payment._id));
  res.json({ success: true, message: `Payment marked ${status.toLowerCase()}.`, payment: full });
});

const razorpayAuth = () =>
  `Basic ${Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64')}`;

/** POST /api/payments/razorpay/order */
const createRazorpayOrder = asyncHandler(async (req, res) => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new ApiError(503, 'Online payments are not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to server/.env, or use cash/UPI.');
  }

  const booking = await Booking.findById(req.body.bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found.');
  if (String(booking.user) !== String(req.user._id)) throw new ApiError(403, 'You cannot pay for this booking.');

  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: razorpayAuth() },
    body: JSON.stringify({
      amount: Math.round(booking.totalAmount * 100),
      currency: 'INR',
      receipt: booking.bookingId,
      notes: { bookingId: booking.bookingId, userId: String(req.user._id) },
    }),
  });

  const data = await response.json();
  if (!response.ok) throw new ApiError(502, data.error?.description || 'Could not create the payment order.');

  await Payment.findOneAndUpdate(
    { booking: booking._id, gatewayOrderId: data.id },
    {
      paymentId: generateReference('PAY'),
      booking: booking._id,
      user: booking.user,
      amount: booking.totalAmount,
      method: 'Online (Razorpay)',
      gatewayOrderId: data.id,
      status: 'Pending',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.json({
    success: true,
    order: { id: data.id, amount: data.amount, currency: data.currency },
    keyId: process.env.RAZORPAY_KEY_ID,
  });
});

/** POST /api/payments/razorpay/verify */
const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingId } = req.body;
  if (!process.env.RAZORPAY_KEY_SECRET) throw new ApiError(503, 'Online payments are not configured.');

  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (expected !== razorpay_signature) throw new ApiError(400, 'Payment signature verification failed.');

  const booking = await Booking.findById(bookingId || req.body.bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found.');
  if (String(booking.user) !== String(req.user._id)) throw new ApiError(403, 'You cannot verify this payment.');

  const payment = await Payment.findOneAndUpdate(
    { booking: booking._id, gatewayOrderId: razorpay_order_id },
    {
      paymentId: generateReference('PAY'),
      booking: booking._id,
      user: booking.user,
      amount: booking.totalAmount,
      method: 'Online (Razorpay)',
      transactionId: razorpay_payment_id,
      gatewayPaymentId: razorpay_payment_id,
      status: 'Paid',
      paymentDate: new Date(),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await syncBookingPayment(booking._id);
  await logActivity({
    action: 'PAYMENT_ONLINE_VERIFIED',
    description: `Razorpay payment ${razorpay_payment_id} verified for booking ${booking.bookingId}.`,
    entity: 'Payment',
    entityId: payment._id,
    role: 'user',
    actor: req.user._id,
    actorModel: 'User',
    actorName: req.user.name,
  });

  res.json({ success: true, message: 'Payment successful. Your booking is marked paid.', payment });
});

module.exports = {
  createPayment,
  getMyPayments,
  getPayments,
  updatePaymentStatus,
  createRazorpayOrder,
  verifyRazorpayPayment,
};
