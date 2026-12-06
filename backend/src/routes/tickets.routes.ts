import { Router } from 'express';
import { listarTickets, obtenerTicket, crearTicket, cambiarEstado, guardarEncuesta } from '../controllers/tickets.controller';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticate, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { crearTicketSchema, cambiarEstadoTicketSchema, encuestaCsatSchema } from '../validations/schemas';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(listarTickets));
router.get('/:id', asyncHandler(obtenerTicket));
router.post('/', requireRole('cliente'), validate(crearTicketSchema), asyncHandler(crearTicket));
router.patch('/:id/estado', requireRole('responsable_sede', 'administrador', 'empleado'), validate(cambiarEstadoTicketSchema), asyncHandler(cambiarEstado));
router.post('/:id/encuesta', requireRole('cliente'), validate(encuestaCsatSchema), asyncHandler(guardarEncuesta));

export default router;
