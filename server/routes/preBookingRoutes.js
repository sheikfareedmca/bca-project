const express = require('express');
const { body } = require('express-validator');
const controller = require('../controllers/preBookingController');
const { protect, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { writeLimiter } = require('../middleware/rateLimit');

const router = express.Router();

router.post(
  '/',
  protect,
  authorize('user'),
  writeLimiter,
  [
    body('upcomingCarId').isMongoId().withMessage('Select a valid upcoming car'),
    body('state').trim().notEmpty().withMessage('State is required'),
    body('city').trim().notEmpty().withMessage('City is required'),
    body('mobile').matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian mobile number'),
  ],
  validate,
  controller.createPreBooking
);

router.get('/my-requests', protect, controller.getMyPreBookings);
router.get('/upcoming/:id/customers', protect, authorize('admin', 'superadmin'), controller.getUpcomingCustomers);
router.get('/', protect, authorize('admin', 'superadmin'), controller.getPreBookings);
router.put('/:id/status', protect, authorize('admin', 'superadmin'), controller.updatePreBookingStatus);
router.put('/:id/cancel', protect, authorize('user'), controller.cancelMyPreBooking);
router.post('/:id/convert', protect, authorize('admin', 'superadmin'), controller.convertPreBooking);

module.exports = router;
