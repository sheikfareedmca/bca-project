const express = require('express');
const controller = require('../controllers/adminController');
const statsController = require('../controllers/statsController');
const { protect, authorize, requirePermission } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('admin', 'superadmin'));

router.get('/dashboard', controller.getDashboard);
router.get('/badge', statsController.getApprovalBadge);
router.get('/customers', requirePermission('manage_customers'), controller.getCustomers);
router.get('/customers/:id', requirePermission('manage_customers'), controller.getCustomerById);
router.put('/customers/:id/status', requirePermission('manage_customers'), controller.updateCustomerStatus);
router.get('/reports', requirePermission('view_reports'), controller.getReports);
router.get('/brands-summary', controller.getBrandSummary);

module.exports = router;
