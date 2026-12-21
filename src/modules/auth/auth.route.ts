import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware';
import { signup } from './auth.controller';
import { signupSchema } from './auth.validation';

const router = Router();

router.post('/signup', validate(signupSchema), signup);

export default router;