const express = require('express');
const { body } = require('express-validator');
const controller = require('../controllers/superAdminController');
const { protect, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

router.use(protect, authorize('superadmin'));

router.get('/dashboard', controller.getDashboard);
router.get('/overview', controller.getOverview);

router.get('/users', controller.getUsers);
router.post(
  '/users',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').trim().isEmail().withMessage('Valid email is required'),
    body('mobile').matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian mobile number'),
    body('password').optional().isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  validate,
  controller.createUser
);
router.put('/users/:id', controller.updateUser);
router.put('/users/:id/status', controller.updateUserStatus);
router.delete('/users/:id', controller.deleteUser);

router.get('/admins', controller.getAdmins);
router.post(
  '/admins',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').trim().isEmail().withMessage('Valid email is required'),
    body('mobile').matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian mobile number'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  validate,
  controller.createAdmin
);
router.put('/admins/:id', controller.updateAdmin);
router.put('/admins/:id/reset-password', controller.resetAdminPassword);
router.delete('/admins/:id', controller.deleteAdmin);

router.get('/reports', controller.getReports);
router.get('/activity-logs', controller.getActivityLogs);
router.get('/settings', controller.getSettings);
router.put('/settings', controller.updateSettings);

module.exports = router;
