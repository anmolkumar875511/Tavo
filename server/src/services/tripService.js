import mongoose from 'mongoose';
import { ROLES, ROLE_RANK } from '../config/constants.js';
import { Activity } from '../models/Activity.js';
import { Settlement } from '../models/Settlement.js';
import { Expense } from '../models/Expense.js';
import { Destination } from '../models/Destination.js';
import { Trip } from '../models/Trip.js';
import { AppError } from '../utils/AppError.js';
import { generateInviteCode } from '../utils/inviteCode.js';

const MEMBER_FIELDS = 'name email';

const populateMembers = (query) =>
  query.populate('members.userId', MEMBER_FIELDS).populate('lastEditedBy', 'name');

const assertDates = (startDate, endDate) => {
  if (endDate < startDate) {
    throw new AppError('End date must be on or after the start date', 400, {
      endDate: 'Must be on or after the start date',
    });
  }
};

const uniqueInviteCode = async () => {
  for (let i = 0; i < 5; i += 1) {
    const code = generateInviteCode();
    if (!(await Trip.exists({ inviteCode: code }))) return code;
  }
  throw new AppError('Could not create an invite code. Try again', 500);
};

export const roleOf = (trip, userId) =>
  trip.members.find((m) => String(m.userId._id ?? m.userId) === String(userId))?.role ?? null;

export const hasRole = (role, minimum) => (ROLE_RANK[role] ?? 0) >= ROLE_RANK[minimum];

export const createTrip = async (ownerId, data) => {
  assertDates(data.startDate, data.endDate);
  const trip = await Trip.create({
    ...data,
    inviteCode: await uniqueInviteCode(),
    members: [{ userId: ownerId, role: ROLES.OWNER }],
  });
  return getTripById(trip.id);
};

export const listTrips = (userId) =>
  populateMembers(Trip.find({ 'members.userId': userId }).sort({ startDate: 1 }));

export const getTripById = async (tripId) => {
  if (!mongoose.isValidObjectId(tripId)) throw new AppError('Trip not found', 404);
  const trip = await populateMembers(Trip.findById(tripId));
  if (!trip) throw new AppError('Trip not found', 404);
  return trip;
};

// Non-members get 404, so trip ids never leak
export const getTripForMember = async (tripId, userId) => {
  const trip = await getTripById(tripId);
  const role = roleOf(trip, userId);
  if (!role) throw new AppError('Trip not found', 404);
  return { trip, role };
};

export const updateTrip = async (trip, changes) => {
  assertDates(changes.startDate ?? trip.startDate, changes.endDate ?? trip.endDate);
  Object.assign(trip, changes);
  await trip.save();
  return trip;
};

export const deleteTrip = async (trip) => {
  await Promise.all([
    Destination.deleteMany({ tripId: trip._id }),
    Activity.deleteMany({ tripId: trip._id }),
    Expense.deleteMany({ tripId: trip._id }),
    Settlement.deleteMany({ tripId: trip._id }),
  ]);
  await trip.deleteOne();
};

export const joinTrip = async (userId, inviteCode) => {
  const trip = await populateMembers(Trip.findOne({ inviteCode }));
  if (!trip) throw new AppError('No trip matches this invite code', 404);
  if (roleOf(trip, userId)) return { trip, joined: false };

  trip.members.push({ userId, role: ROLES.EDITOR });
  await trip.save();
  return { trip: await getTripById(trip.id), joined: true };
};
