import mongoose from 'mongoose';

const hubSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Hub name is required.'],
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'Hub city is required.'],
      trim: true,
    },
    pincode: {
      type: String,
      required: [true, 'Pincode is required.'],
      trim: true,
      match: [/^\d{6}$/, 'Pincode must be exactly six numeric digits.'],
    },
    isOperational: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'Hub',
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

export default mongoose.model('Hub', hubSchema);
