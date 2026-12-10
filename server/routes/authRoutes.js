const express = require('express');
const { body } = require('express-validator');
const controller = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimit');

const router = express.Router();

const passwordRule = body('password')
  .isLength({ min: 6 })
  .withMessage('Password must be at least 6 characters long');

router.post(
  '/register',
  authLimiter,
  [
    body('name').trim().notEmpty().withMessage('Full name is required').isLength({ max: 80 }),
    body('email').trim().isEmail().withMessage('Enter a valid email address').normalizeEmail(),
    body('mobile')
      .trim()
      .matches(/^[6-9]\d{9}$/)
      .withMessage('Enter a valid 10-digit Indian mobile number'),
    body('dob').optional({ values: 'falsy' }).isISO8601().withMessage('Enter a valid date of birth'),
    body('state').trim().notEmpty().withMessage('State is required'),
    body('city').trim().notEmpty().withMessage('City is required'),
    body('address').trim().notEmpty().withMessage('Full address is required'),
    passwordRule,
    body('confirmPassword')
      .custom((value, { req }) => value === req.body.password)
      .withMessage('Passwords do not match'),
  ],
  validate,
  controller.register
);

router.post(
  '/login',
  authLimiter,
  [
    body('email').trim().isEmail().withMessage('Enter a valid email address'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  controller.login
);

router.post(
  '/admin/login',
  authLimiter,
  [
    body('email').trim().isEmail().withMessage('Enter a valid email address'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  controller.adminLogin
);

router.post(
  '/superadmin/login',
  authLimiter,
  [
    body('email').trim().isEmail().withMessage('Enter a valid email address'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  controller.superAdminLogin
);

router.post('/logout', protect, controller.logout);
router.get('/me', protect, controller.getMe);

router.put(
  '/profile',
  protect,
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('mobile')
      .optional()
      .matches(/^[6-9]\d{9}$/)
      .withMessage('Enter a valid 10-digit Indian mobile number'),
  ],
  validate,
  controller.updateProfile
);

router.put(
  '/change-password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
  ],
  validate,
  controller.changePassword
);

router.post(
  '/forgot-password',
  authLimiter,
  [body('email').trim().isEmail().withMessage('Enter a valid email address')],
  validate,
  controller.forgotPassword
);

router.post(
  '/reset-password/:token',
  authLimiter,
  [passwordRule, body('confirmPassword').custom((value, { req }) => value === req.body.password).withMessage('Passwords do not match')],
  validate,
  controller.resetPassword
);

module.exports = router;
