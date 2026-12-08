import mongoose from 'mongoose';
import { ALLOWED_SERVICE_TYPES } from '../models/Parcel.js';

export default function validateParcel(req, res, next) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body || {};

  if (
    typeof originHubId !== 'string' ||
    !originHubId.trim() ||
    !mongoose.Types.ObjectId.isValid(originHubId.trim())
  ) {
    return res.status(400).json({
      success: false,
      message: 'A valid originHubId is required.',
    });
  }

  if (typeof destinationCity !== 'string' || destinationCity.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'destinationCity must be a non-empty string.',
    });
  }

  if (
    typeof weightKg !== 'number' ||
    !Number.isFinite(weightKg) ||
    weightKg < 0.1 ||
    weightKg > 30
  ) {
    return res.status(400).json({
      success: false,
      message: 'weightKg must be a number between 0.1 and 30.',
    });
  }

  const resolvedServiceType = serviceType ?? 'standard';
  if (!ALLOWED_SERVICE_TYPES.includes(resolvedServiceType)) {
    return res.status(400).json({
      success: false,
      message: `serviceType must be one of: ${ALLOWED_SERVICE_TYPES.join(', ')}.`,
    });
  }

  return next();
}
