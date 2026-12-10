const mongoose = require('mongoose');
const CarOrder = require('../models/CarOrder');
const Car = require('../models/Car');
const CarVariant = require('../models/CarVariant');
const Showroom = require('../models/Showroom');
const { INDIAN_STATES } = require('../utils/constants');
const { asyncHandler, ApiError, generateReference, logActivity, createNotification, escapeRegex } = require('../utils/helpers');
const { CAR_COLOURS, ACCESSORY_PACKAGES, estimateExShowroomPrice, calculateSalePricing } = require('../utils/salePricing');

const populated = (query) =>
  query
    .populate({
      path: 'car',
      select: 'modelName images bodyType fuelType transmission exShowroomPrice colors',
      populate: { path: 'brand', select: 'name slug officialWebsite' },
    })
    .populate('variant', 'name fuelType transmission exShowroomPrice')
    .populate('showroom', 'name slug city state phone email')
    .populate('user', 'name email mobile');

const isTruthy = (value) => value !== false && value !== 'false' && value !== 0 && value !== '0';

/** ObjectId of the showroom a signed-in admin is scoped to, or null. */
const showroomIdOf = (user) => {
  const value = user && user.showroom;
  return value ? String(value._id || value) : null;
};

/**
 * Picks the showroom that will handle an order. A customer may choose one, but
 * the server always verifies that it is active and sells the selected brand.
 */
const resolveShowroom = async ({ car, deliveryState, deliveryCity, showroomId }) => {
  const brandId = car.brand && car.brand._id ? car.brand._id : car.brand;

  if (showroomId) {
    if (!mongoose.Types.ObjectId.isValid(showroomId)) throw new ApiError(400, 'Select a valid showroom.');
    const chosen = await Showroom.findOne({ _id: showroomId, isActive: true });
    if (!chosen) throw new ApiError(400, 'The selected showroom is not available.');
    if (String(chosen.brand) !== String(brandId)) {
      throw new ApiError(400, 'The selected showroom does not sell this brand.');
    }
    return chosen;
  }

  if (deliveryCity && deliveryCity.trim()) {
    const sameCity = await Showroom.findOne({
      brand: brandId,
      isActive: true,
      state: deliveryState,
      city: new RegExp(`^${escapeRegex(deliveryCity.trim())}$`, 'i'),
    }).sort({ isVerified: -1, createdAt: 1 });
    if (sameCity) return sameCity;
  }

  const inState = await Showroom.findOne({ brand: brandId, isActive: true, state: deliveryState }).sort({ isVerified: -1, createdAt: 1 });
  if (inState) return inState;

  return Showroom.findOne({ brand: brandId, isActive: true }).sort({ isVerified: -1, createdAt: 1 });
};

/**
 * Resolves the car, variant and server-side price breakdown for a quote or an
 * order. Never trusts prices sent by the browser.
 */
const resolveQuote = async ({ carId, variantId, state, insurance, accessories }) => {
  if (!mongoose.Types.ObjectId.isValid(carId || '')) throw new ApiError(400, 'Select a valid car.');

  const deliveryState = state || '';
  if (!INDIAN_STATES.includes(deliveryState)) throw new ApiError(400, 'Select a valid Indian state for delivery.');

  const car = await Car.findById(carId).populate('brand', 'name slug officialWebsite');
  if (!car) throw new ApiError(404, 'Car not found.');
  if (car.status !== 'current') throw new ApiError(400, 'This model is not on sale right now.');
  if (car.isForSale === false) throw new ApiError(400, 'This car is not available for sale online.');

  let variant = null;
  if (variantId) {
    if (!mongoose.Types.ObjectId.isValid(variantId)) throw new ApiError(400, 'Select a valid variant.');
    variant = await CarVariant.findOne({ _id: variantId, car: car._id, isActive: true });
    if (!variant) throw new ApiError(400, 'Selected variant is not available for this car.');
  }

  const exShowroomPrice =
    (variant && variant.exShowroomPrice) || car.exShowroomPrice || estimateExShowroomPrice(car.rentalPricePerDay, car.bodyType);
  const packageKey = ACCESSORY_PACKAGES[accessories] === undefined ? 'none' : accessories;

  const pricing = calculateSalePricing({
    exShowroomPrice,
    state: deliveryState,
    insurance: isTruthy(insurance),
    accessories: packageKey,
  });

  return { car, variant, pricing, packageKey, insurance: isTruthy(insurance) };
};

