import { Router } from 'express';
import { listarFaqs, obtenerFaq, buscarFaqs, incrementarUtil } from '../controllers/faq.controller';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

router.get('/', asyncHandler(listarFaqs));
router.get('/buscar', asyncHandler(buscarFaqs));
router.get('/:id', asyncHandler(obtenerFaq));
router.post('/:id/util', asyncHandler(incrementarUtil));

export default router;
