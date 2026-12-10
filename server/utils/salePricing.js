/**
 * Pricing helpers for the new-car sales module.
 *
 * Every rupee amount shown on the buy-a-car pages is recomputed here on the
 * server before an order is stored, so the client can never send its own
 * prices. The numbers are transparent estimates for the Indian market:
 * ex-showroom price + state RTO/road tax + insurance + accessories + handling.
 */

/** State-wise road tax / RTO registration rates (indicative). */
const RTO_RATES = {
  Delhi: 0.08,
  Maharashtra: 0.11,
  Karnataka: 0.13,
  'Tamil Nadu': 0.1,
  Telangana: 0.12,
  'Andhra Pradesh': 0.12,
  Gujarat: 0.06,
  Kerala: 0.1,
  Rajasthan: 0.1,
  'Madhya Pradesh': 0.09,
  'Uttar Pradesh': 0.08,
  Haryana: 0.08,
  Punjab: 0.09,
  'West Bengal': 0.1,
  Odisha: 0.09,
  Bihar: 0.09,
  Jharkhand: 0.09,
  Chhattisgarh: 0.09,
  Goa: 0.09,
  Assam: 0.09,
  Uttarakhand: 0.09,
  'Himachal Pradesh': 0.08,
  Chandigarh: 0.08,
};

const DEFAULT_RTO_RATE = 0.09;
const INSURANCE_RATE = 0.035;
const HANDLING_CHARGES = 6500;

const ACCESSORY_PACKAGES = {
  none: 0,
  basic: 15000,
  premium: 40000,
};

/** Approximate ex-showroom multiplier applied to the daily rental price. */
const BODY_PRICE_MULTIPLIER = {
  Hatchback: 330,
  Sedan: 380,
  'Compact SUV': 400,
  SUV: 420,
  'MUV / MPV': 400,
  'Luxury Sedan': 400,
  'Luxury SUV': 400,
  'Sports Car': 450,
  'Electric Vehicle': 420,
  'Hybrid Vehicle': 400,
  'Commercial Vehicle': 400,
};

const CAR_COLOURS = [
  'Pearl White',
  'Midnight Black',
  'Titanium Grey',
  'Silver Metallic',
  'Royal Blue',
  'Crimson Red',
  'Forest Green',
  'Bronze Brown',
];

const roundTo = (value, step = 1000) => Math.round(Number(value || 0) / step) * step;

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};

/** Derives a realistic ex-showroom price for cars created without one. */
const estimateExShowroomPrice = (rentalPricePerDay, bodyType) => {
  const multiplier = BODY_PRICE_MULTIPLIER[bodyType] || 400;
  return roundTo(toNumber(rentalPricePerDay) * multiplier, 1000);
};

/**
 * Builds the full on-road price breakdown for a new car order.
 * @returns {{exShowroomPrice:number,rtoRate:number,registrationCharges:number,
 *   insuranceCharges:number,accessoriesCharges:number,handlingCharges:number,
 *   onRoadPrice:number,bookingAmount:number}}
 */
const calculateSalePricing = ({ exShowroomPrice, state, insurance = true, accessories = 'none' }) => {
  const base = toNumber(exShowroomPrice);
  const rtoRate = RTO_RATES[state] ?? DEFAULT_RTO_RATE;
  const registrationCharges = roundTo(base * rtoRate, 100);
  const insuranceCharges = insurance ? roundTo(base * INSURANCE_RATE, 100) : 0;
  const accessoriesCharges = ACCESSORY_PACKAGES[accessories] ?? 0;
  const handlingCharges = base > 0 ? HANDLING_CHARGES : 0;
  const onRoadPrice = base + registrationCharges + insuranceCharges + accessoriesCharges + handlingCharges;
  const bookingAmount = base > 0 ? Math.min(100000, Math.max(11000, roundTo(base * 0.01, 1000))) : 0;

  return {
    exShowroomPrice: base,
    rtoRate,
    registrationCharges,
    insuranceCharges,
    accessoriesCharges,
    handlingCharges,
    onRoadPrice,
    bookingAmount,
  };
};

module.exports = {
  RTO_RATES,
  DEFAULT_RTO_RATE,
  INSURANCE_RATE,
  HANDLING_CHARGES,
  ACCESSORY_PACKAGES,
  CAR_COLOURS,
  estimateExShowroomPrice,
  calculateSalePricing,
};
