// ============================================================
// SocioPage — Ruta: /socio
// Programa de fidelización Socio Cineplanet
// ============================================================
import { useNavigate } from 'react-router-dom';
import {
  ChevronRight, Ticket, Gift, Star, Smartphone,
  Lock, Zap, Shield, ArrowRight,
} from 'lucide-react';

// ── Datos mock ────────────────────────────────────────────────
const NIVELES = [
  {
    id: 'clasico',
    nombre: 'Clásico',
    visitas: '0 a 15 visitas',
    color: '#5B6E8A',
    iconColor: '#8FA3BB',
    locked: false,
  },
  {
    id: 'plata',
    nombre: 'Plata',
    visitas: '16 a 29 visitas',
    color: '#8A9BB0',
    iconColor: '#B0BEC5',
    locked: true,
  },
  {
    id: 'oro',
    nombre: 'Oro',
    visitas: '30 a 59 visitas',
    color: '#C8933E',
    iconColor: '#E0B060',
    locked: true,
  },
  {
    id: 'black',
    nombre: 'Black',
    visitas: '60+ visitas',
    color: '#1A1A2E',
    iconColor: '#4A4A6A',
    locked: true,
  },
];

const BENEFICIOS = [
  {
    icono: Ticket,
    titulo: 'Entradas 2×1',
    descripcion: 'Todos los martes con tu tarjeta Socio en cualquier sede.',
    color: '#CB2054',
  },
  {
    icono: Gift,
    titulo: 'Dulcería exclusiva',
    descripcion: 'Descuentos en combos solo para Socios Cineplanet.',
    color: '#DE9430',
  },
  {
    icono: Star,
    titulo: 'Preventas',
    descripcion: 'Acceso anticipado a los grandes estrenos del año.',
    color: '#B5127F',
  },
  {
    icono: Smartphone,
    titulo: 'App Cineplanet',
    descripcion: 'Compra fácil y rápido, gestiona tus entradas desde tu celular.',
    color: '#15A9B8',
  },
  {
    icono: Zap,
    titulo: 'Beneficios desde el primer día',
    descripcion: 'No necesitas acumular puntos. Desde el día 1 eres Socio.',
    color: '#30A67D',
  },
  {
    icono: Shield,
    titulo: 'Exclusivo para Socios',
    descripcion: 'Sorteos, eventos especiales y funciones privadas.',
    color: '#7E2582',
  },
];

const ACCENT_COLORS = ['#B5127F','#CB2054','#D1592B','#DE9430','#FAE93F','#9CC450','#30A67D','#15A9B8'];

