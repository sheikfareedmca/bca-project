const mongoose = require('mongoose');
const { PREBOOKING_STATUSES } = require('../utils/constants');

const preBookingSchema = new mongoose.Schema(
  {
    preBookingId: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    upcomingCar: { type: mongoose.Schema.Types.ObjectId, ref: 'UpcomingCar', required: true, index: true },
    preferredVariant: { type: String, default: '' },
    state: { type: String, required: true },
    city: { type: String, required: true },
    mobile: { type: String, required: true, match: [/^[6-9]\d{9}$/, 'Enter a valid Indian mobile number'] },
    expectedDeliveryDate: { type: Date },
    tokenAmount: { type: Number, default: 0, min: 0 },
    notes: { type: String, default: '', maxlength: 500 },
    status: { type: String, enum: PREBOOKING_STATUSES, default: 'Pending', index: true },
    adminNote: { type: String, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId },
    reviewedAt: { type: Date },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
  },
  { timestamps: true }
);

preBookingSchema.index({ user: 1, upcomingCar: 1 }, { unique: true });
preBookingSchema.index({ createdAt: -1 });

module.exports = mongoose.model('PreBooking', preBookingSchema);
