const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    mobile: {
      type: String,
      required: true,
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'],
    },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, default: 'admin', enum: ['admin'] },
    // When set, this admin is a showroom owner and only manages that showroom.
    showroom: { type: mongoose.Schema.Types.ObjectId, ref: 'Showroom', index: true },
    permissions: {
      type: [String],
      enum: [
        'manage_brands',
        'manage_cars',
        'manage_upcoming',
        'manage_bookings',
        'manage_prebookings',
        'manage_customers',
        'view_reports',
      ],
      default: ['manage_brands', 'manage_cars', 'manage_upcoming', 'manage_bookings', 'manage_prebookings', 'manage_customers', 'view_reports'],
    },
    isActive: { type: Boolean, default: true },
    lastLogin: { type: Date },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'SuperAdmin' },
  },
  { timestamps: true }
);

adminSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  return next();
});

adminSchema.methods.matchPassword = function matchPassword(entered) {
  return bcrypt.compare(entered, this.password);
};

module.exports = mongoose.model('Admin', adminSchema);
