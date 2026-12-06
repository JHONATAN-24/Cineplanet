import { Router } from 'express';
import { login, logout, registrarCliente, obtenerSesion } from '../controllers/auth.controller';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { loginSchema, registroSchema } from '../validations/schemas';

const router = Router();

router.post('/login', validate(loginSchema), asyncHandler(login));
router.post('/logout', authenticate, asyncHandler(logout));
router.post('/registro', validate(registroSchema), asyncHandler(registrarCliente));
router.get('/sesion', asyncHandler(obtenerSesion));

export default router;
