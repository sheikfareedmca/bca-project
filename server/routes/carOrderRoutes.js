const express = require('express');
const { body } = require('express-validator');
const controller = require('../controllers/carOrderController');
const { protect, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { SALE_ORDER_STATUSES, INDIAN_STATES } = require('../utils/constants');

const router = express.Router();

router.get('/meta', controller.getMeta);

router.post(
  '/quote',
  [
    body('carId').isMongoId().withMessage('Select a valid car'),
    body('deliveryState').isIn(INDIAN_STATES).withMessage('Select a valid Indian state'),
  ],
  validate,
  controller.getQuote
);

router.post(
  '/',
  protect,
  authorize('user'),
  [
    body('carId').isMongoId().withMessage('Select a valid car'),
    body('colour').trim().notEmpty().withMessage('Select a colour'),
    body('customerName').trim().notEmpty().withMessage('Full name is required'),
    body('mobile').matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10 digit Indian mobile number'),
    body('email').isEmail().withMessage('Enter a valid email address').normalizeEmail(),
    body('deliveryState').isIn(INDIAN_STATES).withMessage('Select a valid Indian state'),
    body('deliveryCity').trim().notEmpty().withMessage('Delivery city is required'),
    body('accessories').optional().isIn(['none', 'basic', 'premium']).withMessage('Invalid accessory pack'),
    body('showroomId').optional({ values: 'falsy' }).isMongoId().withMessage('Select a valid showroom'),
  ],
  validate,
  controller.createOrder
);

router.get('/my-orders', protect, authorize('user'), controller.getMyOrders);
router.get('/', protect, authorize('admin', 'superadmin'), controller.getOrders);

router.put('/:id/cancel', protect, authorize('user'), controller.cancelOrder);

router.put(
  '/:id/status',
  protect,
  authorize('admin', 'superadmin'),
  [body('status').isIn(SALE_ORDER_STATUSES).withMessage('Invalid order status')],
  validate,
  controller.updateOrderStatus
);

router.get('/:id', protect, controller.getOrderById);

module.exports = router;
