const dns = require('dns');
require('dotenv').config();
const mongoose = require('mongoose');
const Bus = require('../models/Bus');

dns.setServers(['8.8.8.8', '1.1.1.1']);

function formatClock(depDate, offsetMinutes) {
  const dt = new Date(depDate.getTime() + offsetMinutes * 60 * 1000);
  return dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

const routeTemplates = [
  // Ahmedabad -> Mumbai
  {
    busNumber: 'RR-101',
    operator: 'RideRoute Royal Express',
    busType: 'Volvo Multi-Axle 9600 AC Sleeper (2+1)',
    rating: 4.9,
    source: 'Ahmedabad',
    destination: 'Mumbai',
    depHour: 21,
    depMin: 0,
    durationHours: 9,
    totalSeats: 28,
    fare: 850,
    halts: [
      { location: 'Vadodara Expressway Halt', offsetMinutes: 115, duration: '15 mins Tea & Washroom Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
      { location: 'Bharuch FoodMall Highway Oasis', offsetMinutes: 225, duration: '30 mins Dinner & Rest Break', hygiene: '4.9 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms', 'Baby Care Room'] },
      { location: 'Vapi Highway Food Plaza', offsetMinutes: 375, duration: '15 mins Refreshment Halt', hygiene: '4.7 ★ Hygiene Rated', amenities: ['Clean Washrooms', 'Snacks & Coffee'] },
    ],
  },
  {
    busNumber: 'RR-102',
    operator: 'Eagle Falcon Travels',
    busType: 'Scania High-Deck AC Sleeper (2+1)',
    rating: 4.8,
    source: 'Ahmedabad',
    destination: 'Mumbai',
    depHour: 22,
    depMin: 30,
    durationHours: 8.5,
    totalSeats: 28,
    fare: 920,
    halts: [
      { location: 'Vadodara Expressway Halt', offsetMinutes: 110, duration: '15 mins Tea Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
      { location: 'Ankleshwar Honest Highway Plaza', offsetMinutes: 220, duration: '30 mins Dinner & Rest Break', hygiene: '4.9 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
      { location: 'Charoti Highway Food Court', offsetMinutes: 390, duration: '15 mins Refreshment Halt', hygiene: '4.7 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
    ],
  },
  // Mumbai -> Ahmedabad
  {
    busNumber: 'RR-103',
    operator: 'RideRoute Royal Express',
    busType: 'Volvo Multi-Axle 9600 AC Sleeper (2+1)',
    rating: 4.9,
    source: 'Mumbai',
    destination: 'Ahmedabad',
    depHour: 21,
    depMin: 15,
    durationHours: 9,
    totalSeats: 28,
    fare: 860,
    halts: [
      { location: 'Vapi Highway Food Plaza', offsetMinutes: 165, duration: '15 mins Refreshment & Washroom Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
      { location: 'Surat (Kamrej) FoodMall Oasis', offsetMinutes: 270, duration: '30 mins Dinner & Rest Break', hygiene: '4.9 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms', 'Baby Care Room'] },
      { location: 'Vadodara Expressway Halt', offsetMinutes: 405, duration: '15 mins Morning Tea Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', 'Snacks & Coffee'] },
    ],
  },
  {
    busNumber: 'RR-104',
    operator: 'Gujarat Travels Express',
    busType: 'Scania High-Deck AC Sleeper (2+1)',
    rating: 4.7,
    source: 'Mumbai',
    destination: 'Ahmedabad',
    depHour: 22,
    depMin: 0,
    durationHours: 9,
    totalSeats: 28,
    fare: 790,
    halts: [
      { location: 'Charoti Highway Food Court', offsetMinutes: 130, duration: '15 mins Refreshment Halt', hygiene: '4.7 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
      { location: 'Bharuch Honest Highway Plaza', offsetMinutes: 295, duration: '30 mins Meal & Rest Break', hygiene: '4.9 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
      { location: 'Vadodara Expressway Halt', offsetMinutes: 410, duration: '15 mins Tea Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', 'Snacks & Coffee'] },
    ],
  },
  // Ahmedabad <-> Surat
  {
    busNumber: 'RR-201',
    operator: 'Gujarat Intercity Express',
    busType: 'Volvo AC Seater (2+2)',
    rating: 4.7,
    source: 'Ahmedabad',
    destination: 'Surat',
    depHour: 8,
    depMin: 0,
    durationHours: 4.5,
    totalSeats: 28,
    fare: 450,
    halts: [
      { location: 'Vadodara Expressway Food Court', offsetMinutes: 110, duration: '15 mins Tea & Snacks Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
      { location: 'Bharuch Highway Plaza', offsetMinutes: 185, duration: '20 mins Refreshment Break', hygiene: '4.7 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
    ],
  },
  {
    busNumber: 'RR-202',
    operator: 'Gujarat Intercity Express',
    busType: 'Volvo AC Seater (2+2)',
    rating: 4.7,
    source: 'Surat',
    destination: 'Ahmedabad',
    depHour: 15,
    depMin: 30,
    durationHours: 4.5,
    totalSeats: 28,
    fare: 450,
    halts: [
      { location: 'Bharuch Highway Plaza', offsetMinutes: 85, duration: '20 mins Refreshment Break', hygiene: '4.7 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
      { location: 'Vadodara Expressway Food Court', offsetMinutes: 165, duration: '15 mins Tea & Snacks Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
    ],
  },
  // Ahmedabad <-> Pune
  {
    busNumber: 'RR-301',
    operator: 'Mahasagar Premier Line',
    busType: 'Mercedes Benz Luxury Sleeper (2+1)',
    rating: 4.9,
    source: 'Ahmedabad',
    destination: 'Pune',
    depHour: 19,
    depMin: 30,
    durationHours: 11.5,
    totalSeats: 28,
    fare: 1150,
    halts: [
      { location: 'Bharuch FoodMall Highway Oasis', offsetMinutes: 215, duration: '30 mins Dinner & Rest Break', hygiene: '4.9 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
      { location: 'Vapi Highway Food Plaza', offsetMinutes: 365, duration: '15 mins Refreshment Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
      { location: 'Khalapur Expressway Food Plaza', offsetMinutes: 555, duration: '20 mins Morning Tea Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
    ],
  },
  {
    busNumber: 'RR-302',
    operator: 'Mahasagar Premier Line',
    busType: 'Mercedes Benz Luxury Sleeper (2+1)',
    rating: 4.8,
    source: 'Pune',
    destination: 'Ahmedabad',
    depHour: 19,
    depMin: 0,
    durationHours: 11.5,
    totalSeats: 28,
    fare: 1150,
    halts: [
      { location: 'Khalapur Expressway Food Plaza', offsetMinutes: 110, duration: '25 mins Dinner & Rest Break', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
      { location: 'Vapi Highway Food Plaza', offsetMinutes: 300, duration: '15 mins Refreshment Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
      { location: 'Vadodara Expressway Halt', offsetMinutes: 540, duration: '15 mins Morning Tea Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', 'Snacks & Coffee'] },
    ],
  },
  // Mumbai <-> Pune
  {
    busNumber: 'RR-401',
    operator: 'Shivneri Express AC',
    busType: 'Volvo Electric AC Seater (2+2)',
    rating: 4.8,
    source: 'Mumbai',
    destination: 'Pune',
    depHour: 9,
    depMin: 0,
    durationHours: 3.5,
    totalSeats: 28,
    fare: 380,
    halts: [
      { location: 'Khalapur Expressway Food Plaza', offsetMinutes: 90, duration: '15 mins Refreshment Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
      { location: 'Lonavala Highway Halt', offsetMinutes: 135, duration: '10 mins Pickup & Snacks Halt', hygiene: '4.7 ★ Hygiene Rated', amenities: ['Clean Washrooms', 'Snacks & Coffee'] },
    ],
  },
  {
    busNumber: 'RR-402',
    operator: 'Shivneri Express AC',
    busType: 'Volvo Electric AC Seater (2+2)',
    rating: 4.8,
    source: 'Pune',
    destination: 'Mumbai',
    depHour: 17,
    depMin: 0,
    durationHours: 3.5,
    totalSeats: 28,
    fare: 380,
    halts: [
      { location: 'Lonavala Highway Halt', offsetMinutes: 75, duration: '10 mins Pickup & Snacks Halt', hygiene: '4.7 ★ Hygiene Rated', amenities: ['Clean Washrooms', 'Snacks & Coffee'] },
      { location: 'Khalapur Expressway Food Plaza', offsetMinutes: 120, duration: '15 mins Refreshment Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
    ],
  },
  // Delhi <-> Jaipur
  {
    busNumber: 'RR-501',
    operator: 'Rajputana Luxury Coach',
    busType: 'Super Luxury Volvo AC (2+2)',
    rating: 4.8,
    source: 'Delhi',
    destination: 'Jaipur',
    depHour: 7,
    depMin: 30,
    durationHours: 5.25,
    totalSeats: 28,
    fare: 550,
    halts: [
      { location: 'Manesar Highway Plaza', offsetMinutes: 75, duration: '10 mins Pickup & Tea Halt', hygiene: '4.7 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
      { location: 'Behror Midway Highway Plaza', offsetMinutes: 165, duration: '25 mins Breakfast & Rest Break', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
    ],
  },
  {
    busNumber: 'RR-502',
    operator: 'Rajputana Luxury Coach',
    busType: 'Super Luxury Volvo AC (2+2)',
    rating: 4.8,
    source: 'Jaipur',
    destination: 'Delhi',
    depHour: 16,
    depMin: 0,
    durationHours: 5.25,
    totalSeats: 28,
    fare: 550,
    halts: [
      { location: 'Behror Midway Highway Plaza', offsetMinutes: 150, duration: '25 mins Snacks & Rest Break', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
      { location: 'Manesar Highway Plaza', offsetMinutes: 240, duration: '10 mins Dropoff & Tea Halt', hygiene: '4.7 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
    ],
  },
  // Bengaluru <-> Hyderabad
  {
    busNumber: 'RR-601',
    operator: 'Deccan Star Travels',
    busType: 'Scania Multi-Axle AC Sleeper',
    rating: 4.9,
    source: 'Bengaluru',
    destination: 'Hyderabad',
    depHour: 21,
    depMin: 15,
    durationHours: 9,
    totalSeats: 28,
    fare: 950,
    halts: [
      { location: 'Anantapur Highway Plaza', offsetMinutes: 210, duration: '20 mins Dinner & Rest Break', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms'] },
      { location: 'Kurnool Highway Oasis', offsetMinutes: 330, duration: '25 mins Refreshment & Washroom Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks', 'Baby Care Room'] },
    ],
  },
  {
    busNumber: 'RR-602',
    operator: 'Deccan Star Travels',
    busType: 'Scania Multi-Axle AC Sleeper',
    rating: 4.9,
    source: 'Hyderabad',
    destination: 'Bengaluru',
    depHour: 21,
    depMin: 30,
    durationHours: 9,
    totalSeats: 28,
    fare: 950,
    halts: [
      { location: 'Kurnool Highway Oasis', offsetMinutes: 200, duration: '25 mins Dinner & Rest Break', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Pure Veg Dining', 'Clean Washrooms', 'Baby Care Room'] },
      { location: 'Anantapur Highway Plaza', offsetMinutes: 330, duration: '20 mins Refreshment Halt', hygiene: '4.8 ★ Hygiene Rated', amenities: ['Clean Washrooms', '24/7 Chai & Snacks'] },
    ],
  },
];

async function seed() {
  try {
    const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/rideroute';
    await mongoose.connect(mongoUri);
    console.log('MongoDB connected for seeding');

    await Bus.deleteMany({});
    console.log('Old bus data cleared');

    const sampleBuses = [];
    const baseDate = new Date();
    baseDate.setHours(0, 0, 0, 0);

    const occupancyPatterns = [
      [3, 4, 7, 12], // 4/28 = 14% occupied (Low Demand / Early-Bird)
      [1, 2, 5, 6, 9, 10, 13, 14, 17, 18, 21, 22], // 12/28 = 43% occupied (Moderate)
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19], // 19/28 = 68% occupied (High Demand)
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23], // 23/28 = 82% occupied (Peak Surge)
    ];

    for (let dayOffset = 0; dayOffset < 8; dayOffset++) {
      for (let tplIdx = 0; tplIdx < routeTemplates.length; tplIdx++) {
        const tpl = routeTemplates[tplIdx];
        const dep = new Date(baseDate);
        dep.setDate(dep.getDate() + dayOffset);
        dep.setHours(tpl.depHour, tpl.depMin, 0, 0);

        const arr = new Date(dep.getTime() + tpl.durationHours * 60 * 60 * 1000);
        const preBooked = occupancyPatterns[(tplIdx + dayOffset) % occupancyPatterns.length];
        const availableSeats = Array.from({ length: tpl.totalSeats }, (_, i) => i + 1).filter(
          (s) => !preBooked.includes(s)
        );

        const mainHalt = tpl.halts[Math.min(1, tpl.halts.length - 1)] || tpl.halts[0];

        sampleBuses.push({
          busNumber: tpl.busNumber,
          operator: tpl.operator,
          busType: tpl.busType,
          rating: tpl.rating,
          source: tpl.source,
          destination: tpl.destination,
          departureTime: dep,
          arrivalTime: arr,
          totalSeats: tpl.totalSeats,
          availableSeats,
          fare: tpl.fare,
          halts: tpl.halts,
          restStop: {
            name: mainHalt.location,
            time: formatClock(dep, mainHalt.offsetMinutes),
            duration: mainHalt.duration,
            hygiene: mainHalt.hygiene,
            partners: mainHalt.amenities,
          },
        });
      }
    }

    await Bus.insertMany(sampleBuses);
    console.log(`Inserted ${sampleBuses.length} sample buses across 8 days`);
  } catch (err) {
    console.error('Seeding error:', err);
  } finally {
    await mongoose.disconnect();
    console.log('MongoDB connection closed');
  }
}

seed();
