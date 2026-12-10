/**
 * Database seeder for the Indian Car Booking Management System.
 *
 * Usage:
 *   npm run seed --prefix server           # create/update brands, cars, users, demo bookings
 *   npm run seed:destroy --prefix server   # drop every collection in the database
 *
 * The script is idempotent: brands, cars, variants and upcoming cars are
 * upserted, while demo bookings are only created when none exist.
 */
require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const CarBrand = require('../models/CarBrand');
const Car = require('../models/Car');
const CarVariant = require('../models/CarVariant');
const UpcomingCar = require('../models/UpcomingCar');
const User = require('../models/User');
const Admin = require('../models/Admin');
const Showroom = require('../models/Showroom');
const SuperAdmin = require('../models/SuperAdmin');
const Booking = require('../models/Booking');
const PreBooking = require('../models/PreBooking');
const CarOrder = require('../models/CarOrder');
const Payment = require('../models/Payment');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const SystemSetting = require('../models/SystemSetting');
const { slugify } = require('../utils/helpers');
const { calculatePricing } = require('../utils/pricing');
const { CAR_COLOURS, estimateExShowroomPrice, calculateSalePricing } = require('../utils/salePricing');
const { BRANDS, MODELS, FEATURES_BY_BODY, UPCOMING_CARS } = require('./carsData');

/** Official brand websites and showroom locators used across the site. */
const BRAND_WEBSITES = {
  'Maruti Suzuki': 'https://www.marutisuzuki.com',
  'Tata Motors': 'https://www.tatamotors.com',
  Mahindra: 'https://www.mahindra.com',
  Hyundai: 'https://www.hyundai.com/in/en',
  Toyota: 'https://www.toyotabharat.com',
  Kia: 'https://www.kia.com/in',
  Honda: 'https://www.hondacarindia.com',
  Renault: 'https://www.renault.co.in',
  Nissan: 'https://www.nissan.in',
  Volkswagen: 'https://www.volkswagen.co.in',
  Skoda: 'https://www.skoda-auto.co.in',
  'MG Motor': 'https://www.mgmotor.co.in',
  BYD: 'https://www.byd.com/in',
  'Citroën': 'https://www.citroen.in',
  Jeep: 'https://www.jeep-india.com',
  BMW: 'https://www.bmw.in',
  'Mercedes-Benz': 'https://www.mercedes-benz.co.in',
  Audi: 'https://www.audi.in',
  Volvo: 'https://www.volvocars.com/in',
  Lexus: 'https://www.lexusindia.co.in',
  Porsche: 'https://www.porsche.com/india',
  Jaguar: 'https://www.jaguar.in',
  'Land Rover': 'https://www.landrover.in',
  'Force Motors': 'https://www.forcemotors.com',
  Isuzu: 'https://www.isuzu.co.in',
};

