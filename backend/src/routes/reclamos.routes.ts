import { Router } from 'express';
import {
  listarReclamos, obtenerReclamo, crearReclamo,
  cambiarEstadoReclamo, responderReclamo, obtenerMotivos,
  listarReclamosMios
} from '../controllers/reclamos.controller';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticate, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { crearReclamoSchema, responderReclamoSchema } from '../validations/schemas';

const router = Router();

// Motivos son públicos
router.get('/motivos', asyncHandler(obtenerMotivos));

// Rutas autenticadas
router.use(authenticate);

router.get('/', asyncHandler(listarReclamos));
router.get('/mis-reclamos', requireRole('cliente'), asyncHandler(listarReclamosMios));
router.get('/:id', asyncHandler(obtenerReclamo));
router.post('/', requireRole('cliente'), validate(crearReclamoSchema), asyncHandler(crearReclamo));
router.patch('/:id/estado', requireRole('responsable_sede', 'administrador'), asyncHandler(cambiarEstadoReclamo));
router.post('/:id/respuesta', requireRole('responsable_sede', 'administrador'), validate(responderReclamoSchema), asyncHandler(responderReclamo));

export default router;
