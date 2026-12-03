const dns = require('dns');
const mongoose = require('mongoose');
require('dotenv').config();

// Use public DNS servers so mongodb+srv SRV lookups don't fail on restrictive local DNS
dns.setServers(['8.8.8.8', '1.1.1.1']);

const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/rideroute';

function dbConnect() {
  return mongoose.connect(mongoUri)
    .then(() => console.log('MongoDB connected'))
    .catch((err) => {
      console.error('MongoDB connection error:', err.message);
      process.exit(1);
    });
}

module.exports = dbConnect;
