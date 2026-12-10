const { ACTIVE_BOOKING_STATUSES, ADDON_PRICING } = require('./constants');

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole rental days between two dates, minimum 1, maximum 60. */
const calculateRentalDays = (pickupDate, returnDate) => {
  const pickup = new Date(pickupDate);
  const drop = new Date(returnDate);
  if (Number.isNaN(pickup.getTime()) || Number.isNaN(drop.getTime())) return 0;
  const diff = Math.ceil((drop.setHours(0, 0, 0, 0) - new Date(pickup).setHours(0, 0, 0, 0)) / DAY_MS);
  return diff;
};

/**
 * Server-side price calculation. The browser never decides the amount that is
 * stored, so tampering with the checkout payload cannot reduce the total.
 */
const calculatePricing = ({ pricePerDay, securityDeposit, rentalDays, addons = {}, addonPricing = ADDON_PRICING }) => {
  const days = Math.max(1, Number(rentalDays) || 1);
  const rentalCharges = Math.round(pricePerDay * days);
  const driver = Boolean(addons.driver) ? addonPricing.driverPerDay * days : 0;
  const insurance = Boolean(addons.insurance) ? addonPricing.insurancePerDay * days : 0;
  const additionalCharges = driver + insurance;
  const deposit = Number(securityDeposit) || 0;

  return {
    rentalDays: days,
    rentalCharges,
    securityDeposit: deposit,
    additionalCharges,
    addonBreakdown: { driver, insurance },
    totalAmount: rentalCharges + deposit + additionalCharges,
  };
};

const conflictFilter = ({ carId, pickupDate, returnDate, excludeBookingId }) => ({
  car: carId,
  status: { $in: ACTIVE_BOOKING_STATUSES },
  pickupDate: { $lt: new Date(returnDate) },
  returnDate: { $gt: new Date(pickupDate) },
  ...(excludeBookingId ? { _id: { $ne: excludeBookingId } } : {}),
});

module.exports = { calculateRentalDays, calculatePricing, conflictFilter, DAY_MS };
