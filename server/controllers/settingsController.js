const SystemSetting = require('../models/SystemSetting');
const { asyncHandler } = require('../utils/helpers');
const { INDIAN_STATES, BODY_TYPES, FUEL_TYPES, TRANSMISSIONS, ADDON_PRICING } = require('../utils/constants');

/** GET /api/settings/public */
const getPublicSettings = asyncHandler(async (req, res) => {
  const settings = await SystemSetting.getSettings();
  res.json({
    success: true,
    settings: {
      siteName: settings.siteName,
      tagline: settings.tagline,
      logo: settings.logo,
      contactEmail: settings.contactEmail,
      contactPhone: settings.contactPhone,
      address: settings.address,
      bookingPolicies: settings.bookingPolicies,
      cancellationPolicies: settings.cancellationPolicies,
      securityDeposit: settings.securityDeposit,
      rentalPricing: settings.rentalPricing,
      social: settings.social,
    },
  });
});

/** GET /api/settings/meta — lists used by registration and filters */
const getMeta = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    meta: {
      states: INDIAN_STATES,
      bodyTypes: BODY_TYPES,
      fuelTypes: FUEL_TYPES,
      transmissions: TRANSMISSIONS,
      addonPricing: ADDON_PRICING,
    },
  });
});

module.exports = { getPublicSettings, getMeta };
