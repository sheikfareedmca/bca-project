const express = require('express');
const { body } = require('express-validator');
const controller = require('../controllers/upcomingCarController');
const { protect, authorize, requirePermission } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { upload } = require('../middleware/upload');
const { FUEL_TYPES, TRANSMISSIONS, BODY_TYPES } = require('../utils/constants');

const router = express.Router();

const rules = [
  body('brand').isMongoId().withMessage('Select a valid brand'),
  body('modelName').trim().notEmpty().withMessage('Model name is required'),
  body('expectedLaunchDate').isISO8601().withMessage('Expected launch date is required'),
  body('expectedPrice').isFloat({ min: 1 }).withMessage('Expected price is required'),
  body('fuelType').isIn(FUEL_TYPES).withMessage('Select a valid fuel type'),
  body('transmission').isIn(TRANSMISSIONS).withMessage('Select a valid transmission'),
  body('bodyType').optional().isIn(BODY_TYPES).withMessage('Invalid body type'),
];

router.get('/', controller.getUpcomingCars);
router.get('/:id', controller.getUpcomingCar);

router.post('/', protect, authorize('admin', 'superadmin'), requirePermission('manage_upcoming'), upload.array('images', 6), rules, validate, controller.createUpcomingCar);
router.put('/:id', protect, authorize('admin', 'superadmin'), requirePermission('manage_upcoming'), upload.array('images', 6), controller.updateUpcomingCar);
router.patch(
  '/:id/prebooking-status',
  protect,
  authorize('admin', 'superadmin'),
  requirePermission('manage_upcoming'),
  [body('preBookingStatus').optional().isIn(['Open', 'Closed', 'Coming Soon']).withMessage('Invalid pre-booking status')],
  validate,
  controller.updatePreBookingStatus
);
router.delete('/:id', protect, authorize('admin', 'superadmin'), requirePermission('manage_upcoming'), controller.deleteUpcomingCar);

module.exports = router;
