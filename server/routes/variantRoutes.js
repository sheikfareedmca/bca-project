const express = require('express');
const { body } = require('express-validator');
const controller = require('../controllers/variantController');
const { protect, authorize, requirePermission } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { FUEL_TYPES, TRANSMISSIONS } = require('../utils/constants');

const router = express.Router();

router.get('/', controller.getVariants);

router.post(
  '/',
  protect,
  authorize('admin', 'superadmin'),
  requirePermission('manage_cars'),
  [
    body('car').isMongoId().withMessage('Select a valid car'),
    body('name').trim().notEmpty().withMessage('Variant name is required'),
    body('fuelType').optional().isIn(FUEL_TYPES).withMessage('Invalid fuel type'),
    body('transmission').optional().isIn(TRANSMISSIONS).withMessage('Invalid transmission'),
    body('pricePerDay').isFloat({ min: 1 }).withMessage('Price per day must be greater than zero'),
  ],
  validate,
  controller.createVariant
);

router.put('/:id', protect, authorize('admin', 'superadmin'), requirePermission('manage_cars'), controller.updateVariant);
router.delete('/:id', protect, authorize('admin', 'superadmin'), requirePermission('manage_cars'), controller.deleteVariant);

module.exports = router;
