const mongoose = require('mongoose');
const { slugify } = require('../utils/helpers');

const showroomSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Showroom name is required'], trim: true, maxlength: 140 },
    slug: { type: String, unique: true, lowercase: true, trim: true, index: true },
    brand: { type: mongoose.Schema.Types.ObjectId, ref: 'CarBrand', required: [true, 'Select the brand you sell'], index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', index: true },

    contactName: { type: String, trim: true, default: '', maxlength: 80 },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: '',
      match: [/^$|^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Enter a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      match: [/^$|^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'],
    },
    address: { type: String, trim: true, default: '', maxlength: 400 },
    city: { type: String, required: [true, 'City is required'], trim: true, index: true },
    state: { type: String, required: [true, 'State is required'], trim: true, index: true },
    pincode: { type: String, trim: true, default: '', match: [/^$|^\d{6}$/, 'Enter a valid 6-digit pincode'] },

    openingHours: { type: String, trim: true, default: '9:30 AM – 7:30 PM (Mon–Sat)' },
    description: { type: String, trim: true, default: '', maxlength: 600 },
    services: { type: [String], default: [] },

    isActive: { type: Boolean, default: true, index: true },
    isVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

showroomSchema.index({ brand: 1, state: 1, city: 1 });
showroomSchema.index({ createdAt: -1 });

showroomSchema.pre('validate', function setSlug(next) {
  if ((!this.slug || this.isModified('name') || this.isModified('city')) && this.name) {
    this.slug = slugify(`${this.name} ${this.city || ''}`).slice(0, 90);
  }
  next();
});

module.exports = mongoose.model('Showroom', showroomSchema);
