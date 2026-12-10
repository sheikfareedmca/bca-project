const mongoose = require('mongoose');
const { BODY_TYPES, FUEL_TYPES, TRANSMISSIONS } = require('../utils/constants');

const upcomingCarSchema = new mongoose.Schema(
  {
    brand: { type: mongoose.Schema.Types.ObjectId, ref: 'CarBrand', required: true, index: true },
    modelName: { type: String, required: true, trim: true },
    variant: { type: String, default: 'Standard', trim: true },
    bodyType: { type: String, enum: BODY_TYPES, default: 'SUV' },
    image: { type: String, default: '' },
    images: { type: [String], default: [] },
    expectedLaunchDate: { type: Date, required: true },
    expectedArrivalDate: { type: Date },
    expectedPrice: { type: Number, required: true, min: 0 },
    fuelType: { type: String, enum: FUEL_TYPES, required: true },
    transmission: { type: String, enum: TRANSMISSIONS, required: true },
    seatingCapacity: { type: Number, default: 5, min: 2, max: 9 },
    specifications: {
      engine: { type: String, default: '' },
      mileage: { type: String, default: '' },
      power: { type: String, default: '' },
      safety: { type: String, default: '' },
      infotainment: { type: String, default: '' },
    },
    description: { type: String, default: '', maxlength: 2000 },
    preBookingStartDate: { type: Date },
    preBookingEndDate: { type: Date },
    preBookingStatus: { type: String, enum: ['Open', 'Closed', 'Coming Soon'], default: 'Coming Soon', index: true },
    tokenAmount: { type: Number, default: 25000, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

upcomingCarSchema.index({ brand: 1, modelName: 1 }, { unique: true });

module.exports = mongoose.model('UpcomingCar', upcomingCarSchema);
