const express = require('express');
const { body } = require('express-validator');
const controller = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { writeLimiter } = require('../middleware/rateLimit');
const { BOOKING_STATUSES } = require('../utils/constants');

const router = express.Router();

const bookingRules = [
  body('carId').isMongoId().withMessage('Select a valid car'),
  body('variantId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid variant'),
  body('pickupDate').isISO8601().withMessage('Pickup date is required'),
  body('returnDate').isISO8601().withMessage('Return date is required'),
  body('pickupTime').trim().notEmpty().withMessage('Pickup time is required'),
  body('pickupLocation').trim().notEmpty().withMessage('Pickup location is required'),
  body('dropLocation').trim().notEmpty().withMessage('Drop location is required'),
  body('customerName').trim().notEmpty().withMessage('Customer name is required'),
  body('mobile').matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian mobile number'),
  body('drivingLicence')
    .trim()
    .matches(/^[A-Z]{2}[0-9]{2}[0-9A-Z]{8,15}$/i)
    .withMessage('Enter a valid driving licence number (e.g. MH1220110012345)'),
];

router.post('/check-availability', protect, writeLimiter, controller.checkAvailability);
router.post('/', protect, authorize('user'), writeLimiter, bookingRules, validate, controller.createBooking);
router.get('/my-bookings', protect, controller.getMyBookings);
router.get('/', protect, authorize('admin', 'superadmin'), controller.getBookings);
router.get('/:id/receipt', protect, controller.getReceipt);
router.get('/:id', protect, controller.getBookingById);
router.put(
  '/:id/status',
  protect,
  authorize('admin', 'superadmin'),
  [body('status').isIn(BOOKING_STATUSES).withMessage('Invalid booking status')],
  validate,
  controller.updateBookingStatus
);
router.put('/:id/cancel', protect, authorize('user'), controller.cancelMyBooking);
router.delete('/:id', protect, authorize('admin', 'superadmin'), controller.deleteBooking);

module.exports = router;