/** Dealer businesses that can log in and run their own showroom. */
const SHOWROOM_PARTNERS = [
  {
    name: 'Maruti Suzuki Arena — Connaught Place',
    brand: 'Maruti Suzuki',
    city: 'New Delhi',
    state: 'Delhi',
    pincode: '110001',
    address: 'A-12, Inner Circle, Connaught Place',
    phone: '9810012345',
    email: 'delhi.arena@indiancarbooking.in',
    services: ['Test drives', 'Exchange', 'Finance', 'RTO assistance'],
  },
  {
    name: 'Hyundai Motor Plaza — Connaught Place',
    brand: 'Hyundai',
    city: 'New Delhi',
    state: 'Delhi',
    pincode: '110001',
    address: 'B-24, Outer Circle, Connaught Place',
    phone: '9810012346',
    email: 'delhi.hyundai@indiancarbooking.in',
    services: ['Test drives', 'Finance', 'Home delivery', 'Insurance desk'],
  },
  {
    name: 'Tata Motors EV Hub — Whitefield',
    brand: 'Tata Motors',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560066',
    address: '88, Hope Farm Junction, Whitefield Main Road',
    phone: '9845012345',
    email: 'bengaluru.ev@indiancarbooking.in',
    services: ['EV test drives', 'Charger installation', 'Finance', 'Corporate sales'],
  },
  {
    name: 'Mahindra SUV World — Andheri',
    brand: 'Mahindra',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400053',
    address: 'New Link Road, Andheri West',
    phone: '9820012345',
    email: 'mumbai.suv@indiancarbooking.in',
    services: ['Test drives', 'Exchange', 'Accessories', 'Finance'],
  },
  {
    name: 'Toyota Platinum — Guindy',
    brand: 'Toyota',
    city: 'Chennai',
    state: 'Tamil Nadu',
    pincode: '600032',
    address: 'Mount Road, Guindy',
    phone: '9840012345',
    email: 'chennai.toyota@indiancarbooking.in',
    services: ['Test drives', 'Exchange', 'Finance', 'Insurance desk'],
  },
  {
    name: 'Kia Motor Gallery — Gurugram',
    brand: 'Kia',
    city: 'Gurugram',
    state: 'Haryana',
    pincode: '122002',
    address: 'Sector 29, Leisure Valley Road',
    phone: '9811012345',
    email: 'gurugram.kia@indiancarbooking.in',
    services: ['Test drives', 'Finance', 'Home delivery'],
  },
  {
    name: 'Honda Cars — Banjara Hills',
    brand: 'Honda',
    city: 'Hyderabad',
    state: 'Telangana',
    pincode: '500034',
    address: 'Road No. 12, Banjara Hills',
    phone: '9849012345',
    email: 'hyderabad.honda@indiancarbooking.in',
    services: ['Test drives', 'Exchange', 'Finance', 'Service packages'],
  },
  {
    name: 'MG Motor Studio — Ahmedabad',
    brand: 'MG Motor',
    city: 'Ahmedabad',
    state: 'Gujarat',
    pincode: '380015',
    address: 'Sarkhej–Gandhinagar Highway, Satellite',
    phone: '9825012345',
    email: 'ahmedabad.mg@indiancarbooking.in',
    services: ['EV test drives', 'Charger installation', 'Finance'],
  },
  {
    name: 'BMW Bavaria Motors — Worli',
    brand: 'BMW',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400018',
    address: 'Dr Annie Besant Road, Worli',
    phone: '9820012346',
    email: 'mumbai.bmw@indiancarbooking.in',
    services: ['Test drives', 'Trade-in', 'Finance', 'Doorstep delivery'],
  },
  {
    name: 'Mercedes-Benz Silver Star — Kochi',
    brand: 'Mercedes-Benz',
    city: 'Kochi',
    state: 'Kerala',
    pincode: '682016',
    address: 'MG Road, Ravipuram',
    phone: '9847012345',
    email: 'kochi.mercedes@indiancarbooking.in',
    services: ['Test drives', 'Trade-in', 'Finance', 'Chauffeur delivery'],
  },
];

/** Demo showroom-owner logins, one per partner below. */
const SHOWROOM_OWNERS = {
  'Hyundai Motor Plaza — Connaught Place': {
    name: 'Rohit Malhotra',
    email: process.env.SEED_SHOWROOM_ADMIN_EMAIL || 'showroom.delhi@indiancarbooking.in',
    mobile: '9000000011',
  },
  'Tata Motors EV Hub — Whitefield': {
    name: 'Meera Krishnan',
    email: 'showroom.bengaluru@indiancarbooking.in',
    mobile: '9000000012',
  },
};

const IMAGE_FOR_BODY = {
  Hatchback: 'hatchback.jpg',
  Sedan: 'sedan.jpg',
  'Compact SUV': 'compact-suv.jpg',
  SUV: 'suv.jpg',
  'MUV / MPV': 'mpv.jpg',
  'Luxury Sedan': 'luxury.jpg',
  'Luxury SUV': 'luxury.jpg',
  'Sports Car': 'luxury.jpg',
  'Electric Vehicle': 'ev.jpg',
  'Hybrid Vehicle': 'sedan.jpg',
  'Commercial Vehicle': 'suv.jpg',
};

const DAY = 24 * 60 * 60 * 1000;
const addDays = (days, hour = 10) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
};

const bookingIdFor = (index) => `ICB-SEED-${String(1000 + index)}`;

