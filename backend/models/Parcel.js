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
      required: true,
      unique: true,
      trim: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
      index: true,
    },
    originHubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hub',
      required: true,
    },
    destinationCity: {
      type: String,
      required: [true, 'Destination city is required.'],
      trim: true,
    },
    weightKg: {
      type: Number,
      required: [true, 'Weight in kg is required.'],
      min: [0.1, 'Weight must be greater than 0.'],
    },
    serviceType: {
      type: String,
      enum: ALLOWED_SERVICE_TYPES,
      required: [true, 'Service type is required.'],
    },
    charge: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: PARCEL_STATUSES,
      default: 'booked',
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

export default mongoose.model('Parcel', parcelSchema);
