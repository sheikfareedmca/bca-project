const mongoose = require('mongoose');
const { BOOKING_STATUSES, PAYMENT_STATUSES } = require('../utils/constants');

const bookingSchema = new mongoose.Schema(
  {
    bookingId: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    car: { type: mongoose.Schema.Types.ObjectId, ref: 'Car', required: true, index: true },
    variant: { type: mongoose.Schema.Types.ObjectId, ref: 'CarVariant' },

    pickupDate: { type: Date, required: true },
    returnDate: { type: Date, required: true },
    pickupTime: { type: String, required: true },
    pickupLocation: { type: String, required: true, trim: true },
    dropLocation: { type: String, required: true, trim: true },

    customerName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true, match: [/^[6-9]\d{9}$/, 'Enter a valid Indian mobile number'] },
    drivingLicence: { type: String, required: true, trim: true, uppercase: true },

    rentalDays: { type: Number, required: true, min: 1 },
    pricePerDay: { type: Number, required: true, min: 0 },
    rentalCharges: { type: Number, required: true, min: 0 },
    securityDeposit: { type: Number, default: 0, min: 0 },
    additionalCharges: { type: Number, default: 0, min: 0 },
    addons: {
      driver: { type: Boolean, default: false },
      insurance: { type: Boolean, default: false },
    },
    totalAmount: { type: Number, required: true, min: 0 },

    status: { type: String, enum: BOOKING_STATUSES, default: 'Pending', index: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'Unpaid', index: true },
    paymentMethod: { type: String, default: '' },
    adminNote: { type: String, default: '' },
    cancellationReason: { type: String, default: '' },
    approvedBy: { type: mongoose.Schema.Types.ObjectId },
    approvedAt: { type: Date },
    deliveredAt: { type: Date },
    returnedAt: { type: Date },
    convertedFrom: { type: mongoose.Schema.Types.ObjectId, ref: 'PreBooking' },
  },
  { timestamps: true }
);

bookingSchema.index({ car: 1, pickupDate: 1, returnDate: 1 });
bookingSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);