const DEMO_USERS = [
  {
    name: 'Rahul Sharma',
    email: process.env.SEED_USER_EMAIL || 'rahul.sharma@example.com',
    mobile: '9810012345',
    gender: 'Male',
    state: 'Delhi',
    city: 'New Delhi',
    address: 'B-42, Greater Kailash Part 1, New Delhi 110048',
    drivingLicence: 'DL0420110012345',
    password: process.env.SEED_USER_PASSWORD || 'User@123',
  },
  {
    name: 'Priya Nair',
    email: 'priya.nair@example.com',
    mobile: '9847012345',
    gender: 'Female',
    state: 'Kerala',
    city: 'Kochi',
    address: '14B, Marine Drive Apartments, Kochi 682031',
    drivingLicence: 'KL0720140098765',
    password: process.env.SEED_USER_PASSWORD || 'User@123',
  },
  {
    name: 'Arjun Patel',
    email: 'arjun.patel@example.com',
    mobile: '9925012345',
    gender: 'Male',
    state: 'Gujarat',
    city: 'Ahmedabad',
    address: '3rd Floor, Shivalik Heights, Satellite, Ahmedabad 380015',
    drivingLicence: 'GJ0120120054321',
    password: process.env.SEED_USER_PASSWORD || 'User@123',
  },
  {
    name: 'Sneha Iyer',
    email: 'sneha.iyer@example.com',
    mobile: '9886012345',
    gender: 'Female',
    state: 'Karnataka',
    city: 'Bengaluru',
    address: 'Flat 802, Prestige Lakeside, Whitefield, Bengaluru 560066',
    drivingLicence: 'KA0320130077665',
    password: process.env.SEED_USER_PASSWORD || 'User@123',
  },
];

