import { Router } from 'express';
import { track } from '../controllers/usageController';

const router = Router();

router.post('/track', track);

export default router;
