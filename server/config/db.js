const mongoose = require('mongoose');

/**
 * Connect to MongoDB. Exits the process with a readable message when the
 * database cannot be reached, because the API is useless without it.
 */
const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/indian_car_booking';

  mongoose.set('strictQuery', true);

  try {
    const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    console.error('Check that MongoDB is running and MONGODB_URI in server/.env is correct.');
    process.exit(1);
  }
};

module.exports = connectDB;
