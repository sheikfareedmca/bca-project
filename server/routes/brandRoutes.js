const express = require('express');
const { body } = require('express-validator');
const controller = require('../controllers/brandController');
const { protect, authorize, requirePermission } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { upload } = require('../middleware/upload');

const router = express.Router();

const brandRules = [
  body('name').trim().notEmpty().withMessage('Brand name is required').isLength({ max: 60 }),
  body('country').optional().trim(),
  body('description').optional().isLength({ max: 600 }),
];

router.get('/', controller.getBrands);

router.post(
  '/',
  protect,
  authorize('admin', 'superadmin'),
  requirePermission('manage_brands'),
  upload.single('logo'),
  brandRules,
  validate,
  (req, res, next) => {
    if (req.file) req.body.logo = `/uploads/${req.file.filename}`;
    next();
  },
  controller.createBrand
);

router.put(
  '/:id',
  protect,
  authorize('admin', 'superadmin'),
  requirePermission('manage_brands'),
  upload.single('logo'),
  (req, res, next) => {
    if (req.file) req.body.logo = `/uploads/${req.file.filename}`;
    next();
  },
  controller.updateBrand
);

router.delete('/:id', protect, authorize('admin', 'superadmin'), requirePermission('manage_brands'), controller.deleteBrand);

module.exports = router;
