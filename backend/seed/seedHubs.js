import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Hub from '../models/Hub.js';

const SEED_HUBS = [
  {
    name: 'Ahmedabad Central Hub',
    city: 'Ahmedabad',
    pincode: '380009',
    isOperational: true,
  },
  {
    name: 'Mumbai Western Hub',
    city: 'Mumbai',
    pincode: '400001',
    isOperational: true,
  },
  {
    name: 'Delhi North Maintenance Hub',
    city: 'New Delhi',
    pincode: '011001',
    isOperational: false,
  },
];

async function seedHubs() {
  try {
    await connectDB();

    let insertedCount = 0;
    for (const hub of SEED_HUBS) {
      const result = await Hub.updateOne(
        { name: hub.name, pincode: hub.pincode },
        { $setOnInsert: hub },
        { upsert: true }
      );
      if (result.upsertedCount > 0) {
        insertedCount += 1;
      }
    }

    const totalHubs = await Hub.countDocuments();
    console.log(
      `Hub seed complete. Inserted: ${insertedCount}, Total hubs in collection 'Hub': ${totalHubs}`
    );
  } catch (err) {
    console.error('Failed to seed hubs:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedHubs();
