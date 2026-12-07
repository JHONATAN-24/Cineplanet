// ============================================================
// PromocionesPage — Ruta: /promociones
// Tarjetas de promociones vigentes con imagen simulada + CTA
// ============================================================
import { Tag, ChevronRight } from 'lucide-react';

// ── Datos mock ────────────────────────────────────────────────
interface Promo {
  id: string;
  titulo: string;
  descripcion: string;
  detalle: string;
  color: string;
  colorAccent: string;
  badge?: string;
}

const PROMOCIONES: Promo[] = [
  {
    id: 'p1',
    titulo:      'Promo 2×1 con Entel',
    descripcion: 'Eres cine, eres Entel...',
    detalle:     'Eres entel, eres cine. 2×1 todo el año con tu app Entel Perú o código por SMS.',
    color:       '#1A3A8F',
    colorAccent: '#00AADF',
    badge:       'Todo el año',
  },
  {
    id: 'p2',
    titulo:      'Postcards by BTS World Tour',
    descripcion: 'Vive la experiencia BTS en pantalla grande.',
    detalle:     'Proyecciones especiales del BTS World Tour. Función única con contenido exclusivo.',
    color:       '#7E2582',
    colorAccent: '#CB2054',
    badge:       'Edición limitada',
  },
  {
    id: 'p3',
    titulo:      'Martes 2×1 Socio',
    descripcion: 'Todos los martes, entrada doble con tu tarjeta Socio Cineplanet.',
    detalle:     'Válido para cualquier función en cualquier sede. Presentando tu tarjeta digital en la app.',
    color:       '#CB2054',
    colorAccent: '#FAE93F',
    badge:       'Recurrente',
  },
  {
    id: 'p4',
    titulo:      'Combo Popcorn + Gaseosa',
    descripcion: 'Lleva el combo mediano al precio del pequeño.',
    detalle:     'Válido de lunes a jueves. Solo en dulcería de cines participantes.',
    color:       '#D1592B',
    colorAccent: '#FAE93F',
  },
  {
    id: 'p5',
    titulo:      'Preventa IMAX Spider-Man',
    descripcion: 'Asegura tu asiento en la función de estreno.',
    detalle:     'Compra anticipada con 15% de descuento sobre la tarifa regular IMAX.',
    color:       '#204D8A',
    colorAccent: '#CB2054',
    badge:       'Preventa',
  },
  {
    id: 'p6',
    titulo:      'Cumpleañeros',
    descripcion: '¡Tu entrada gratis el día de tu cumpleaños!',
    detalle:     'Registra tu fecha de nacimiento en la app y recibe tu entrada de regalo. Solo día de cumpleaños.',
    color:       '#30A67D',
    colorAccent: '#FAE93F',
    badge:       'Beneficio Socio',
  },
];

// ── Tarjeta de promoción ──────────────────────────────────────
function TarjetaPromo({ promo }: { promo: Promo }) {
  return (
    <div className="bg-white border border-app-border rounded-2xl overflow-hidden
      hover:shadow-md transition-shadow group">
      {/* Banner visual simulado */}
      <div
        className="w-full h-52 relative overflow-hidden flex items-center justify-center gap-6 px-6"
        style={{ backgroundColor: promo.color }}
      >
        {/* Círculo decorativo */}
        <div
          className="absolute -right-10 -top-10 w-52 h-52 rounded-full opacity-20"
          style={{ backgroundColor: promo.colorAccent }}
        />
        <div
          className="absolute -left-6 -bottom-10 w-36 h-36 rounded-full opacity-15"
          style={{ backgroundColor: promo.colorAccent }}
        />

        {/* Texto del banner */}
        <div className="relative z-10 text-left flex-1 max-w-xs">
          {promo.badge && (
            <span className="inline-block bg-white/20 text-white text-[10px] font-extrabold
              uppercase tracking-widest px-2 py-0.5 rounded-full mb-2">
              {promo.badge}
            </span>
          )}
          <h3 className="text-xl sm:text-2xl font-extrabold text-white leading-tight">
            {promo.titulo}
          </h3>
          <p className="text-white/70 text-sm mt-1">{promo.descripcion}</p>
        </div>

        {/* Icono / logo placeholder */}
        <div
          className="relative z-10 w-20 h-20 rounded-2xl flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: promo.colorAccent + '33', border: `2px solid ${promo.colorAccent}66` }}
        >
          <Tag size={28} style={{ color: promo.colorAccent }} />
        </div>
      </div>

      {/* Cuerpo */}
      <div className="p-5">
        <p className="text-sm text-app-muted leading-relaxed mb-4">{promo.detalle}</p>
        <button
          className="inline-flex items-center gap-1.5 text-xs font-bold text-primary
            border border-primary/40 hover:bg-primary/5 px-4 py-2 rounded-lg transition-colors"
        >
          Términos y condiciones
          <ChevronRight size={13} />
        </button>
      </div>
    </div>
  );
}

// ── Componente principal ──────────────────────────────────────
export default function PromocionesPage() {
  return (
    <div className="bg-app-bg min-h-screen">
      {/* Encabezado */}
      <div className="bg-white border-b border-app-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="flex items-center gap-3 mb-1">
            <Tag size={22} className="text-primary" />
            <h1 className="text-3xl sm:text-4xl font-extrabold text-primary-dark">Promociones</h1>
          </div>
          <p className="text-app-muted text-sm mt-1">
            Descuentos, 2×1 y beneficios exclusivos para vivir el cine al máximo.
          </p>
        </div>
      </div>

      {/* Grilla */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PROMOCIONES.map((p) => <TarjetaPromo key={p.id} promo={p} />)}
        </div>
      </div>
    </div>
  );
}
