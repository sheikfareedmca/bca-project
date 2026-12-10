const mongoose = require('mongoose');
const { DEFAULT_SETTINGS } = require('../utils/constants');

const systemSettingSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'global' },
    siteName: { type: String, default: DEFAULT_SETTINGS.siteName },
    tagline: { type: String, default: DEFAULT_SETTINGS.tagline },
    logo: { type: String, default: '' },
    contactEmail: { type: String, default: DEFAULT_SETTINGS.contactEmail },
    contactPhone: { type: String, default: DEFAULT_SETTINGS.contactPhone },
    address: { type: String, default: DEFAULT_SETTINGS.address },
    bookingPolicies: { type: String, default: DEFAULT_SETTINGS.bookingPolicies },
    cancellationPolicies: { type: String, default: DEFAULT_SETTINGS.cancellationPolicies },
    securityDeposit: { type: Number, default: DEFAULT_SETTINGS.securityDeposit },
    rentalPricing: {
      driverPerDay: { type: Number, default: DEFAULT_SETTINGS.rentalPricing.driverPerDay },
      insurancePerDay: { type: Number, default: DEFAULT_SETTINGS.rentalPricing.insurancePerDay },
      minRentalDays: { type: Number, default: DEFAULT_SETTINGS.rentalPricing.minRentalDays },
    },
    notifications: {
      email: { type: Boolean, default: true },
      sms: { type: Boolean, default: true },
      whatsapp: { type: Boolean, default: false },
    },
    social: {
      instagram: { type: String, default: '' },
      facebook: { type: String, default: '' },
      x: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

systemSettingSchema.statics.getSettings = async function getSettings() {
  let settings = await this.findOne({ key: 'global' });
  if (!settings) settings = await this.create({ key: 'global' });
  return settings;
};

module.exports = mongoose.model('SystemSetting', systemSettingSchema);
