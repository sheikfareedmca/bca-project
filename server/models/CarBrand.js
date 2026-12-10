const mongoose = require('mongoose');
const { slugify } = require('../utils/helpers');

const carBrandSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Brand name is required'], unique: true, trim: true },
    slug: { type: String, unique: true, lowercase: true, trim: true },
    country: { type: String, default: 'India', trim: true },
    logo: { type: String, default: '' },
    description: { type: String, default: '', maxlength: 600 },
    officialWebsite: { type: String, default: '', trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

carBrandSchema.pre('validate', function setSlug(next) {
  if (!this.slug && this.name) this.slug = slugify(this.name);
  next();
});

module.exports = mongoose.model('CarBrand', carBrandSchema);
