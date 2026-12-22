import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { cancel, create, getMine } from './booking.controller';
import { createBookingSchema } from './booking.validation';

const router = Router();

router.post('/', authenticate, validate(createBookingSchema), create);
router.get('/', authenticate, getMine);
router.patch('/:id/cancel', authenticate, cancel);

export default router;