/** GET /api/car-orders/meta — public options for the buy form */
const getMeta = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    meta: {
      states: INDIAN_STATES,
      colours: CAR_COLOURS,
      accessories: [
        { value: 'none', label: 'No accessories', price: ACCESSORY_PACKAGES.none },
        { value: 'basic', label: 'Basic protection pack', price: ACCESSORY_PACKAGES.basic },
        { value: 'premium', label: 'Premium styling pack', price: ACCESSORY_PACKAGES.premium },
      ],
    },
  });
});

/** POST /api/car-orders/quote — transparent on-road price estimate */
const getQuote = asyncHandler(async (req, res) => {
  const { car, variant, pricing, packageKey, insurance } = await resolveQuote({
    ...req.body,
    state: req.body.deliveryState || req.body.state,
  });

  const showroom = await resolveShowroom({
    car,
    deliveryState: req.body.deliveryState || req.body.state,
    deliveryCity: req.body.deliveryCity,
    showroomId: req.body.showroomId,
  });

  res.json({
    success: true,
    car: {
      _id: car._id,
      modelName: car.modelName,
      brand: car.brand,
      exShowroomPrice: pricing.exShowroomPrice,
    },
    variant,
    showroom: showroom
      ? { _id: showroom._id, name: showroom.name, city: showroom.city, state: showroom.state, phone: showroom.phone }
      : null,
    config: { accessories: packageKey, insurance },
    pricing,
  });
});

/** POST /api/car-orders — place a new-car purchase request */
const createOrder = asyncHandler(async (req, res) => {
  const { carId, variantId, colour, customerName, mobile, email, deliveryState, deliveryCity, accessories, insurance, showroomId } = req.body;

  const { car, variant, pricing, packageKey } = await resolveQuote({
    carId,
    variantId,
    state: deliveryState,
    insurance,
    accessories,
  });

  if (!colour || !colour.trim()) throw new ApiError(400, 'Select a colour for your car.');
  if (!deliveryCity || !deliveryCity.trim()) throw new ApiError(400, 'Enter the city where you want delivery.');

  const showroom = await resolveShowroom({ car, deliveryState, deliveryCity, showroomId });

  const order = await CarOrder.create({
    orderId: generateReference('NCO'),
    user: req.user._id,
    car: car._id,
    variant: variant ? variant._id : undefined,
    showroom: showroom ? showroom._id : undefined,
    colour: colour.trim(),
    customerName,
    mobile,
    email,
    deliveryState,
    deliveryCity: deliveryCity.trim(),
    exShowroomPrice: pricing.exShowroomPrice,
    registrationCharges: pricing.registrationCharges,
    insuranceCharges: pricing.insuranceCharges,
    accessoriesCharges: pricing.accessoriesCharges,
    handlingCharges: pricing.handlingCharges,
    onRoadPrice: pricing.onRoadPrice,
    bookingAmount: pricing.bookingAmount,
    accessories: packageKey,
    insurance: isTruthy(insurance),
    status: 'Pending',
    paymentStatus: 'Pending',
  });

  await createNotification({
    user: req.user._id,
    title: 'New car order received',
    message: `Your order ${order.orderId} for the ${car.brand ? `${car.brand.name} ` : ''}${car.modelName} is under review${
      showroom ? ` with ${showroom.name}, ${showroom.city}` : ''
    }. Booking amount: ₹${pricing.bookingAmount.toLocaleString('en-IN')}.`,
    type: 'order',
    link: '/user/purchases',
  });

  await logActivity({
    action: 'CAR_ORDER_CREATED',
    description: `New car order ${order.orderId} placed for ${car.modelName}.`,
    entity: 'CarOrder',
    entityId: order._id,
    role: 'user',
    actor: req.user._id,
    actorModel: 'User',
    actorName: req.user.name,
  });

  const full = await populated(CarOrder.findById(order._id));
  res.status(201).json({
    success: true,
    message: 'Order placed. Our sales team will confirm stock and delivery with you.',
    order: full,
  });
});

