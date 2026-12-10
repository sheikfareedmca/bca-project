const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];

const BODY_TYPES = [
  'Hatchback',
  'Sedan',
  'SUV',
  'Compact SUV',
  'MUV / MPV',
  'Luxury Sedan',
  'Luxury SUV',
  'Sports Car',
  'Electric Vehicle',
  'Hybrid Vehicle',
  'Commercial Vehicle',
];

const FUEL_TYPES = ['Petrol', 'Diesel', 'CNG', 'Petrol + CNG', 'Electric', 'Hybrid'];
const TRANSMISSIONS = ['Manual', 'Automatic', 'AMT', 'CVT', 'DCT', 'iMT'];
const CAR_STATUSES = ['current', 'upcoming', 'discontinued'];
const AVAILABILITY_STATUSES = ['Available', 'Booked', 'Maintenance', 'Discontinued'];

const BOOKING_STATUSES = ['Pending', 'Approved', 'Confirmed', 'Active', 'Completed', 'Cancelled', 'Rejected'];
const ACTIVE_BOOKING_STATUSES = ['Pending', 'Approved', 'Confirmed', 'Active'];
const PREBOOKING_STATUSES = ['Pending', 'Approved', 'Rejected', 'Converted', 'Cancelled'];
const SALE_ORDER_STATUSES = ['Pending', 'Confirmed', 'Allocated', 'Delivered', 'Cancelled'];
const PAYMENT_METHODS = ['Cash on Pickup', 'Cash on Return', 'UPI', 'Online (Razorpay)'];
const PAYMENT_STATUSES = ['Unpaid', 'Pending', 'Paid', 'Failed', 'Refunded'];

/** Add-on prices in Indian Rupees, used by the server-side price calculation. */
const ADDON_PRICING = {
  driverPerDay: 800,
  insurancePerDay: 350,
};

const DEFAULT_SETTINGS = {
  siteName: 'Indian Car Booking',
  tagline: 'Premium self-drive & chauffeur driven cars across India',
  logo: '',
  contactEmail: 'support@indiancarbooking.in',
  contactPhone: '+91 98765 43210',
  address: '2nd Floor, Cyber Tower, Hitech City, Hyderabad, Telangana 500081',
  bookingPolicies:
    'Booking requests are confirmed after admin approval. A valid Indian driving licence is mandatory at pickup. Minimum age for self-drive is 21 years.',
  cancellationPolicies:
    'Free cancellation up to 48 hours before pickup. 50% of rental charges are retained for cancellations within 48 hours. Security deposit is fully refundable after vehicle inspection.',
  securityDeposit: 5000,
  rentalPricing: { driverPerDay: ADDON_PRICING.driverPerDay, insurancePerDay: ADDON_PRICING.insurancePerDay, minRentalDays: 1 },
  notifications: { email: true, sms: true, whatsapp: false },
};

module.exports = {
  INDIAN_STATES,
  BODY_TYPES,
  FUEL_TYPES,
  TRANSMISSIONS,
  CAR_STATUSES,
  AVAILABILITY_STATUSES,
  BOOKING_STATUSES,
  ACTIVE_BOOKING_STATUSES,
  PREBOOKING_STATUSES,
  SALE_ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  ADDON_PRICING,
  DEFAULT_SETTINGS,
};
