import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { create, getAll, getOne, remove, update } from './event.controller';
import { createEventSchema, updateEventSchema } from './event.validation';


const router = Router();

router.post('/', authenticate, authorize('organizer'), validate(createEventSchema), create);
router.get('/', getAll);
router.get('/:id', getOne);
router.patch('/:id', authenticate, authorize('organizer'), validate(updateEventSchema), update);
router.delete('/:id', authenticate, authorize('organizer'), remove);
export default router;
