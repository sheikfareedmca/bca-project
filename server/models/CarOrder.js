const mongoose = require('mongoose');
const { SALE_ORDER_STATUSES } = require('../utils/constants');

const carOrderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    car: { type: mongoose.Schema.Types.ObjectId, ref: 'Car', required: true, index: true },
    variant: { type: mongoose.Schema.Types.ObjectId, ref: 'CarVariant' },
    // Showroom responsible for confirming, allocating and delivering this order.
    showroom: { type: mongoose.Schema.Types.ObjectId, ref: 'Showroom', index: true },
    colour: { type: String, required: [true, 'Select a colour'], trim: true },

    customerName: { type: String, required: [true, 'Customer name is required'], trim: true },
    mobile: { type: String, required: true, trim: true, match: [/^[6-9]\d{9}$/, 'Enter a valid Indian mobile number'] },
    email: { type: String, required: true, trim: true, lowercase: true },

    deliveryState: { type: String, required: true, trim: true },
    deliveryCity: { type: String, required: true, trim: true },

    exShowroomPrice: { type: Number, required: true, min: 0 },
    registrationCharges: { type: Number, default: 0, min: 0 },
    insuranceCharges: { type: Number, default: 0, min: 0 },
    accessoriesCharges: { type: Number, default: 0, min: 0 },
    handlingCharges: { type: Number, default: 0, min: 0 },
    onRoadPrice: { type: Number, required: true, min: 0 },
    bookingAmount: { type: Number, required: true, min: 0 },

    accessories: { type: String, enum: ['none', 'basic', 'premium'], default: 'none' },
    insurance: { type: Boolean, default: true },

    status: { type: String, enum: SALE_ORDER_STATUSES, default: 'Pending', index: true },
    paymentStatus: { type: String, enum: ['Pending', 'Paid', 'Refunded'], default: 'Pending', index: true },
    adminNote: { type: String, default: '' },
    cancelledReason: { type: String, default: '' },
    expectedDeliveryDate: { type: Date },
    confirmedBy: { type: mongoose.Schema.Types.ObjectId },
    confirmedAt: { type: Date },
    deliveredAt: { type: Date },
  },
  { timestamps: true }
);

carOrderSchema.index({ createdAt: -1 });
carOrderSchema.index({ car: 1, status: 1 });

module.exports = mongoose.model('CarOrder', carOrderSchema);
