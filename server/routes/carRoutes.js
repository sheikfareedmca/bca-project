const express = require('express');
const { body } = require('express-validator');
const controller = require('../controllers/carController');
const { protect, authorize, requirePermission } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { upload } = require('../middleware/upload');
const { BODY_TYPES, FUEL_TYPES, TRANSMISSIONS, AVAILABILITY_STATUSES, CAR_STATUSES } = require('../utils/constants');

const router = express.Router();

const carRules = [
  body('brand').isMongoId().withMessage('Select a valid brand'),
  body('modelName').trim().notEmpty().withMessage('Model name is required'),
  body('bodyType').isIn(BODY_TYPES).withMessage('Select a valid body type'),
  body('fuelType').isIn(FUEL_TYPES).withMessage('Select a valid fuel type'),
  body('transmission').isIn(TRANSMISSIONS).withMessage('Select a valid transmission'),
  body('seatingCapacity').isInt({ min: 2, max: 9 }).withMessage('Seating capacity must be between 2 and 9'),
  body('manufacturingYear').isInt({ min: 1990, max: 2030 }).withMessage('Enter a valid manufacturing year'),
  body('rentalPricePerDay').isFloat({ min: 1 }).withMessage('Rental price must be greater than zero'),
  body('exShowroomPrice').optional({ values: 'falsy' }).isFloat({ min: 1 }).withMessage('Ex-showroom price must be greater than zero'),
  body('securityDeposit').optional().isFloat({ min: 0 }).withMessage('Security deposit cannot be negative'),
];

router.get('/', controller.getCars);
router.get('/meta', controller.getCarMeta);
router.get('/:id', controller.getCarById);

router.post(
  '/',
  protect,
  authorize('admin', 'superadmin'),
  requirePermission('manage_cars'),
  upload.array('images', 6),
  carRules,
  validate,
  controller.createCar
);

router.put(
  '/:id',
  protect,
  authorize('admin', 'superadmin'),
  requirePermission('manage_cars'),
  upload.array('images', 6),
  controller.updateCar
);

router.patch(
  '/:id/availability',
  protect,
  authorize('admin', 'superadmin'),
  requirePermission('manage_cars'),
  [
    body('availabilityStatus').optional().isIn(AVAILABILITY_STATUSES).withMessage('Invalid availability status'),
    body('status').optional().isIn(CAR_STATUSES).withMessage('Invalid car status'),
  ],
  validate,
  controller.updateAvailability
);

router.delete('/:id', protect, authorize('admin', 'superadmin'), requirePermission('manage_cars'), controller.deleteCar);

module.exports = router;
