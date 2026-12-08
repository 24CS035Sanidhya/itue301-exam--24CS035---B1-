import { Router } from 'express';
import { getHubs, updateHubStatus } from '../controllers/hubController.js';
import authGuard from '../middleware/authGuard.js';
import authorize from '../middleware/authorize.js';

const router = Router();

router.get('/', getHubs);
router.patch('/:id', authGuard, authorize('agent'), updateHubStatus);

export default router;
