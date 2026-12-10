const mongoose = require('mongoose');
const { slugify } = require('../utils/helpers');
const { BODY_TYPES, FUEL_TYPES, TRANSMISSIONS, CAR_STATUSES, AVAILABILITY_STATUSES } = require('../utils/constants');
const { estimateExShowroomPrice } = require('../utils/salePricing');

const carSchema = new mongoose.Schema(
  {
    brand: { type: mongoose.Schema.Types.ObjectId, ref: 'CarBrand', required: [true, 'Brand is required'], index: true },
    modelName: { type: String, required: [true, 'Model name is required'], trim: true },
    slug: { type: String, lowercase: true, trim: true },
    bodyType: { type: String, required: true, enum: BODY_TYPES },
    fuelType: { type: String, required: true, enum: FUEL_TYPES },
    transmission: { type: String, required: true, enum: TRANSMISSIONS },
    seatingCapacity: { type: Number, required: true, min: 2, max: 9 },
    manufacturingYear: { type: Number, required: true, min: 1990, max: 2030 },
    engineCapacity: { type: String, default: '', trim: true },
    mileage: { type: String, default: '', trim: true },
    power: { type: String, default: '', trim: true },
    torque: { type: String, default: '', trim: true },
    features: { type: [String], default: [] },
    images: { type: [String], default: [] },
    rentalPricePerDay: { type: Number, required: true, min: 0 },
    exShowroomPrice: { type: Number, default: 0, min: 0, index: true },
    isForSale: { type: Boolean, default: true, index: true },
    colors: { type: [String], default: [] },
    securityDeposit: { type: Number, default: 5000, min: 0 },
    availabilityStatus: { type: String, enum: AVAILABILITY_STATUSES, default: 'Available', index: true },
    status: { type: String, enum: CAR_STATUSES, default: 'current', index: true },
    description: { type: String, default: '', maxlength: 2000 },
    rating: { type: Number, default: 4.5, min: 0, max: 5 },
    isFeatured: { type: Boolean, default: false },
    totalBookings: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId },
  },
  { timestamps: true }
);

carSchema.index({ brand: 1, modelName: 1 }, { unique: true });
carSchema.index({ rentalPricePerDay: 1 });
carSchema.index({ bodyType: 1, fuelType: 1 });
carSchema.index({ modelName: 'text', description: 'text' });

carSchema.pre('validate', function setSlug(next) {
  if (this.modelName) this.slug = slugify(this.modelName);
  // Every car is sellable: fall back to an estimated ex-showroom price when an
  // admin has not entered one so the buy-a-car catalogue is never incomplete.
  if (!this.exShowroomPrice) this.exShowroomPrice = estimateExShowroomPrice(this.rentalPricePerDay, this.bodyType);
  next();
});

module.exports = mongoose.model('Car', carSchema);
