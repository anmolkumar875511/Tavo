import mongoose from 'mongoose';
import { CURRENCIES, ROLES } from '../config/constants.js';

const memberSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: Object.values(ROLES), required: true },
  },
  { _id: false },
);

const tripSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 80 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    budget: { type: Number, required: true, min: 0, default: 0 },
    currency: { type: String, enum: CURRENCIES, default: 'INR' },
    members: { type: [memberSchema], default: [] },
    inviteCode: { type: String, required: true, unique: true },
    // Set while the public read-only link is on. Removed (not nulled) when it is turned off
    shareToken: { type: String },
    version: { type: Number, default: 1 },
    lastEditedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    lastEditedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

tripSchema.index({ 'members.userId': 1 });
// Partial, so the many trips without a share link do not collide on "no value"
tripSchema.index(
  { shareToken: 1 },
  { unique: true, partialFilterExpression: { shareToken: { $type: 'string' } } },
);

export const Trip = mongoose.model('Trip', tripSchema);
