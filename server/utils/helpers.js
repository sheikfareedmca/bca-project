const ActivityLog = require('../models/ActivityLog');

/** Wraps async route handlers so rejected promises reach the error middleware. */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

class ApiError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

/** Human friendly, collision-resistant reference such as ICB-K3F9A-482. */
const generateReference = (prefix) => {
  const stamp = Date.now().toString(36).toUpperCase().slice(-5);
  const rand = Math.floor(100 + Math.random() * 900);
  return `${prefix}-${stamp}${rand}`;
};

const slugify = (value = '') =>
  value
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const escapeRegex = (value = '') => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Persist an activity log entry. Never throws: logging must not break a
 * successful business operation.
 */
const logActivity = async ({ req, actor, actorModel, role, action, description, entity, entityId }) => {
  try {
    await ActivityLog.create({
      actor: actor || (req && req.user && req.user._id),
      actorModel: actorModel || (req && req.user && req.user.role === 'superadmin' ? 'SuperAdmin' : req && req.user && req.user.role === 'admin' ? 'Admin' : 'User'),
      actorName: (req && req.user && req.user.name) || 'System',
      role: role || (req && req.user && req.user.role) || 'system',
      action,
      description,
      entity,
      entityId: entityId ? String(entityId) : undefined,
      ip: (req && (req.ip || req.connection.remoteAddress)) || '',
    });
  } catch (error) {
    console.error('Activity log failed:', error.message);
  }
};

const createNotification = async ({ user, title, message, type = 'system', link = '' }) => {
  try {
    const Notification = require('../models/Notification');
    await Notification.create({ user, title, message, type, link });
  } catch (error) {
    console.error('Notification failed:', error.message);
  }
};

module.exports = { asyncHandler, ApiError, generateReference, slugify, escapeRegex, logActivity, createNotification };
