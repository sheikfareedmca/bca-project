const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Admin = require('../models/Admin');
const SuperAdmin = require('../models/SuperAdmin');
const { COOKIE_NAME } = require('../utils/token');
const { asyncHandler, ApiError } = require('../utils/helpers');

const modelsByRole = {
  user: User,
  admin: Admin,
  superadmin: SuperAdmin,
};

const readToken = (req) => {
  if (req.cookies && req.cookies[COOKIE_NAME]) return req.cookies[COOKIE_NAME];
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  return null;
};

/** Verify the JWT and attach the correct account document to req.user. */
const protect = asyncHandler(async (req, res, next) => {
  const token = readToken(req);
  if (!token) throw new ApiError(401, 'Not authorised. Please sign in to continue.');

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret_change_me');
  } catch (error) {
    throw new ApiError(401, 'Session expired or invalid. Please sign in again.');
  }

  const Model = modelsByRole[decoded.role];
  if (!Model) throw new ApiError(401, 'Invalid account role.');

  const account = await Model.findById(decoded.id).select('-password');
  if (!account) throw new ApiError(401, 'Account no longer exists.');
  if (!account.isActive) throw new ApiError(403, 'This account has been deactivated. Contact support.');
  if (account.isBlocked) throw new ApiError(403, 'This account is blocked. Contact support.');

  // Showroom owners need their business profile on every request for scoping.
  if (decoded.role === 'admin' && account.showroom) {
    await account.populate('showroom', 'name slug city state isActive');
  }

  req.user = account;
  req.userRole = decoded.role;
  next();
});

const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return next(new ApiError(401, 'Not authorised.'));
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action.'));
  }
  return next();
};

const requirePermission = (permission) => (req, res, next) => {
  if (req.user && req.user.role === 'superadmin') return next();
  if (req.user && Array.isArray(req.user.permissions) && req.user.permissions.includes(permission)) return next();
  return next(new ApiError(403, `Missing permission: ${permission}`));
};

/** Attach the account when a valid token exists but never reject the request. */
const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = readToken(req);
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret_change_me');
    const Model = modelsByRole[decoded.role];
    if (Model) {
      const account = await Model.findById(decoded.id).select('-password');
      if (account && account.isActive) {
        req.user = account;
        req.userRole = decoded.role;
      }
    }
  } catch (error) {
    // ignore invalid tokens for public endpoints
  }
  return next();
});

module.exports = { protect, authorize, requirePermission, optionalAuth };
