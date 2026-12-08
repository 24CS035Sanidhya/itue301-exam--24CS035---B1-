import crypto from 'node:crypto';
import mongoose from 'mongoose';
import parcelEvents from '../events/parcelEvents.js';
import Customer from '../models/Customer.js';
import Hub from '../models/Hub.js';
import Parcel from '../models/Parcel.js';

const ALLOWED_STATUS_FLOW = [
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
];

function computeParcelCharge(weightKg, serviceType) {
  const baseCharge = 50 + 20 * weightKg;
  return serviceType === 'express'
    ? Math.round(baseCharge * 1.5)
    : Math.round(baseCharge);
}

function generateTrackingId() {
  const randomDigits = crypto.randomInt(1000, 10000);
  return `SP${Date.now()}${randomDigits}`;
}

export async function bookParcel(req, res, next) {
  try {
    const {
      originHubId,
      destinationCity,
      weightKg,
      serviceType = 'standard',
    } = req.body;

    const hub = await Hub.findById(originHubId.trim());
    if (!hub || !hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'Origin hub does not exist or is currently not operational.',
      });
    }

    const charge = computeParcelCharge(weightKg, serviceType);

    let parcel = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        parcel = await Parcel.create({
          trackingId: generateTrackingId(),
          customerId: req.user.id,
          originHubId: hub._id,
          destinationCity: destinationCity.trim(),
          weightKg,
          serviceType,
          charge,
          status: 'booked',
        });
        break;
      } catch (createErr) {
        const isTrackingCollision =
          createErr.code === 11000 && createErr.keyPattern?.trackingId;
        if (!isTrackingCollision || attempt === 2) {
          throw createErr;
        }
      }
    }

    const customer = await Customer.findById(req.user.id)
      .select('email')
      .lean();

    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      customerEmail: customer?.email || 'unknown',
    });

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
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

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

    const currentIndex = ALLOWED_STATUS_FLOW.indexOf(parcel.status);
    const requestedIndex = ALLOWED_STATUS_FLOW.indexOf(requestedStatus.trim());

    if (currentIndex === -1) {
      return res.status(400).json({
        success: false,
        message: `Parcel with status '${parcel.status}' cannot be advanced.`,
      });
    }

    if (currentIndex === ALLOWED_STATUS_FLOW.length - 1) {
      return res.status(400).json({
        success: false,
        message: 'Delivered parcels cannot advance further.',
      });
    }

    if (requestedIndex === -1 || requestedIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${parcel.status}' to '${requestedStatus}'. Allowed next status: '${ALLOWED_STATUS_FLOW[currentIndex + 1]}'.`,
      });
    }

    parcel.status = ALLOWED_STATUS_FLOW[requestedIndex];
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