/** GET /api/car-orders/my-orders */
const getMyOrders = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.status) filter.status = req.query.status;

  const orders = await populated(CarOrder.find(filter)).sort({ createdAt: -1 });

  const summary = { total: 0, Pending: 0, Confirmed: 0, Allocated: 0, Delivered: 0, Cancelled: 0, value: 0 };
  const stats = await CarOrder.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(req.user._id) } },
    { $group: { _id: '$status', count: { $sum: 1 }, value: { $sum: '$onRoadPrice' } } },
  ]);
  stats.forEach((item) => {
    summary[item._id] = item.count;
    summary.total += item.count;
    if (item._id !== 'Cancelled') summary.value += item.value;
  });

  res.json({ success: true, count: orders.length, orders, summary });
});

/** GET /api/car-orders/:id */
const getOrderById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) throw new ApiError(400, 'Invalid order id.');

  const order = await populated(CarOrder.findById(req.params.id));
  if (!order) throw new ApiError(404, 'Order not found.');

  const isOwner = order.user && String(order.user._id) === String(req.user._id);
  if (req.user.role === 'user' && !isOwner) throw new ApiError(403, 'You cannot view this order.');

  const scoped = req.user.role === 'admin' ? showroomIdOf(req.user) : null;
  if (scoped && String(order.showroom ? order.showroom._id || order.showroom : '') !== scoped) {
    throw new ApiError(403, 'This order belongs to another showroom.');
  }

  res.json({ success: true, order });
});

/** GET /api/car-orders — admin list */
const getOrders = asyncHandler(async (req, res) => {
  const { status, q, page = 1, limit = 12 } = req.query;
  const filter = {};
  if (status) filter.status = status;

  // Showroom owners only ever see the orders routed to their own business.
  const scoped = req.user.role === 'admin' ? showroomIdOf(req.user) : null;
  if (scoped) filter.showroom = new mongoose.Types.ObjectId(scoped);

  if (q) {
    const regex = { $regex: escapeRegex(q), $options: 'i' };
    filter.$or = [{ orderId: regex }, { customerName: regex }, { mobile: regex }, { deliveryCity: regex }, { colour: regex }];
  }

  const pageNumber = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 12));

  const [orders, total] = await Promise.all([
    populated(CarOrder.find(filter)).sort({ createdAt: -1 }).skip((pageNumber - 1) * pageSize).limit(pageSize),
    CarOrder.countDocuments(filter),
  ]);

  const summary = { total: 0, Pending: 0, Confirmed: 0, Allocated: 0, Delivered: 0, Cancelled: 0, value: 0 };
  const stats = await CarOrder.aggregate([{ $match: filter }, { $group: { _id: '$status', count: { $sum: 1 }, value: { $sum: '$onRoadPrice' } } }]);
  stats.forEach((item) => {
    summary[item._id] = item.count;
    summary.total += item.count;
    if (item._id !== 'Cancelled') summary.value += item.value;
  });

  res.json({
    success: true,
    count: orders.length,
    total,
    page: pageNumber,
    pages: Math.ceil(total / pageSize) || 0,
    orders,
    summary,
  });
});

const TRANSITIONS = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Allocated', 'Cancelled'],
  Allocated: ['Delivered', 'Cancelled'],
  Delivered: [],
  Cancelled: [],
};

