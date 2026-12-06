import { Router } from 'express';
import {
  listarPeliculas, listarFunciones, obtenerFuncion,
  listarSalas, obtenerTarifas, verificarPromocion,
  crearVenta, listarVentasTurno, anularVenta,
  abrirCaja, cerrarCaja, listarMovimientos, obtenerTurnoActivo,
  canjearCompraWeb, listarComprasWeb
} from '../controllers/boleteria.controller';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticate, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { crearVentaSchema, anularVentaSchema, abrirCajaSchema, cerrarCajaSchema } from '../validations/schemas';

const router = Router();

router.use(authenticate);

// Públicas (autenticado)
router.get('/peliculas', asyncHandler(listarPeliculas));
router.get('/funciones', asyncHandler(listarFunciones));
router.get('/funciones/:id', asyncHandler(obtenerFuncion));

// Solo empleados y admin
router.use(requireRole('empleado', 'administrador'));

router.get('/salas', asyncHandler(listarSalas));
router.get('/tarifas', asyncHandler(obtenerTarifas));
router.post('/promociones/verificar', asyncHandler(verificarPromocion));

// Ventas
router.post('/ventas', validate(crearVentaSchema), asyncHandler(crearVenta));
router.get('/ventas/turno', asyncHandler(listarVentasTurno));
router.post('/ventas/:id/anular', validate(anularVentaSchema), asyncHandler(anularVenta));

// Caja
router.get('/caja/turno-activo', asyncHandler(obtenerTurnoActivo));
router.post('/caja/abrir', validate(abrirCajaSchema), asyncHandler(abrirCaja));
router.post('/caja/cerrar', validate(cerrarCajaSchema), asyncHandler(cerrarCaja));
router.get('/caja/movimientos', asyncHandler(listarMovimientos));

// Compras web
router.get('/compras-web', asyncHandler(listarComprasWeb));
router.post('/compras-web/:codigo/canjear', asyncHandler(canjearCompraWeb));

export default router;
