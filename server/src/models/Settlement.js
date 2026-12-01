import mongoose from 'mongoose';

// A payment that really happened. Pending payments are never stored: they are derived from balances.
const settlementSchema = new mongoose.Schema(
  {
    tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true, index: true },
    fromUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    toUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true, min: 0.01 },
    settledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    settledAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const Settlement = mongoose.model('Settlement', settlementSchema);