/** PUT /api/car-orders/:id/status — admin sales action */
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, adminNote, expectedDeliveryDate } = req.body;
  const order = await CarOrder.findById(req.params.id).populate('car', 'modelName');
  if (!order) throw new ApiError(404, 'Order not found.');

  const scoped = req.user.role === 'admin' ? showroomIdOf(req.user) : null;
  if (scoped && String(order.showroom || '') !== scoped) {
    throw new ApiError(403, 'This order belongs to another showroom.');
  }

  if (!TRANSITIONS[order.status].includes(status)) {
    throw new ApiError(400, `Cannot change status from ${order.status} to ${status}.`);
  }

  order.status = status;
  if (adminNote !== undefined) order.adminNote = adminNote;
  if (expectedDeliveryDate) order.expectedDeliveryDate = new Date(expectedDeliveryDate);
  if (status === 'Confirmed') {
    order.confirmedBy = req.user._id;
    order.confirmedAt = new Date();
  }
  if (status === 'Delivered') {
    order.deliveredAt = new Date();
    order.paymentStatus = 'Paid';
  }
  if (status === 'Cancelled') {
    order.cancelledReason = (req.body.reason || adminNote || 'Cancelled by sales team').toString();
    if (order.paymentStatus === 'Paid') order.paymentStatus = 'Refunded';
  }

  await order.save();

  const messages = {
    Confirmed: `Order ${order.orderId} is confirmed. We will share the booking amount receipt and delivery timeline shortly.`,
    Allocated: `Your ${order.car.modelName} has been allocated. We will contact you for registration and delivery.`,
    Delivered: `Congratulations! Your ${order.car.modelName} (${order.orderId}) has been delivered. Happy motoring.`,
    Cancelled: `Order ${order.orderId} was cancelled.${order.cancelledReason ? ` Reason: ${order.cancelledReason}` : ''}`,
  };

  await createNotification({
    user: order.user,
    title: `Car order ${status.toLowerCase()}`,
    message: messages[status],
    type: 'order',
    link: '/user/purchases',
  });

  await logActivity({
    req,
    action: `CAR_ORDER_${status.toUpperCase()}`,
    description: `Car order ${order.orderId} moved to ${status}.`,
    entity: 'CarOrder',
    entityId: order._id,
  });

  const updated = await populated(CarOrder.findById(order._id));
  res.json({ success: true, message: `Order ${status.toLowerCase()}.`, order: updated });
});

/** PUT /api/car-orders/:id/cancel — customer cancellation */
const cancelOrder = asyncHandler(async (req, res) => {
  const order = await CarOrder.findById(req.params.id).populate('car', 'modelName');
  if (!order) throw new ApiError(404, 'Order not found.');
  if (String(order.user) !== String(req.user._id)) throw new ApiError(403, 'You cannot modify this order.');
  if (!['Pending', 'Confirmed'].includes(order.status)) {
    throw new ApiError(400, 'This order can no longer be cancelled online. Please contact your showroom.');
  }

  order.status = 'Cancelled';
  order.cancelledReason = req.body.reason || 'Cancelled by customer';
  if (order.paymentStatus === 'Paid') order.paymentStatus = 'Refunded';
  await order.save();

  await createNotification({
    user: order.user,
    title: 'Car order cancelled',
    message: `Your order ${order.orderId} for the ${order.car.modelName} has been cancelled. Refunds follow showroom policy.`,
    type: 'order',
    link: '/user/purchases',
  });

  await logActivity({
    action: 'CAR_ORDER_CANCELLED_BY_USER',
    description: `Customer cancelled car order ${order.orderId}.`,
    entity: 'CarOrder',
    entityId: order._id,
    role: 'user',
    actor: req.user._id,
    actorModel: 'User',
    actorName: req.user.name,
  });

  res.json({ success: true, message: 'Order cancelled.', order });
});

module.exports = { getMeta, getQuote, createOrder, getMyOrders, getOrderById, getOrders, updateOrderStatus, cancelOrder };
