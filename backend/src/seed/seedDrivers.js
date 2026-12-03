const dns = require('dns');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const Driver = require('../models/Driver');
const Bus = require('../models/Bus');

dns.setServers(['8.8.8.8', '1.1.1.1']);

const SAMPLE_DRIVERS = [
  {
    fullName: 'Rajeshbhai Patel',
    contactNumber: '9825011201',
    email: 'rajesh.patel@rideroute.in',
    licenseNumber: 'GJ0120180045121',
    availabilityStatus: 'on_trip',
    isActive: true,
  },
  {
    fullName: 'Maheshkumar Solanki',
    contactNumber: '9825011202',
    email: 'mahesh.solanki@rideroute.in',
    licenseNumber: 'GJ0520170089342',
    availabilityStatus: 'available',
    isActive: true,
  },
  {
    fullName: 'Vikramsinh Jadeja',
    contactNumber: '9825011203',
    email: 'vikram.jadeja@rideroute.in',
    licenseNumber: 'GJ0320190012783',
    availabilityStatus: 'on_trip',
    isActive: true,
  },
  {
    fullName: 'Suresh Deshmukh',
    contactNumber: '9825011204',
    email: 'suresh.deshmukh@rideroute.in',
    licenseNumber: 'MH0220160054324',
    availabilityStatus: 'available',
    isActive: true,
  },
  {
    fullName: 'Pravinbhai Chauhan',
    contactNumber: '9825011205',
    email: 'pravin.chauhan@rideroute.in',
    licenseNumber: 'GJ0620200033415',
    availabilityStatus: 'on_trip',
    isActive: true,
  },
  {
    fullName: 'Arjun Rathod',
    contactNumber: '9825011206',
    email: 'arjun.rathod@rideroute.in',
    licenseNumber: 'RJ1420180076516',
    availabilityStatus: 'available',
    isActive: true,
  },
  {
    fullName: 'Dinesh Yadav',
    contactNumber: '9825011207',
    email: 'dinesh.yadav@rideroute.in',
    licenseNumber: 'MH1220170091237',
    availabilityStatus: 'available',
    isActive: true,
  },
  {
    fullName: 'Kiranbhai Parmar',
    contactNumber: '9825011208',
    email: 'kiran.parmar@rideroute.in',
    licenseNumber: 'GJ1820190044128',
    availabilityStatus: 'on_trip',
    isActive: true,
  },
  {
    fullName: 'Nilesh Kulkarni',
    contactNumber: '9825011209',
    email: 'nilesh.kulkarni@rideroute.in',
    licenseNumber: 'MH1420150022989',
    availabilityStatus: 'off_duty',
    isActive: true,
  },
  {
    fullName: 'Harishankar Tiwari',
    contactNumber: '9825011210',
    email: 'hari.tiwari@rideroute.in',
    licenseNumber: 'RJ2720180061450',
    availabilityStatus: 'available',
    isActive: true,
  },
  {
    fullName: 'Bhavesh Gohil',
    contactNumber: '9825011211',
    email: 'bhavesh.gohil@rideroute.in',
    licenseNumber: 'GJ0420210019871',
    availabilityStatus: 'available',
    isActive: true,
  },
  {
    fullName: 'Santosh Pawar',
    contactNumber: '9825011212',
    email: 'santosh.pawar@rideroute.in',
    licenseNumber: 'MH0420170078232',
    availabilityStatus: 'on_trip',
    isActive: true,
  },
  {
    fullName: 'Mukesh Prajapati',
    contactNumber: '9825011213',
    email: 'mukesh.prajapati@rideroute.in',
    licenseNumber: 'GJ0220190056123',
    availabilityStatus: 'available',
    isActive: true,
  },
  {
    fullName: 'Ramesh Choudhary',
    contactNumber: '9825011214',
    email: 'ramesh.choudhary@rideroute.in',
    licenseNumber: 'RJ1920160083414',
    availabilityStatus: 'off_duty',
    isActive: true,
  },
  {
    fullName: 'Jitendrabhai Makwana',
    contactNumber: '9825011215',
    email: 'jitendra.makwana@rideroute.in',
    licenseNumber: 'GJ0120200067895',
    availabilityStatus: 'available',
    isActive: true,
  },
];

async function seedDrivers() {
  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/rideroute';
  await mongoose.connect(mongoUri);
  console.log('MongoDB connected for driver seeding');

  // Find active buses that do not yet have an assigned driver
  const unassignedBuses = await Bus.find({
    isActive: { $ne: false },
    $or: [{ assignedDriver: null }, { assignedDriver: { $exists: false } }],
  })
    .sort({ departureTime: 1 })
    .limit(SAMPLE_DRIVERS.length);

  let busCursor = 0;
  let inserted = 0;
  let existing = 0;

  for (const data of SAMPLE_DRIVERS) {
    const found = await Driver.findOne({
      $or: [{ email: data.email }, { licenseNumber: data.licenseNumber }],
    });

    if (found) {
      existing += 1;
      continue;
    }

    let assignedBus = null;
    if (data.availabilityStatus !== 'off_duty' && busCursor < unassignedBuses.length) {
      assignedBus = unassignedBuses[busCursor]._id;
      busCursor += 1;
    }

    const driver = await Driver.create({
      ...data,
      assignedBus,
    });

    if (assignedBus) {
      await Bus.findByIdAndUpdate(assignedBus, { $set: { assignedDriver: driver._id } });
    }
    inserted += 1;
  }

  const totalDrivers = await Driver.countDocuments();
  console.log(`Driver seeding complete: ${inserted} added, ${existing} already existed. Total drivers in DB: ${totalDrivers}`);
  await mongoose.disconnect();
}

seedDrivers().catch((err) => {
  console.error('Driver seed failed:', err.message);
  process.exit(1);
});
