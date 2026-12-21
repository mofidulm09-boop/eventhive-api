import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { create, getAll, getOne } from './event.controller';
import { createEventSchema } from './event.validation';

const router = Router();

router.post('/', authenticate, authorize('organizer'), validate(createEventSchema), create);
router.get('/', getAll);
router.get('/:id', getOne);

export default router; 