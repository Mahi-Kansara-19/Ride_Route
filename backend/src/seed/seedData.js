require('dotenv').config();
const mongoose = require('mongoose');
const Bus = require('../models/Bus');

async function seed() {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/rideroute';
    await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('MongoDB connected for seeding');

    // Clear old buses
    await Bus.deleteMany({});
    console.log('Old bus data cleared');

    const sampleBuses = [
      {
        busNumber: 'AB123',
        source: 'CityA',
        destination: 'CityB',
        departureTime: new Date('2024-12-01T08:00:00Z'),
        arrivalTime: new Date('2024-12-01T12:00:00Z'),
        totalSeats: 40,
        availableSeats: Array.from({ length: 40 }, (_, i) => i + 1),
        fare: 25,
      },
      {
        busNumber: 'CD456',
        source: 'CityA',
        destination: 'CityC',
        departureTime: new Date('2024-12-02T09:30:00Z'),
        arrivalTime: new Date('2024-12-02T14:30:00Z'),
        totalSeats: 30,
        availableSeats: Array.from({ length: 30 }, (_, i) => i + 1),
        fare: 35,
      },
      {
        busNumber: 'EF789',
        source: 'CityB',
        destination: 'CityC',
        departureTime: new Date('2024-12-03T07:15:00Z'),
        arrivalTime: new Date('2024-12-03T11:45:00Z'),
        totalSeats: 45,
        availableSeats: Array.from({ length: 45 }, (_, i) => i + 1),
        fare: 30,
      },
    ];

    await Bus.insertMany(sampleBuses);
    console.log('Sample bus data inserted');
  } catch (err) {
    console.error('Seeding error:', err);
  } finally {
    await mongoose.disconnect();
    console.log('MongoDB connection closed');
  }
}

seed();
