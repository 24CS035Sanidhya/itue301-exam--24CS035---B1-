import crypto from 'node:crypto';
import mongoose from 'mongoose';
import parcelEvents from '../events/parcelEvents.js';
import Hub from '../models/Hub.js';
import Parcel from '../models/Parcel.js';

const NEXT_STATUS_MAP = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

function computeParcelCharge(weightKg, serviceType) {
  const baseCharge = 50 + 20 * weightKg;
  return serviceType === 'express'
    ? Math.round(baseCharge * 1.5)
    : Math.round(baseCharge);
}

function generateTrackingId() {
  const timestampPart = Date.now().toString(36).toUpperCase();
  const randomPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `SP-${timestampPart}-${randomPart}`;
}

export async function bookParcel(req, res, next) {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    const hub = await Hub.findById(originHubId.trim());
    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Origin hub not found.',
      });
    }

    if (!hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'Selected origin hub is currently not operational.',
      });
    }

    const charge = computeParcelCharge(weightKg, serviceType);

    const parcel = await Parcel.create({
      trackingId: generateTrackingId(),
      customerId: req.user.id,
      originHubId: hub._id,
      destinationCity: destinationCity.trim(),
      weightKg,
      serviceType,
      charge,
      status: 'booked',
    });

    parcelEvents.emit('parcel:booked', parcel);

    return res.status(201).json({
      success: true,
      trackingId: parcel.trackingId,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMyParcels(req, res, next) {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
}

export async function cancelParcel(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid parcel ID.',
      });
    }

    const parcel = await Parcel.findById(id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own parcels.',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only parcels with booked status can be cancelled.',
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();

    parcelEvents.emit('parcel:cancelled', parcel);

    return res.status(200).json({
      success: true,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateParcelStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid parcel ID.',
      });
    }

    const { status: requestedStatus } = req.body || {};
    if (typeof requestedStatus !== 'string' || !requestedStatus.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Target status is required.',
      });
    }

    const parcel = await Parcel.findById(id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    const allowedNextStatus = NEXT_STATUS_MAP[parcel.status];
    if (!allowedNextStatus || requestedStatus.trim() !== allowedNextStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${parcel.status}' to '${requestedStatus}'.${
          allowedNextStatus
            ? ` Allowed next status: '${allowedNextStatus}'.`
            : ' Parcel is in a terminal state.'
        }`,
      });
    }

    parcel.status = allowedNextStatus;
    await parcel.save();

    parcelEvents.emit('parcel:statusUpdated', parcel);

    return res.status(200).json({
      success: true,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
}