// ── Componente principal ──────────────────────────────────────
export default function SocioPage() {
  const navigate = useNavigate();

  return (
    <div className="bg-white">

      {/* ═══ HERO ═══ */}
      <section className="bg-primary-dark relative overflow-hidden" style={{ minHeight: '380px' }}>
        {/* Fondo decorativo */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          {Array.from({ length: 4 }).map((_, r) =>
            Array.from({ length: 6 }).map((_, c) => (
              <div
                key={`${r}-${c}`}
                className="absolute rounded-2xl opacity-[0.07]"
                style={{
                  width: 110, height: 110,
                  left: c * 180 - 50, top: r * 120 - 30,
                  backgroundColor: ACCENT_COLORS[(r + c) % ACCENT_COLORS.length],
                  transform: 'skewX(-12deg)',
                }}
              />
            ))
          )}
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8
          py-14 sm:py-20 flex flex-col md:flex-row items-center gap-10">
          {/* Copy */}
          <div className="flex-1 text-left">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white
              leading-tight mb-4">
              Socio Cineplanet
            </h1>
            <p className="text-white/70 text-base sm:text-lg mb-8 max-w-md">
              Disfruta más el cine con beneficios y experiencias exclusivas pensadas para ti.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => navigate('/login?tab=registro')}
                className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark
                  text-white font-extrabold px-7 py-3.5 rounded-xl transition-colors shadow-lg text-sm"
              >
                Afíliate gratis
                <ChevronRight size={18} />
              </button>
              <button
                className="inline-flex items-center gap-2 border-2 border-white/40
                  hover:border-white text-white font-bold px-7 py-3.5
                  rounded-xl transition-colors text-sm"
              >
                Conoce más
              </button>
            </div>

            {/* Mini íconos de propuesta */}
            <div className="flex flex-wrap gap-6 mt-8">
              {[
                { icono: Gift,       texto: 'Gratis y fácil de unirte' },
                { icono: Zap,        texto: 'Beneficios desde el primer día' },
                { icono: Lock,       texto: 'Exclusivo para socios' },
              ].map(({ icono: Icono, texto }) => (
                <div key={texto} className="flex items-center gap-2 text-white/70 text-xs">
                  <Icono size={15} className="text-accent-yellow" />
                  {texto}
                </div>
              ))}
            </div>
          </div>

          {/* Imagen simulada — rectángulo oscuro con texto */}
          <div
            className="hidden md:flex flex-shrink-0 w-80 h-56 rounded-2xl items-end
              justify-center overflow-hidden relative"
            style={{ background: 'linear-gradient(135deg, #0D1B4B 0%, #1A3372 100%)' }}
          >
            <div className="absolute inset-0 flex items-center justify-center opacity-10">
              <Star size={80} color="white" />
            </div>
            <span className="relative z-10 mb-6 text-white/40 text-xs font-bold tracking-widest uppercase">
              Socio Cineplanet
            </span>
          </div>
        </div>
      </section>

      {/* ═══ MÁS VISITAS, MÁS BENEFICIOS ═══ */}
      <section className="py-14 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-app-text mb-2">
            Más visitas, más beneficios
          </h2>
          <p className="text-app-muted text-sm mb-10">
            Cada visita al cine cuenta para{' '}
            <span className="font-bold text-primary">subir de categoría</span> y acceder a más beneficios.
          </p>

          {/* Niveles */}
          <div className="flex flex-col sm:flex-row items-stretch justify-center gap-0">
            {NIVELES.map((nivel, i) => (
              <div key={nivel.id} className="flex items-center">
                {/* Tarjeta de nivel */}
                <div
                  className={`relative flex flex-col items-center px-6 py-6 rounded-2xl
                    border-2 w-40 ${nivel.locked ? 'opacity-60' : ''}`}
                  style={{
                    borderColor: nivel.color + '55',
                    backgroundColor: nivel.color + '0D',
                  }}
                >
                  {/* Ícono de cara estilo Socio */}
                  <div
                    className="w-12 h-12 rounded-full border-4 flex items-center justify-center mb-2"
                    style={{ borderColor: nivel.iconColor, backgroundColor: nivel.color + '22' }}
                  >
                    {nivel.locked
                      ? <Lock size={18} style={{ color: nivel.iconColor }} />
                      : <Star size={18} style={{ color: nivel.iconColor }} />
                    }
                  </div>
                  <p className="font-extrabold text-sm" style={{ color: nivel.color }}>
                    {nivel.nombre}
                  </p>
                  <p className="text-xs text-app-muted mt-1 text-center leading-tight">
                    {nivel.visitas}
                  </p>
                </div>
                {/* Flecha entre niveles */}
                {i < NIVELES.length - 1 && (
                  <ArrowRight size={18} className="text-app-border mx-2 flex-shrink-0" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ BENEFICIOS ═══ */}
      <section className="py-14 sm:py-20 bg-app-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-app-text mb-2 text-center">
            ¿Qué incluye ser Socio?
          </h2>
          <p className="text-app-muted text-sm mb-10 text-center">
            Beneficios dentro y fuera del cine para aprovechar al máximo cada visita.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {BENEFICIOS.map(({ icono: Icono, titulo, descripcion, color }) => (
              <div
                key={titulo}
                className="bg-white border border-app-border rounded-2xl p-5
                  hover:shadow-md transition-shadow group"
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center mb-3"
                  style={{ backgroundColor: color + '1A' }}
                >
                  <Icono size={22} style={{ color }} />
                </div>
                <p className="font-bold text-app-text text-sm mb-1">{titulo}</p>
                <p className="text-xs text-app-muted leading-relaxed">{descripcion}</p>
              </div>
            ))}
          </div>

          {/* CTA final */}
          <div className="text-center mt-12">
            <button
              onClick={() => navigate('/login?tab=registro')}
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark
                text-white font-extrabold px-10 py-4 rounded-xl transition-colors shadow-lg text-sm"
            >
              Únete ahora — es gratis
              <ChevronRight size={18} />
            </button>
            <p className="text-xs text-app-muted mt-3">
              Sin cuota de inscripción. Cancela cuando quieras.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
