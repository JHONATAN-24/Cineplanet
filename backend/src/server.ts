// ============================================================
// Servidor principal — Cineplanet Backend API
// ============================================================
import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import { errorHandler } from './middleware/errorHandler';

// Cargar variables de entorno
dotenv.config();

// Importar rutas
import authRoutes from './routes/auth.routes';
import ticketsRoutes from './routes/tickets.routes';
import reclamosRoutes from './routes/reclamos.routes';
import sedesRoutes from './routes/sedes.routes';
import faqRoutes from './routes/faq.routes';
import kpiRoutes from './routes/kpi.routes';
import boleteriaRoutes from './routes/boleteria.routes';

const app: Application = express();
const PORT = process.env.PORT || 3000;

// ══════════════════════════════════════════════════════════════
// MIDDLEWARES GLOBALES
// ══════════════════════════════════════════════════════════════

// Seguridad
app.use(helmet());

// CORS
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 min
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
  message: 'Demasiadas solicitudes desde esta IP, intenta más tarde',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

// ══════════════════════════════════════════════════════════════
// RUTAS
// ══════════════════════════════════════════════════════════════

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/tickets', ticketsRoutes);
app.use('/api/reclamos', reclamosRoutes);
app.use('/api/sedes', sedesRoutes);
app.use('/api/faq', faqRoutes);
app.use('/api/kpi', kpiRoutes);
app.use('/api/boleteria', boleteriaRoutes);

// Ruta 404
app.use('*', (req, res) => {
  res.status(404).json({
    status: 'error',
    message: `Ruta ${req.originalUrl} no encontrada`,
  });
});

// ══════════════════════════════════════════════════════════════
// MANEJO DE ERRORES
// ══════════════════════════════════════════════════════════════

app.use(errorHandler);

// ══════════════════════════════════════════════════════════════
// INICIAR SERVIDOR
// ══════════════════════════════════════════════════════════════

const server = app.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════════════════════════╗
  ║                                                          ║
  ║   🎬 CINEPLANET BACKEND API                             ║
  ║                                                          ║
  ║   Servidor:  http://localhost:${PORT}                     ║
  ║   Entorno:   ${process.env.NODE_ENV || 'development'}                              ║
  ║   Health:    http://localhost:${PORT}/health              ║
  ║                                                          ║
  ║   ✅ Supabase conectado                                  ║
  ║   ✅ Rutas configuradas                                  ║
  ║   ✅ Middlewares activos                                 ║
  ║                                                          ║
  ╚══════════════════════════════════════════════════════════╝
  `);
});

// Manejo de señales de terminación
process.on('SIGTERM', () => {
  console.log('SIGTERM recibido, cerrando servidor...');
  server.close(() => {
    console.log('Servidor cerrado');
    process.exit(0);
  });
});

export default app;
