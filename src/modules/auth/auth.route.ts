import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware';
import { login, signup } from './auth.controller';
import { loginSchema, signupSchema } from './auth.validation';

const router = Router();

router.post('/signup', validate(signupSchema), signup);
router.post('/login', validate(loginSchema), login);

export default router;