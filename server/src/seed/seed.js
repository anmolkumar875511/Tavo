import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { BCRYPT_ROUNDS } from '../config/constants.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Activity } from '../models/Activity.js';
import { Destination } from '../models/Destination.js';
import { Expense } from '../models/Expense.js';
import { Settlement } from '../models/Settlement.js';
import { Trip } from '../models/Trip.js';
import { User } from '../models/User.js';
import { deleteTrip } from '../services/tripService.js';
import { logger } from '../utils/logger.js';
import { computeBalances, suggestPayments } from '../utils/settlementRules.js';
import {
  buildDemoTrip,
  DEMO_INVITE_CODE,
  DEMO_PASSWORD,
  DEMO_USERS,
} from './demoData.js';

const guardProduction = () => {
  if (env.isProduction && !process.argv.includes('--force')) {
    throw new Error(
      'Refusing to seed with NODE_ENV=production. Pass --force if you really mean it.',
    );
  }
};

// Safe to run again: the previous demo trip and demo accounts are replaced
const clearPreviousDemo = async () => {
  const old = await Trip.findOne({ inviteCode: DEMO_INVITE_CODE });
  if (old) await deleteTrip(old);
  await User.deleteMany({ email: { $in: DEMO_USERS.map((u) => u.email) } });
};

const createUsers = async () => {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_ROUNDS);
  const users = await User.insertMany(
    DEMO_USERS.map(({ name, email }) => ({ name, email, passwordHash })),
  );
  return Object.fromEntries(DEMO_USERS.map((u, i) => [u.key, users[i]._id]));
};

// Mark one suggested payment as paid, so the Settle tab shows both a to-do list and a history
const settleOnePayment = async (trip, expenses, ids) => {
  const memberIds = Object.values(ids).map(String);
  const balances = computeBalances({ expenses, memberIds });
  const [smallest] = suggestPayments(balances).sort((a, b) => a.amount - b.amount);
  if (!smallest) return;
  await Settlement.create({
    tripId: trip._id,
    fromUserId: smallest.fromUserId,
    toUserId: smallest.toUserId,
    amount: smallest.amount,
    settledBy: smallest.fromUserId,
  });
};

const seed = async () => {
  guardProduction();
  await connectDB();
  await clearPreviousDemo();

  const ids = await createUsers();
  const data = buildDemoTrip({ ids });
  const trip = await Trip.create({
    ...data.trip,
    lastEditedBy: ids.aarav,
    lastEditedAt: new Date(),
  });

  const destinations = await Destination.insertMany(
    data.destinations.map(({ key: _key, ...d }) => ({ ...d, tripId: trip._id })),
  );
  const idOfStop = Object.fromEntries(
    data.destinations.map((d, i) => [d.key, destinations[i]._id]),
  );

  await Activity.insertMany(
    [...data.activities, ...data.proposals].map(({ stop, ...a }) => ({
      ...a,
      tripId: trip._id,
      destinationId: idOfStop[stop],
    })),
  );
  const expenses = await Expense.insertMany(
    data.expenses.map((e) => ({ ...e, tripId: trip._id })),
  );
  await settleOnePayment(trip, expenses, ids);

  logger.info(`Seeded "${trip.title}" (invite code ${DEMO_INVITE_CODE})`);
  console.log('\nDemo accounts (password for all: %s)', DEMO_PASSWORD);
  DEMO_USERS.forEach((u) => console.log(`  ${u.email.padEnd(18)} ${u.role}`));
  console.log('');
};

seed()
  .catch((error) => {
    logger.error('Seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState) await disconnectDB();
  });
