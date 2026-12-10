const crypto = require('crypto');
const User = require('../models/User');
const Admin = require('../models/Admin');
const SuperAdmin = require('../models/SuperAdmin');
const SystemSetting = require('../models/SystemSetting');
const { asyncHandler, ApiError, logActivity, createNotification } = require('../utils/helpers');
const { signToken, sendAuthCookie, clearAuthCookie } = require('../utils/token');

const publicUser = (user, role) => {
  const linkedShowroom = user.showroom && user.showroom.name ? user.showroom : null;

  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    mobile: user.mobile,
    dob: user.dob,
    gender: user.gender,
    state: user.state,
    city: user.city,
    address: user.address,
    drivingLicence: user.drivingLicence,
    isActive: user.isActive,
    createdAt: user.createdAt,
    permissions: user.permissions,
    role: role || user.role,
    showroom: linkedShowroom ? String(linkedShowroom._id) : null,
    showroomName: linkedShowroom ? linkedShowroom.name : null,
    showroomCity: linkedShowroom ? linkedShowroom.city : null,
  };
};

/** POST /api/auth/register */
const register = asyncHandler(async (req, res) => {
  const { name, email, mobile, dob, gender, state, city, address, password } = req.body;

  const existing = await User.findOne({ email: String(email).toLowerCase() });
  if (existing) throw new ApiError(409, 'An account with this email address already exists.');

  const user = await User.create({
    name,
    email,
    mobile,
    dob: dob || undefined,
    gender: gender || '',
    state,
    city,
    address,
    password,
  });

  const token = signToken(user._id, 'user');
  sendAuthCookie(res, token);

  await createNotification({
    user: user._id,
    title: 'Welcome to Indian Car Booking',
    message: 'Your account is ready. Browse our fleet and book your first self-drive car.',
    type: 'account',
    link: '/cars',
  });

  res.status(201).json({ success: true, message: 'Registration successful.', token, user: publicUser(user, 'user') });
});

const loginAccount = async (Model, email, password) => {
  const account = await Model.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!account) return null;
  const matches = await account.matchPassword(password);
  if (!matches) return null;
  return account;
};

/** POST /api/auth/login — customer login */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await loginAccount(User, email, password);
  if (!user) throw new ApiError(401, 'Invalid email or password.');
  if (!user.isActive) throw new ApiError(403, 'Your account has been deactivated. Please contact support.');
  if (user.isBlocked) throw new ApiError(403, 'Your account is blocked. Please contact support.');

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken(user._id, 'user');
  sendAuthCookie(res, token);
  res.json({ success: true, message: 'Signed in successfully.', token, user: publicUser(user, 'user') });
});

/** POST /api/auth/admin/login */
const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const admin = await loginAccount(Admin, email, password);
  if (!admin) throw new ApiError(401, 'Invalid admin credentials.');
  if (!admin.isActive) throw new ApiError(403, 'This admin account is deactivated. Contact the super admin.');

  admin.lastLogin = new Date();
  await admin.save({ validateBeforeSave: false });
  await admin.populate('showroom', 'name slug city state');

  const token = signToken(admin._id, 'admin');
  sendAuthCookie(res, token);

  await logActivity({
    req: { user: admin, ip: req.ip },
    actor: admin._id,
    actorModel: 'Admin',
    actorName: admin.name,
    role: 'admin',
    action: 'ADMIN_LOGIN',
    description: `Admin ${admin.name} signed in.`,
  });

  res.json({ success: true, message: 'Admin signed in successfully.', token, user: publicUser(admin, 'admin') });
});

