import mongoose from 'mongoose';

export const ALLOWED_SERVICE_TYPES = ['standard', 'express'];

export const PARCEL_STATUSES = [
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

const parcelSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      required: [true, 'Tracking ID is required.'],
      unique: true,
      trim: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer reference is required.'],
    },
    originHubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hub',
      required: [true, 'Origin hub reference is required.'],
    },
    destinationCity: {
      type: String,
      required: [true, 'Destination city is required.'],
      trim: true,
    },
    weightKg: {
      type: Number,
      required: [true, 'Weight in kg is required.'],
      min: [0.1, 'Weight must be at least 0.1 kg.'],
      max: [30, 'Weight must not exceed 30 kg.'],
    },
    serviceType: {
      type: String,
      enum: ALLOWED_SERVICE_TYPES,
      default: 'standard',
    },
    charge: {
      type: Number,
      min: [0, 'Charge cannot be negative.'],
    },
    status: {
      type: String,
      enum: PARCEL_STATUSES,
      default: 'booked',
    },
  },
  {
    timestamps: true,
    collection: 'Parcel',
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

parcelSchema.index({ customerId: 1, createdAt: -1 });

export default mongoose.model('Parcel', parcelSchema);
