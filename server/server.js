const path = require('path');

// Load server/.env no matter which directory the process is started from.
require('dotenv').config({ path: path.join(__dirname, '.env') });

const fs = require('fs');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const morgan = require('morgan');

const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/error');
const { sanitizeRequest } = require('./middleware/sanitize');
const { verifyOrigin } = require('./middleware/csrf');
const { apiLimiter } = require('./middleware/rateLimit');

const authRoutes = require('./routes/authRoutes');
const carRoutes = require('./routes/carRoutes');
const brandRoutes = require('./routes/brandRoutes');
const variantRoutes = require('./routes/variantRoutes');
const upcomingCarRoutes = require('./routes/upcomingCarRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const preBookingRoutes = require('./routes/preBookingRoutes');
const carOrderRoutes = require('./routes/carOrderRoutes');
const showroomRoutes = require('./routes/showroomRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminRoutes = require('./routes/adminRoutes');
const superAdminRoutes = require('./routes/superAdminRoutes');
const statsRoutes = require('./routes/statsRoutes');
const settingsRoutes = require('./routes/settingsRoutes');

const app = express();

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: false }));

const allowedOrigins = (process.env.CLIENT_URLS || process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((item) => item.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ''))) return callback(null, true);
      const error = new Error('Request blocked: untrusted origin.');
      error.statusCode = 403;
      return callback(error);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '6mb' }));
app.use(express.urlencoded({ extended: true, limit: '6mb' }));
app.use(cookieParser());
app.use(sanitizeRequest);
app.use(verifyOrigin);
app.use('/api', apiLimiter);

if (process.env.NODE_ENV !== 'production') app.use(morgan('dev'));

// Uploaded images and seeded car photography
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { maxAge: '7d' }));
app.use('/static', express.static(path.join(__dirname, 'public'), { maxAge: '7d' }));

app.get('/api/health', (req, res) =>
  res.json({ success: true, service: 'Indian Car Booking API', time: new Date().toISOString(), env: process.env.NODE_ENV || 'development' })
);

app.use('/api/auth', authRoutes);
app.use('/api/cars', carRoutes);
app.use('/api/brands', brandRoutes);
app.use('/api/variants', variantRoutes);
app.use('/api/upcoming-cars', upcomingCarRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/pre-bookings', preBookingRoutes);
app.use('/api/car-orders', carOrderRoutes);
app.use('/api/showrooms', showroomRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/superadmin', superAdminRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/settings', settingsRoutes);

// Serve the built React app when it exists (single service deployment)
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/static')) return next();
    return res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use(notFound);
app.use(errorHandler);

// A PORT of 0 is treated as "not provided" so build tools that inject it do
// not start the API on a random port.
const PORT = Number(process.env.PORT) || 5000;

const start = async () => {
  await connectDB();
  const server = app.listen(PORT, () => {
    console.log(`API running on http://localhost:${server.address().port}`);
    console.log(`Allowed client origins: ${allowedOrigins.join(', ')}`);
  });
};

start();

module.exports = app;
