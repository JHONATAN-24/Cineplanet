// ============================================================
// Mis Reportes — con la misma cabecera que MisBeneficios
// ============================================================
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText, HelpCircle, Clock, CheckCircle2,
  AlertCircle, XCircle, ArrowRight,
  Facebook, Instagram, Twitter, Youtube, Mail,
} from 'lucide-react';
import { useReportes, type EstadoReporte } from '../../context/ReportesContext';
import { useAuth } from '../../context/AuthContext';
import LogoCineplanet from '../../components/layout/LogoCineplanet';
import DecorativeBanner from '../../components/layout/DecorativeBanner';

// ── Tabs (misma lista que MisBeneficios) ──────────────────────
const TABS = [
  { id: 'beneficios',      label: 'Mis Beneficios',  href: '/cliente/mis-beneficios'  },
  { id: 'compras',         label: 'Mis Compras',     href: '/cliente/mis-compras'     },
  { id: 'entradas',        label: 'Mis Entradas',    href: '/cliente/mis-entradas'    },
  { id: 'datos',           label: 'Mis Datos',       href: '/cliente/mis-datos'       },
  { id: 'reportes',        label: 'Mis Reportes',    href: '/cliente/mis-reportes'    },
  { id: 'configuraciones', label: 'Configuraciones', href: '/cliente/configuraciones' },
];

const ESTADO_CONFIG: Record<EstadoReporte, {
  label: string; Icon: typeof Clock; clase: string;
}> = {
  'Pendiente':   { label: 'Pendiente',   Icon: Clock,        clase: 'bg-amber-100 text-amber-700 border-amber-200'  },
  'En revisión': { label: 'En revisión', Icon: AlertCircle,  clase: 'bg-blue-100  text-blue-700  border-blue-200'   },
  'Resuelto':    { label: 'Resuelto',    Icon: CheckCircle2, clase: 'bg-green-100 text-green-700 border-green-200'  },
  'Cerrado':     { label: 'Cerrado',     Icon: XCircle,      clase: 'bg-gray-100  text-gray-500  border-gray-200'   },
};

function iniciales(nombre: string) {
  return nombre.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}

