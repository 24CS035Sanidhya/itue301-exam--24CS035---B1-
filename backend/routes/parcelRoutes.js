import { Router } from 'express';
import {
  bookParcel,
  cancelParcel,
  getMyParcels,
  updateParcelStatus,
} from '../controllers/parcelController.js';
import authGuard from '../middleware/authGuard.js';
import authorize from '../middleware/authorize.js';
import validateParcel from '../middleware/validateParcel.js';

const router = Router();

router.post('/', authGuard, authorize('customer'), validateParcel, bookParcel);
router.get('/my', authGuard, authorize('customer'), getMyParcels);
router.patch('/:id/cancel', authGuard, authorize('customer'), cancelParcel);
router.patch('/:id/status', authGuard, authorize('agent'), updateParcelStatus);

export default router;
