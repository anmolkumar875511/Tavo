import mongoose from 'mongoose';

const destinationSchema = new mongoose.Schema(
  {
    tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
    order: { type: Number, required: true, default: 0 },
    arrivalDate: { type: Date, required: true },
    departureDate: { type: Date, required: true },
    version: { type: Number, default: 1 },
  },
  { timestamps: true },
);

export const Destination = mongoose.model('Destination', destinationSchema);
