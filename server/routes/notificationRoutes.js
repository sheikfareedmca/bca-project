const express = require('express');
const controller = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, controller.getMyNotifications);
router.put('/read-all', protect, controller.markAllAsRead);
router.put('/:id/read', protect, controller.markAsRead);
router.delete('/:id', protect, controller.deleteNotification);

module.exports = router;
