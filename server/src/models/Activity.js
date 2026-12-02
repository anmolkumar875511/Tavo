import mongoose from 'mongoose';
import { ACTIVITY_CATEGORIES, ACTIVITY_STATUS, VOTE } from '../config/constants.js';

const voteSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    value: { type: Number, enum: Object.values(VOTE), required: true },
  },
  { _id: false },
);

const activitySchema = new mongoose.Schema(
  {
    tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true },
    destinationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, enum: ACTIVITY_CATEGORIES, default: 'sightseeing' },
    start: { type: Date, required: true },
    end: { type: Date, default: null },
    cost: { type: Number, min: 0, default: 0 },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    order: { type: Number, default: 0 },
    // Activities saved before voting existed have no status, and count as confirmed
    status: {
      type: String,
      enum: Object.values(ACTIVITY_STATUS),
      default: ACTIVITY_STATUS.CONFIRMED,
    },
    proposedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    votes: { type: [voteSchema], default: [] },
    version: { type: Number, default: 1 },
  },
  { timestamps: true },
);

activitySchema.index({ tripId: 1, destinationId: 1, start: 1 });

export const Activity = mongoose.model('Activity', activitySchema);