const seedBrands = async () => {
  const map = {};
  for (const brand of BRANDS) {
    const doc = await CarBrand.findOneAndUpdate(
      { name: brand.name },
      { ...brand, slug: slugify(brand.name), officialWebsite: BRAND_WEBSITES[brand.name] || '', isActive: true },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    map[brand.name] = doc;
  }
  console.log(`Brands ready: ${Object.keys(map).length}`);
  return map;
};

const seedCars = async (brandMap) => {
  const featuredNames = new Set([
    'Thar',
    'Fortuner',
    'Creta',
    'Grand Vitara',
    'Safari',
    'XUV700',
    'Hector',
    'Slavia',
    '3 Series Long Wheelbase',
    'Range Rover Evoque',
    'EV6',
    'Camry',
  ]);

  const carMap = {};
  let created = 0;

  for (const [index, tuple] of MODELS.entries()) {
    const [brandName, modelName, bodyType, fuelType, transmission, seats, year, price, deposit, engine, mileage, power, status = 'current'] = tuple;
    const brand = brandMap[brandName];
    if (!brand) continue;

    const image = `/static/cars/${IMAGE_FOR_BODY[bodyType] || 'suv.jpg'}`;
    const features = [...(FEATURES_BY_BODY[bodyType] || [])];
    const exShowroomPrice = estimateExShowroomPrice(price, bodyType);
    const colors = [
      CAR_COLOURS[index % CAR_COLOURS.length],
      CAR_COLOURS[(index + 1) % CAR_COLOURS.length],
      CAR_COLOURS[(index + 3) % CAR_COLOURS.length],
      CAR_COLOURS[(index + 5) % CAR_COLOURS.length],
    ];

    const payload = {
      brand: brand._id,
      modelName,
      slug: slugify(modelName),
      bodyType,
      fuelType,
      transmission,
      seatingCapacity: seats,
      manufacturingYear: year,
      engineCapacity: engine,
      mileage,
      power,
      torque: '',
      features,
      images: [image],
      rentalPricePerDay: price,
      exShowroomPrice,
      isForSale: status === 'current',
      colors,
      securityDeposit: deposit,
      availabilityStatus: status === 'discontinued' ? 'Discontinued' : 'Available',
      status,
      description: `Rent the ${brandName} ${modelName} ${bodyType.toLowerCase()} in India at ₹${price.toLocaleString('en-IN')} per day. The ${year} ${fuelType.toLowerCase()} ${transmission.toLowerCase()} variant seats up to ${seats} passengers, returns ${mileage} and is maintained to our premium fleet standard with insurance and roadside assistance included.`,
      rating: Math.min(4.9, 4.1 + ((index % 9) * 0.1)),
      isFeatured: featuredNames.has(modelName) && status === 'current',
      totalBookings: status === 'current' ? (index * 7) % 43 : 0,
    };

    const car = await Car.findOneAndUpdate({ brand: brand._id, modelName }, payload, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    });

    // Upsert variants instead of recreating them: existing bookings reference
    // variant ObjectIds, so deleting them would orphan those records.
    for (const [variantName, multiplier] of [
      ['Standard', 1],
      ['Premium', 1.12],
      ['Signature', 1.28],
    ]) {
      await CarVariant.findOneAndUpdate(
        { car: car._id, name: variantName },
        {
          car: car._id,
          name: variantName,
          fuelType,
          transmission,
          seatingCapacity: seats,
          pricePerDay: Math.round(price * multiplier),
          exShowroomPrice: Math.round((exShowroomPrice * multiplier) / 1000) * 1000,
          securityDeposit: 0,
          isActive: true,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }

    carMap[`${brandName}|${modelName}`] = car;
    created += 1;
  }

  const total = await Car.countDocuments();
  console.log(`Cars ready: ${total} (this run: ${created})`);
  return carMap;
};

const seedUpcoming = async (brandMap) => {
  const map = {};
  for (const item of UPCOMING_CARS) {
    const brand = brandMap[item.brand];
    if (!brand) continue;
    const image = `/static/cars/${IMAGE_FOR_BODY[item.bodyType] || 'suv.jpg'}`;
    const doc = await UpcomingCar.findOneAndUpdate(
      { brand: brand._id, modelName: item.modelName },
      { ...item, brand: brand._id, image, images: [image], isActive: true },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    map[`${item.brand}|${item.modelName}`] = doc;
  }
  console.log(`Upcoming cars ready: ${Object.keys(map).length}`);
  return map;
};

const seedAccounts = async () => {
  const users = [];
  for (const user of DEMO_USERS) {
    let existing = await User.findOne({ email: user.email });
    if (!existing) {
      existing = await User.create({ ...user, dob: new Date('1994-06-15') });
    }
    users.push(existing);
  }

  const superEmail = process.env.SEED_SUPERADMIN_EMAIL || 'superadmin@indiancarbooking.in';
  let superAdmin = await SuperAdmin.findOne({ email: superEmail });
  if (!superAdmin) {
    superAdmin = await SuperAdmin.create({
      name: 'Vikram Rathore',
      email: superEmail,
      mobile: '9000000001',
      password: process.env.SEED_SUPERADMIN_PASSWORD || 'Super@123',
    });
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@indiancarbooking.in';
  let admin = await Admin.findOne({ email: adminEmail });
  if (!admin) {
    admin = await Admin.create({
      name: 'Anita Deshmukh',
      email: adminEmail,
      mobile: '9000000002',
      password: process.env.SEED_ADMIN_PASSWORD || 'Admin@123',
      createdBy: superAdmin._id,
    });
  }

  console.log(`Accounts ready: ${users.length} customers, 1 admin, 1 super admin`);
  return { users, admin, superAdmin };
};

const seedBookings = async ({ users, admin }, carMap) => {
  if ((await Booking.countDocuments()) > 0) {
    console.log('Bookings already exist — skipping demo bookings.');
    return;
  }

  const book = async ({ index, user, carKey, pickupOffset, returnOffset, status, paymentStatus, method, paidAmountRatio = 1 }) => {
    const car = carMap[carKey];
    if (!car) return null;

    const variant = await CarVariant.findOne({ car: car._id, name: 'Premium' });
    const pricePerDay = variant ? variant.pricePerDay : car.rentalPricePerDay;
    const rentalDays = Math.max(1, returnOffset - pickupOffset);
    const pricing = calculatePricing({
      pricePerDay,
      securityDeposit: car.securityDeposit,
      rentalDays,
      addons: { driver: index % 2 === 0, insurance: true },
    });

    const booking = await Booking.create({
      bookingId: bookingIdFor(index),
      user: user._id,
      car: car._id,
      variant: variant ? variant._id : undefined,
      pickupDate: addDays(pickupOffset, 9),
      returnDate: addDays(returnOffset, 19),
      pickupTime: index % 2 === 0 ? '09:30' : '11:00',
      pickupLocation: `${user.city}, ${user.state}`,
      dropLocation: `${user.city}, ${user.state}`,
      customerName: user.name,
      mobile: user.mobile,
      drivingLicence: user.drivingLicence,
      rentalDays: pricing.rentalDays,
      pricePerDay,
      rentalCharges: pricing.rentalCharges,
      securityDeposit: pricing.securityDeposit,
      additionalCharges: pricing.additionalCharges,
      addons: { driver: index % 2 === 0, insurance: true },
      totalAmount: pricing.totalAmount,
      status,
      paymentStatus,
      paymentMethod: method || '',
      approvedBy: ['Approved', 'Confirmed', 'Active', 'Completed'].includes(status) ? admin._id : undefined,
      approvedAt: ['Approved', 'Confirmed', 'Active', 'Completed'].includes(status) ? addDays(pickupOffset - 1, 12) : undefined,
      deliveredAt: status === 'Active' ? addDays(pickupOffset, 9) : undefined,
      returnedAt: status === 'Completed' ? addDays(returnOffset, 18) : undefined,
      createdAt: addDays(pickupOffset - 2, 12),
    });

    if (paymentStatus === 'Paid' || paymentStatus === 'Pending') {
      const amount = Math.round(pricing.totalAmount * paidAmountRatio);
      await Payment.create({
        paymentId: `PAY-SEED-${1000 + index}`,
        booking: booking._id,
        user: user._id,
        amount,
        method: method || 'UPI',
        transactionId: method === 'UPI' ? `UPI${Date.now().toString().slice(-8)}${index}` : '',
        paymentDate: addDays(pickupOffset - 1, 13),
        status: paymentStatus === 'Paid' ? 'Paid' : 'Pending',
        notes: paymentStatus === 'Paid' ? 'Advance received' : 'Awaiting confirmation',
      });
    }

    await Notification.create({
      user: user._id,
      title: status === 'Completed' ? 'Trip completed' : `Booking ${status.toLowerCase()}`,
      message: `Booking ${booking.bookingId} for ${car.modelName} is ${status.toLowerCase()}.`,
      type: 'booking',
      link: `/user/bookings/${booking._id}`,
    });

    return booking;
  };

  await book({ index: 1, user: users[0], carKey: 'Mahindra|Thar', pickupOffset: -12, returnOffset: -9, status: 'Completed', paymentStatus: 'Paid', method: 'UPI' });
  await book({ index: 2, user: users[1], carKey: 'Toyota|Innova Hycross', pickupOffset: 0, returnOffset: 2, status: 'Active', paymentStatus: 'Paid', method: 'Cash on Pickup' });
  await book({ index: 3, user: users[2], carKey: 'Hyundai|Creta', pickupOffset: 4, returnOffset: 7, status: 'Approved', paymentStatus: 'Pending', method: 'UPI', paidAmountRatio: 0.5 });
  await book({ index: 4, user: users[3], carKey: 'Kia|Seltos', pickupOffset: 10, returnOffset: 12, status: 'Pending', paymentStatus: 'Unpaid' });
  await book({ index: 5, user: users[0], carKey: 'Maruti Suzuki|Swift', pickupOffset: -21, returnOffset: -19, status: 'Cancelled', paymentStatus: 'Refunded', method: 'Online (Razorpay)' });
  await book({ index: 6, user: users[1], carKey: 'BMW|3 Series Long Wheelbase', pickupOffset: 1, returnOffset: 3, status: 'Confirmed', paymentStatus: 'Paid', method: 'Online (Razorpay)' });

  await Car.findByIdAndUpdate(carMap['Toyota|Innova Hycross']._id, { availabilityStatus: 'Booked' });
  await Car.findByIdAndUpdate(carMap['BMW|3 Series Long Wheelbase']._id, { availabilityStatus: 'Booked' });

  console.log('Demo bookings, payments and notifications created.');
};

const seedPreBookings = async ({ users }, upcomingMap) => {
  if ((await PreBooking.countDocuments()) > 0) {
    console.log('Pre-bookings already exist — skipping demo pre-bookings.');
    return;
  }

  const requests = [
    { index: 1, user: users[0], key: 'Maruti Suzuki|e Vitara', status: 'Approved', note: 'Priority allotment confirmed for the first batch.', city: 'New Delhi', state: 'Delhi' },
    { index: 2, user: users[1], key: 'Renault|Duster', status: 'Pending', note: '', city: 'Kochi', state: 'Kerala' },
    { index: 3, user: users[2], key: 'Tata Motors|Sierra EV', status: 'Pending', note: '', city: 'Ahmedabad', state: 'Gujarat' },
    { index: 4, user: users[3], key: 'Skoda|Enyaq iV', status: 'Rejected', note: 'Pre-booking window for this city batch is full.', city: 'Bengaluru', state: 'Karnataka' },
  ];

  for (const request of requests) {
    const upcomingCar = upcomingMap[request.key];
    if (!upcomingCar) continue;
    await PreBooking.create({
      preBookingId: `PCB-SEED-${1000 + request.index}`,
      user: request.user._id,
      upcomingCar: upcomingCar._id,
      preferredVariant: upcomingCar.variant,
      state: request.state,
      city: request.city,
      mobile: request.user.mobile,
      tokenAmount: upcomingCar.tokenAmount,
      status: request.status,
      adminNote: request.note,
      expectedDeliveryDate: addDays(60 + request.index * 10, 11),
    });
  }

  console.log('Demo pre-bookings created.');
};

const seedShowrooms = async (brandMap, superAdmin) => {
  const map = {};

  for (const partner of SHOWROOM_PARTNERS) {
    const brand = brandMap[partner.brand];
    if (!brand) continue;

    let showroom = await Showroom.findOne({ brand: brand._id, name: partner.name, city: partner.city });
    if (!showroom) {
      showroom = await Showroom.create({ ...partner, brand: brand._id, isVerified: true });
    }
    map[partner.name] = showroom;
  }

  const password = process.env.SEED_SHOWROOM_PASSWORD || 'Showroom@123';
  for (const [showroomName, owner] of Object.entries(SHOWROOM_OWNERS)) {
    const showroom = map[showroomName];
    if (!showroom) continue;

    let admin = await Admin.findOne({ email: owner.email });
    if (!admin) {
      admin = await Admin.create({
        name: owner.name,
        email: owner.email,
        mobile: owner.mobile,
        password,
        showroom: showroom._id,
        createdBy: superAdmin._id,
      });
    }
    if (!admin.showroom) {
      admin.showroom = showroom._id;
      await admin.save({ validateBeforeSave: false });
    }
    if (!showroom.owner) {
      showroom.owner = admin._id;
      await showroom.save();
    }
  }

  // Route older demo orders to a matching showroom so owner consoles have data.
  const unassigned = await CarOrder.find({ showroom: { $exists: false } }).populate('car', 'brand');
  for (const order of unassigned) {
    const brandId = order.car ? order.car.brand : null;
    const partners = Object.values(map);
    const match =
      partners.find((showroom) => String(showroom.brand) === String(brandId) && showroom.state === order.deliveryState) ||
      partners.find((showroom) => String(showroom.brand) === String(brandId));
    if (match) {
      order.showroom = match._id;
      await order.save({ validateBeforeSave: false });
    }
  }

  console.log(`Showroom partners ready: ${Object.keys(map).length}`);
  return map;
};

const seedCarOrders = async ({ users }, carMap, showroomMap = {}) => {
  if ((await CarOrder.countDocuments()) > 0) {
    console.log('New-car orders already exist — skipping demo orders.');
    return;
  }

  const entries = [
    { index: 1, user: users[0], carKey: 'Hyundai|Creta', colour: 'Pearl White', state: 'Delhi', city: 'New Delhi', accessories: 'basic', insurance: true, status: 'Confirmed', note: 'Stock confirmed from the Delhi showroom. Booking amount received.', showroomKey: 'Hyundai Motor Plaza — Connaught Place' },
    { index: 2, user: users[3], carKey: 'Tata Motors|Nexon EV', colour: 'Royal Blue', state: 'Karnataka', city: 'Bengaluru', accessories: 'premium', insurance: true, status: 'Allocated', note: 'Vehicle allocated — registration documents shared with the customer.', showroomKey: 'Tata Motors EV Hub — Whitefield' },
  ];

  for (const entry of entries) {
    const car = carMap[entry.carKey];
    if (!car) continue;
    const pricing = calculateSalePricing({
      exShowroomPrice: car.exShowroomPrice,
      state: entry.state,
      insurance: entry.insurance,
      accessories: entry.accessories,
    });

    await CarOrder.create({
      orderId: `NCO-SEED-${1000 + entry.index}`,
      user: entry.user._id,
      car: car._id,
      showroom: showroomMap[entry.showroomKey] ? showroomMap[entry.showroomKey]._id : undefined,
      colour: entry.colour,
      customerName: entry.user.name,
      mobile: entry.user.mobile,
      email: entry.user.email,
      deliveryState: entry.state,
      deliveryCity: entry.city,
      exShowroomPrice: pricing.exShowroomPrice,
      registrationCharges: pricing.registrationCharges,
      insuranceCharges: pricing.insuranceCharges,
      accessoriesCharges: pricing.accessoriesCharges,
      handlingCharges: pricing.handlingCharges,
      onRoadPrice: pricing.onRoadPrice,
      bookingAmount: pricing.bookingAmount,
      accessories: entry.accessories,
      insurance: entry.insurance,
      status: entry.status,
      paymentStatus: entry.status === 'Allocated' ? 'Paid' : 'Pending',
      adminNote: entry.note,
      expectedDeliveryDate: addDays(30 + entry.index * 10, 11),
    });
  }

  console.log('Demo new-car orders created.');
};

const seedActivity = async ({ admin, superAdmin }) => {
  if ((await ActivityLog.countDocuments()) > 0) return;

  const entries = [
    { actor: admin._id, actorModel: 'Admin', actorName: admin.name, role: 'admin', action: 'ADMIN_LOGIN', description: `${admin.name} signed in.` },
    { actor: admin._id, actorModel: 'Admin', actorName: admin.name, role: 'admin', action: 'CAR_UPDATED', description: 'Updated rental price for Mahindra Thar.' },
    { actor: admin._id, actorModel: 'Admin', actorName: admin.name, role: 'admin', action: 'BOOKING_APPROVED', description: 'Approved booking ICB-SEED-1003.' },
    { actor: superAdmin._id, actorModel: 'SuperAdmin', actorName: superAdmin.name, role: 'superadmin', action: 'ADMIN_CREATED', description: `Created admin account ${admin.email}.` },
    { actor: superAdmin._id, actorModel: 'SuperAdmin', actorName: superAdmin.name, role: 'superadmin', action: 'SETTINGS_UPDATED', description: 'Updated cancellation policy and security deposit.' },
  ];

  await ActivityLog.insertMany(entries.map((entry) => ({ ...entry, ip: '127.0.0.1' })));
  console.log('Sample activity logs created.');
};

const destroy = async () => {
  await mongoose.connection.dropDatabase();
  console.log('Database dropped. All collections removed.');
};

const run = async () => {
  await connectDB();

  if (process.argv.includes('--destroy')) {
    await destroy();
    await mongoose.disconnect();
    process.exit(0);
  }

  await SystemSetting.getSettings();
  const brandMap = await seedBrands();
  const carMap = await seedCars(brandMap);
  const upcomingMap = await seedUpcoming(brandMap);
  const accounts = await seedAccounts();
  const showroomMap = await seedShowrooms(brandMap, accounts.superAdmin);

  await seedBookings(accounts, carMap);
  await seedPreBookings(accounts, upcomingMap);
  await seedCarOrders(accounts, carMap, showroomMap);
  await seedActivity(accounts);

  const counts = {
    brands: await CarBrand.countDocuments(),
    cars: await Car.countDocuments(),
    variants: await CarVariant.countDocuments(),
    upcoming: await UpcomingCar.countDocuments(),
    users: await User.countDocuments(),
    admins: await Admin.countDocuments(),
    showrooms: await Showroom.countDocuments(),
    bookings: await Booking.countDocuments(),
    preBookings: await PreBooking.countDocuments(),
    carOrders: await CarOrder.countDocuments(),
    payments: await Payment.countDocuments(),
  };

  console.log('\nSeed summary:', counts);
  console.log('\nSign in with:');
  console.log(`  Customer    : ${DEMO_USERS[0].email} / ${DEMO_USERS[0].password}`);
  console.log(`  Admin       : ${process.env.SEED_ADMIN_EMAIL || 'admin@indiancarbooking.in'} / ${process.env.SEED_ADMIN_PASSWORD || 'Admin@123'}`);
  console.log(`  Showroom    : ${SHOWROOM_OWNERS['Hyundai Motor Plaza — Connaught Place'].email} / ${process.env.SEED_SHOWROOM_PASSWORD || 'Showroom@123'}`);
  console.log(`  Super Admin : ${process.env.SEED_SUPERADMIN_EMAIL || 'superadmin@indiancarbooking.in'} / ${process.env.SEED_SUPERADMIN_PASSWORD || 'Super@123'}`);
  console.log('\nChange these credentials before sharing the project.\n');

  await mongoose.disconnect();
  process.exit(0);
};

run().catch(async (error) => {
  console.error('Seeding failed:', error);
  await mongoose.disconnect();
  process.exit(1);
});
