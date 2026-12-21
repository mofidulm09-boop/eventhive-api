import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { create } from './event.controller';
import { createEventSchema } from './event.validation';

const router = Router();

router.post('/', authenticate, authorize('organizer'), validate(createEventSchema), create);

export default router;