function formatFecha(iso: string) {
  return new Date(iso).toLocaleDateString('es-PE', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export default function MisReportes() {
  const { reportes } = useReportes();
  const { usuario }  = useAuth();
  const navigate     = useNavigate();

  if (!usuario) return null;
  const nombre = usuario.nombre;
  const correo = usuario.correo;

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── Hero ─────────────────────────────────────────── */}
      <div className="relative bg-gradient-to-br from-[#0056b3] via-[#1a7fd4] to-[#29a8e0] overflow-hidden"
        style={{ minHeight: '220px' }}>
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
          <div className="absolute w-48 h-48 rounded-3xl bg-white/10 -top-10 right-16 rotate-12" />
          <div className="absolute w-32 h-32 rounded-3xl bg-white/10 top-8 right-64 -rotate-6" />
          <div className="absolute w-24 h-24 rounded-3xl bg-white/10 -bottom-6 right-32 rotate-6" />
          <div className="absolute w-16 h-16 rounded-2xl bg-white/15 top-4 right-40 rotate-12" />
          <div className="absolute w-8  h-8  rounded-full bg-white/20 top-6 right-80" />
          <div className="absolute w-5  h-5  rounded-full bg-white/25 bottom-8 right-56" />
        </div>
        <div className="relative max-w-5xl mx-auto px-6 sm:px-8 lg:px-10 py-12 sm:py-16">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-white/20 border-2 border-white/30
              flex items-center justify-center shrink-0 shadow-lg">
              <span className="text-white font-extrabold text-2xl select-none">
                {iniciales(nombre)}
              </span>
            </div>
            <div>
              <p className="text-white/70 text-sm font-medium mb-1">¡Hola, bienvenido/a!</p>
              <h1 className="text-white text-3xl sm:text-4xl font-extrabold leading-tight">
                Bienvenido/a a tu perfil
              </h1>
              <p className="text-white/70 text-sm mt-1.5">Revisa todos tus beneficios</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 sm:px-8 lg:px-10 py-6">

        {/* Aviso */}
        <div className="bg-white border border-gray-200 rounded-xl px-4 py-3 mb-6 flex items-start gap-2">
          <span className="text-blue-600 font-black shrink-0">ℹ</span>
          <div>
            <p className="text-sm font-bold text-gray-800">Información importante</p>
            <p className="text-xs text-gray-500">Estamos actualizando tu información. Algunos datos pueden demorar en reflejarse.</p>
          </div>
        </div>

        {/* ── Tarjeta socio + visitas + puntos ─────────── */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 mb-6">
          <div className="flex flex-col sm:flex-row gap-6 divide-y sm:divide-y-0 sm:divide-x divide-gray-200">

            {/* Tarjeta socio */}
            <div className="flex flex-col items-start gap-2 sm:pr-6 pb-4 sm:pb-0">
              <p className="text-sm font-semibold text-gray-700">{nombre}</p>
              <p className="text-xs text-gray-400">{correo}</p>
              <div className="w-36 h-20 rounded-xl bg-gradient-to-br from-[#0056b3] to-[#1a7fd4]
                shadow-md flex flex-col items-center justify-center gap-1 border border-blue-300/30 relative overflow-hidden">
                <div className="absolute inset-0 opacity-10"
                  style={{ backgroundImage: 'repeating-linear-gradient(45deg,#fff 0,#fff 1px,transparent 0,transparent 50%)', backgroundSize: '8px 8px' }} />
                <span className="text-white font-black text-sm tracking-widest z-10">socio</span>
                <div className="w-20 h-px bg-white/30 z-10" />
                <span className="text-white/60 text-[10px] z-10">Clásico</span>
              </div>
              <button className="text-xs text-blue-600 font-semibold hover:underline">Ver Tarjeta</button>
            </div>

            {/* Mis Visitas */}
            <div className="flex flex-col items-center justify-center gap-1 flex-1 py-4 sm:py-0 sm:px-6">
              <p className="text-sm font-bold text-gray-700">Mis Visitas</p>
              <div className="relative w-20 h-20 my-1">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="34" fill="none" stroke="#e5e7eb" strokeWidth="6"/>
                  <circle cx="40" cy="40" r="34" fill="none" stroke="#0056b3" strokeWidth="6"
                    strokeDasharray="213.6" strokeDashoffset="213.6" strokeLinecap="round"/>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-extrabold text-gray-800 leading-none">0</span>
                  <span className="text-[10px] text-gray-400">visitas</span>
                </div>
              </div>
              <p className="text-xs font-bold text-blue-600">+16 Visitas</p>
              <p className="text-[11px] text-gray-400 text-center">
                Serás cliente <strong>Plata</strong> en el <strong>2027</strong>
              </p>
            </div>

            {/* Mis Puntos */}
            <div className="flex flex-col items-center justify-center gap-1 flex-1 pt-4 sm:pt-0 sm:pl-6">
              <p className="text-sm font-bold text-gray-700">Mis Puntos</p>
              <div className="flex items-baseline gap-1 my-2">
                <span className="text-3xl font-extrabold text-gray-800">0.00</span>
                <span className="text-sm font-bold text-gray-500">pts</span>
              </div>
              <p className="text-xs text-gray-400">Puntos Disponibles</p>
            </div>
          </div>
        </div>

        {/* ── Tabs ─────────────────────────────────────── */}
        <div className="border-b border-gray-200 mb-8">
          <div className="flex overflow-x-auto scrollbar-none">
            {TABS.map(({ id, label, href }) => (
              <button
                key={id}
                onClick={() => navigate(href)}
                className={`px-4 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors min-h-[44px]
                  ${id === 'reportes'
                    ? 'border-red-500 text-red-500'
                    : 'border-transparent text-gray-500 hover:text-gray-800'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Contenido: Mis Reportes ───────────────────── */}
        {(() => {
          // Reportes demo estáticos + reportes reales del usuario
          const DEMOS = [
            {
              id: 'demo-1',
              titulo: 'Cobro no reflejado',
              referencia: 'REP-20250601-0001',
              descripcion: 'Se realizó el cobro de S/ 50.00 por 2 entradas para Horizonte Oscuro (2D) en Cineplanet San Miguel, pero las entradas no llegaron al correo ni al celular.',
              fecha: '2025-06-01T14:32:00.000Z',
              estado: 'Resuelto' as const,
            },
            {
              id: 'demo-2',
              titulo: 'Cobro duplicado',
              referencia: 'REP-20250618-0002',
              descripcion: 'Se realizaron dos cobros de S/ 42.00 por la misma compra de una entrada IMAX para Dragones del Sur en Cineplanet Primavera.',
              fecha: '2025-06-18T10:15:00.000Z',
              estado: 'En revisión' as const,
            },
            {
              id: 'demo-3',
              titulo: 'Cobro no reflejado',
              referencia: 'REP-20250704-0003',
              descripcion: 'Se realizó el cobro de S/ 68.00 por el Combo Familiar + 2 entradas 2D, sin embargo las entradas no aparecen en la app ni en el correo registrado.',
              fecha: '2025-07-04T18:50:00.000Z',
              estado: 'Pendiente' as const,
            },
          ];

          const todos = [...DEMOS, ...reportes];

          return (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  {todos.length} reporte{todos.length !== 1 ? 's' : ''} registrado{todos.length !== 1 ? 's' : ''}
                </p>
                <Link to="/cliente/faq"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:underline">
                  <HelpCircle size={13} />
                  Ir a Ayuda
                </Link>
              </div>

              {todos.map((r) => {
                const cfg = ESTADO_CONFIG[r.estado];
                const { Icon } = cfg;
                return (
                  <div key={r.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 sm:p-5
                    hover:border-blue-200 transition-colors">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center shrink-0 mt-0.5">
                          <FileText size={16} className="text-blue-600" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-gray-800">{r.titulo}</p>
                          <p className="text-xs text-gray-400 font-mono mt-0.5">{r.referencia}</p>
                          <p className="text-xs text-gray-500 mt-1 leading-relaxed line-clamp-2">{r.descripcion}</p>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1
                        rounded-full border shrink-0 ${cfg.clase}`}>
                        <Icon size={11} />
                        {cfg.label}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                      <span className="text-xs text-gray-400 flex items-center gap-1">
                        <Clock size={11} />
                        {formatFecha(r.fecha)}
                      </span>
                      <span className="text-xs text-gray-400">
                        Un especialista revisará tu caso en menos de 15 minutos.
                      </span>
                    </div>
                  </div>
                );
              })}

              <div className="mt-4 bg-[#0a1f44] rounded-2xl p-5 text-center">
                <p className="text-white font-bold text-sm mb-1">¿Tienes otro problema?</p>
                <p className="text-white/70 text-xs mb-3">Visita el Centro de Ayuda para registrar un nuevo reporte.</p>
                <Link to="/cliente/faq"
                  className="inline-flex items-center gap-2 bg-yellow-400 text-blue-900
                    font-extrabold text-sm px-5 py-2 rounded-xl hover:bg-yellow-300 transition-colors">
                  Ir al Centro de Ayuda <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          );
        })()}
      </div>

      {/* ── Footer ───────────────────────────────────────── */}
      <footer className="bg-[#0a1f44] text-white mt-16 py-10 px-4">
        <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-4 gap-8 text-sm">
          <div>
            <LogoCineplanet dark size="md" />
            <p className="mt-3 text-white/40 text-xs leading-relaxed">
              Cineplex S.A. | RUC 20429683581<br />Todos los derechos reservados 2025
            </p>
            <div className="flex gap-3 mt-4">
              {[Facebook, Instagram, Twitter, Youtube].map((Icon, i) => (
                <button key={i} className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20
                  flex items-center justify-center transition-colors" aria-label="Red social">
                  <Icon size={15} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="font-bold mb-3 text-white/80 uppercase text-xs tracking-wider">Acerca de Cineplanet</p>
            {['Nosotros','Trabaja en Cineplanet','Ventas Corporativas','Política de SST','Diversidad e Inclusión'].map(l => (
              <p key={l} className="text-white/50 hover:text-white cursor-pointer mb-1 text-xs">{l}</p>
            ))}
          </div>
          <div>
            <p className="font-bold mb-3 text-white/80 uppercase text-xs tracking-wider">Sostenibilidad</p>
            {['Política de Sostenibilidad','Memoria de Gestión 2025'].map(l => (
              <p key={l} className="text-white/50 hover:text-white cursor-pointer mb-1 text-xs">{l}</p>
            ))}
          </div>
          <div>
            <p className="font-bold mb-3 text-white/80 uppercase text-xs tracking-wider">Ayuda y Contacto</p>
            {['Centro de Ayuda','Contáctanos','Boleta Electrónica','Lista de productos permitidos'].map(l => (
              <p key={l} className="text-white/50 hover:text-white cursor-pointer mb-1 text-xs">{l}</p>
            ))}
            <p className="text-white/40 text-xs mt-2 flex items-center gap-1">
              <Mail size={12} /> ayuda@cineplanet.com.pe
            </p>
          </div>
        </div>
        <DecorativeBanner className="h-1.5 mt-8" />
        <div className="max-w-5xl mx-auto pt-4 flex flex-wrap gap-4 justify-between text-xs text-white/30">
          <span>© 2025 Cineplex S.A. Todos los derechos reservados.</span>
          <div className="flex gap-4">
            {['Protección de Datos','Condiciones de uso','Términos','Reglas de Convivencia'].map(l => (
              <span key={l} className="hover:text-white/60 cursor-pointer">{l}</span>
            ))}
          </div>
        </div>
      </footer>

    </div>
  );
}
