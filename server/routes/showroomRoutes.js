const express = require('express');
const { body } = require('express-validator');
const controller = require('../controllers/showroomController');
const { protect, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

const phoneRule = body('phone').optional({ values: 'falsy' }).matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian mobile number');
const emailRule = body('email').optional({ values: 'falsy' }).isEmail().withMessage('Enter a valid email address').normalizeEmail();
const pincodeRule = body('pincode').optional({ values: 'falsy' }).matches(/^\d{6}$/).withMessage('Enter a valid 6-digit pincode');

router.get('/meta', controller.getMeta);
router.get('/', controller.listShowrooms);

router.get('/mine', protect, authorize('admin'), controller.getMyShowroom);
router.put('/mine', protect, authorize('admin'), [phoneRule, emailRule, pincodeRule], validate, controller.updateMyShowroom);

router.get('/admin/all', protect, authorize('superadmin'), controller.getShowroomsForAdmin);

router.post(
  '/',
  protect,
  authorize('superadmin'),
  [
    body('name').trim().notEmpty().withMessage('Showroom name is required'),
    body('brand').isMongoId().withMessage('Select a valid car brand'),
    body('city').trim().notEmpty().withMessage('City is required'),
    body('state').trim().notEmpty().withMessage('State is required'),
    body('owner').optional({ values: 'falsy' }).isMongoId().withMessage('Select a valid owner account'),
    phoneRule,
    emailRule,
    pincodeRule,
  ],
  validate,
  controller.createShowroom
);

router.put(
  '/:id',
  protect,
  authorize('superadmin'),
  [body('brand').optional({ values: 'falsy' }).isMongoId().withMessage('Select a valid car brand'), phoneRule, emailRule, pincodeRule],
  validate,
  controller.updateShowroom
);
router.delete('/:id', protect, authorize('superadmin'), controller.deleteShowroom);

router.get('/:idOrSlug', controller.getShowroom);

module.exports = router;
