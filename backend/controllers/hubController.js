import mongoose from 'mongoose';
import Hub from '../models/Hub.js';

export async function getHubs(_req, res, next) {
  try {
    const hubs = await Hub.find().sort({ city: 1, name: 1 });
    return res.status(200).json({
      success: true,
      hubs,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateHubStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid hub ID.',
      });
    }

    const { isOperational } = req.body || {};
    if (typeof isOperational !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isOperational must be a boolean value.',
      });
    }

    const hub = await Hub.findByIdAndUpdate(
      id,
      { isOperational },
      { new: true, runValidators: true }
    );

    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found.',
      });
    }

    return res.status(200).json({
      success: true,
      hub,
    });
  } catch (err) {
    return next(err);
  }
}
