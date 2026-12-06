import { Router } from 'express';
import { obtenerKpis, seriesMttr, distribucionEstados, distribucionPasarela, seriesCsat, volumenDiario, obtenerComparativo } from '../controllers/kpi.controller';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

router.use(authenticate);
router.use(requireRole('administrador', 'responsable_sede'));

router.get('/', asyncHandler(obtenerKpis));
router.get('/mttr', asyncHandler(seriesMttr));
router.get('/estados', asyncHandler(distribucionEstados));
router.get('/pasarelas', asyncHandler(distribucionPasarela));
router.get('/csat', asyncHandler(seriesCsat));
router.get('/volumen', asyncHandler(volumenDiario));
router.get('/comparativo', asyncHandler(obtenerComparativo));

export default router;
