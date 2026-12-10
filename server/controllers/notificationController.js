const Notification = require('../models/Notification');
const { asyncHandler, ApiError } = require('../utils/helpers');

/** GET /api/notifications */
const getMyNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100);
  const unread = await Notification.countDocuments({ user: req.user._id, isRead: false });
  res.json({ success: true, count: notifications.length, unread, notifications });
});

/** PUT /api/notifications/:id/read */
const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { isRead: true },
    { new: true }
  );
  if (!notification) throw new ApiError(404, 'Notification not found.');
  res.json({ success: true, message: 'Notification marked as read.', notification });
});

/** PUT /api/notifications/read-all */
const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  res.json({ success: true, message: 'All notifications marked as read.' });
});

/** DELETE /api/notifications/:id */
const deleteNotification = asyncHandler(async (req, res) => {
  const result = await Notification.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!result) throw new ApiError(404, 'Notification not found.');
  res.json({ success: true, message: 'Notification deleted.' });
});

module.exports = { getMyNotifications, markAsRead, markAllAsRead, deleteNotification };
