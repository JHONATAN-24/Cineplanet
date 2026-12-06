import { Router } from 'express';
import {
  listarSedes, obtenerSede, obtenerMiSede,
  listarTrabajadores, crearUsuarioSede, listarUsuarios,
  toggleActivoUsuario
} from '../controllers/sedes.controller';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticate, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { crearUsuarioSedeSchema } from '../validations/schemas';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(listarSedes));
router.get('/mi-sede', requireRole('responsable_sede', 'empleado'), asyncHandler(obtenerMiSede));
router.get('/:id', asyncHandler(obtenerSede));
router.get('/:id/trabajadores', requireRole('responsable_sede', 'administrador'), asyncHandler(listarTrabajadores));

// Gestión de usuarios (admin)
router.get('/admin/usuarios', requireRole('administrador'), asyncHandler(listarUsuarios));
router.post('/admin/usuarios', requireRole('administrador'), validate(crearUsuarioSedeSchema), asyncHandler(crearUsuarioSede));
router.patch('/admin/usuarios/:id/toggle', requireRole('administrador'), asyncHandler(toggleActivoUsuario));

export default router;
