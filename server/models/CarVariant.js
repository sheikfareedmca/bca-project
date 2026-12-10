const mongoose = require('mongoose');
const { FUEL_TYPES, TRANSMISSIONS } = require('../utils/constants');

const carVariantSchema = new mongoose.Schema(
  {
    car: { type: mongoose.Schema.Types.ObjectId, ref: 'Car', required: true, index: true },
    name: { type: String, required: [true, 'Variant name is required'], trim: true },
    fuelType: { type: String, enum: FUEL_TYPES, required: true },
    transmission: { type: String, enum: TRANSMISSIONS, required: true },
    seatingCapacity: { type: Number, default: 5, min: 2, max: 9 },
    pricePerDay: { type: Number, required: true, min: 0 },
    exShowroomPrice: { type: Number, default: 0, min: 0 },
    securityDeposit: { type: Number, default: 0, min: 0 },
    features: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

carVariantSchema.index({ car: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('CarVariant', carVariantSchema);
