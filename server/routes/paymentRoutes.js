const express = require('express');
const { body } = require('express-validator');
const controller = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { writeLimiter } = require('../middleware/rateLimit');
const { PAYMENT_METHODS, PAYMENT_STATUSES } = require('../utils/constants');

const router = express.Router();

router.post(
  '/',
  protect,
  writeLimiter,
  [
    body('bookingId').isMongoId().withMessage('Invalid booking'),
    body('method').isIn(PAYMENT_METHODS).withMessage('Select a valid payment method'),
    body('amount').optional().isFloat({ min: 1 }).withMessage('Amount must be greater than zero'),
  ],
  validate,
  controller.createPayment
);

router.post('/razorpay/order', protect, controller.createRazorpayOrder);
router.post('/razorpay/verify', protect, controller.verifyRazorpayPayment);
router.get('/my-payments', protect, controller.getMyPayments);
router.get('/', protect, authorize('admin', 'superadmin'), controller.getPayments);
router.put(
  '/:id/status',
  protect,
  authorize('admin', 'superadmin'),
  [body('status').isIn(PAYMENT_STATUSES).withMessage('Invalid payment status')],
  validate,
  controller.updatePaymentStatus
);

module.exports = router;