/** POST /api/auth/superadmin/login */
const superAdminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const superAdmin = await loginAccount(SuperAdmin, email, password);
  if (!superAdmin) throw new ApiError(401, 'Invalid super admin credentials.');
  if (!superAdmin.isActive) throw new ApiError(403, 'This super admin account is deactivated.');

  superAdmin.lastLogin = new Date();
  await superAdmin.save({ validateBeforeSave: false });

  const token = signToken(superAdmin._id, 'superadmin');
  sendAuthCookie(res, token);

  await logActivity({
    req: { user: superAdmin, ip: req.ip },
    actor: superAdmin._id,
    actorModel: 'SuperAdmin',
    actorName: superAdmin.name,
    role: 'superadmin',
    action: 'SUPERADMIN_LOGIN',
    description: `Super admin ${superAdmin.name} signed in.`,
  });

  res.json({ success: true, message: 'Super admin signed in successfully.', token, user: publicUser(superAdmin, 'superadmin') });
});

/** GET /api/auth/me */
const getMe = asyncHandler(async (req, res) => {
  const settings = await SystemSetting.getSettings();
  res.json({ success: true, user: publicUser(req.user, req.user.role), settings: { siteName: settings.siteName, logo: settings.logo } });
});

/** POST /api/auth/logout */
const logout = asyncHandler(async (req, res) => {
  if (req.user && (req.user.role === 'admin' || req.user.role === 'superadmin')) {
    await logActivity({
      req,
      action: req.user.role === 'admin' ? 'ADMIN_LOGOUT' : 'SUPERADMIN_LOGOUT',
      description: `${req.user.name} signed out.`,
    });
  }
  clearAuthCookie(res);
  res.json({ success: true, message: 'Signed out successfully.' });
});

/** PUT /api/auth/profile */
const updateProfile = asyncHandler(async (req, res) => {
  const { name, mobile, dob, gender, state, city, address, drivingLicence } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, 'User not found.');

  if (name !== undefined) user.name = name;
  if (mobile !== undefined) user.mobile = mobile;
  if (dob !== undefined) user.dob = dob || undefined;
  if (gender !== undefined) user.gender = gender;
  if (state !== undefined) user.state = state;
  if (city !== undefined) user.city = city;
  if (address !== undefined) user.address = address;
  if (drivingLicence !== undefined) user.drivingLicence = drivingLicence;

  await user.save();
  res.json({ success: true, message: 'Profile updated successfully.', user: publicUser(user, 'user') });
});

/** PUT /api/auth/change-password */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!user) throw new ApiError(404, 'User not found.');

  const matches = await user.matchPassword(currentPassword);
  if (!matches) throw new ApiError(400, 'Current password is incorrect.');

  user.password = newPassword;
  await user.save();
  res.json({ success: true, message: 'Password changed successfully.' });
});

/** POST /api/auth/forgot-password */
const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email).toLowerCase() });
  const response = {
    success: true,
    message: 'If an account exists for that email, a password reset link has been generated.',
  };

  if (!user) return res.json(response);

  const resetToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  // A transactional email provider can be plugged in here. During development
  // the token is returned so the flow can be completed without email setup.
  if (process.env.NODE_ENV !== 'production') {
    response.resetToken = resetToken;
    response.resetUrl = `/reset-password/${resetToken}`;
  }

  await logActivity({
    action: 'PASSWORD_RESET_REQUESTED',
    description: `Password reset requested for ${user.email}.`,
    entity: 'User',
    entityId: user._id,
    role: 'user',
  });

  return res.json(response);
});

/** POST /api/auth/reset-password/:token */
const resetPassword = asyncHandler(async (req, res) => {
  const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashed,
    resetPasswordExpires: { $gt: Date.now() },
  }).select('+password');

  if (!user) throw new ApiError(400, 'Password reset link is invalid or has expired.');

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  await createNotification({
    user: user._id,
    title: 'Password changed',
    message: 'Your password was reset successfully. If this was not you, contact support immediately.',
    type: 'account',
  });

  res.json({ success: true, message: 'Password reset successfully. You can now sign in.' });
});

module.exports = {
  register,
  login,
  adminLogin,
  superAdminLogin,
  getMe,
  logout,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
};
