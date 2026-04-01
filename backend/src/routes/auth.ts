import { Router } from 'express';
import { register, login, refresh, logout, me } from '../controllers/authController';
import { authenticate } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router();

router.post('/register',
  validateBody({
    email: { required: true, type: 'email' },
    password: { required: true, minLength: 8 },
    firstName: { required: true },
    lastName: { required: true },
    orgName: { required: false, minLength: 2, maxLength: 100 },
    inviteToken: { required: false },
  }),
  register
);

router.post('/login',
  validateBody({ email: { required: true, type: 'email' }, password: { required: true } }),
  login
);

router.post('/refresh', refresh);

router.post('/logout', logout);

router.get('/me', authenticate, me);

export default router;
