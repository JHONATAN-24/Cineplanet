// ============================================================
// DulceriaPage — Ruta: /dulceria
// Selector de sede + catálogo de combos de dulcería
// ============================================================
import { useState } from 'react';
import { ChevronDown, ShoppingBag, ArrowRight, Star } from 'lucide-react';

// ── Datos mock ────────────────────────────────────────────────
const CIUDADES = [
  'Lima', 'Arequipa', 'Trujillo', 'Chiclayo', 'Cusco', 'Piura',
];

const CINES_POR_CIUDAD: Record<string, string[]> = {
  Lima:      ['CP San Miguel', 'CP La Molina', 'CP Norte', 'CP Primavera', 'CP San Borja', 'CP Risso', 'CP Pro'],
  Arequipa:  ['CP Arequipa Mall Plaza', 'CP Arequipa Paseo Central'],
  Trujillo:  ['CP Real Plaza Trujillo'],
  Chiclayo:  ['CP Chiclayo'],
  Cusco:     ['CP Cusco'],
  Piura:     ['CP Real Plaza Piura'],
};

interface Combo {
  id: string;
  nombre: string;
  descripcion: string;
  precio: string;
  precioSocio?: string;
  color: string;
  badge?: string;
  popular?: boolean;
}

const COMBOS: Combo[] = [
  {
    id: 'co1',
    nombre: 'Combo Personal',
    descripcion: 'Popcorn mediano + gaseosa mediana.',
    precio: 'S/ 22.90',
    precioSocio: 'S/ 18.90',
    color: '#D1592B',
    badge: 'Más vendido',
    popular: true,
  },
  {
    id: 'co2',
    nombre: 'Combo Dúo',
    descripcion: '2 popcorn medianos + 2 gaseosas medianas.',
    precio: 'S/ 39.90',
    precioSocio: 'S/ 33.90',
    color: '#CB2054',
    badge: 'Para dos',
  },
  {
    id: 'co3',
    nombre: 'Combo Familiar',
    descripcion: '1 popcorn grande + 2 popcorn pequeños + 4 gaseosas medianas.',
    precio: 'S/ 59.90',
    precioSocio: 'S/ 49.90',
    color: '#DE9430',
  },
  {
    id: 'co4',
    nombre: 'Popcorn Solo Grande',
    descripcion: 'Palomitas grandes en presentación especial Socio.',
    precio: 'S/ 17.90',
    color: '#B5127F',
  },
  {
    id: 'co5',
    nombre: 'Hot Dog Combo',
    descripcion: 'Hot dog clásico + nachos + gaseosa pequeña.',
    precio: 'S/ 26.90',
    precioSocio: 'S/ 22.90',
    color: '#30A67D',
  },
  {
    id: 'co6',
    nombre: 'Combo Dulce',
    descripcion: 'Popcorn de caramelo + chocolate mediano + agua.',
    precio: 'S/ 24.90',
    color: '#15A9B8',
    badge: 'Nuevo',
  },
];

// ── Selector con chevron ──────────────────────────────────────
function Selector({ valor, opciones, onChange, placeholder }: {
  valor: string; opciones: string[]; onChange: (v: string) => void; placeholder: string;
}) {
  return (
    <div className="relative min-w-[200px]">
      <select
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none pl-3 pr-8 py-2.5 rounded-lg border-2 border-app-border
          bg-white text-sm text-app-text focus:outline-none focus:border-primary
          focus:ring-2 focus:ring-primary/20 transition-colors cursor-pointer"
      >
        <option value="">{placeholder}</option>
        {opciones.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-app-muted pointer-events-none" />
    </div>
  );
}

// ── Tarjeta de combo ──────────────────────────────────────────
function TarjetaCombo({ combo }: { combo: Combo }) {
  return (
    <div className="bg-white border border-app-border rounded-2xl overflow-hidden
      hover:shadow-md transition-shadow group">
      {/* Imagen simulada */}
      <div
        className="w-full h-40 relative overflow-hidden flex items-center justify-center"
        style={{ backgroundColor: combo.color }}
      >
        <div className="absolute inset-0"
          style={{ background: `linear-gradient(160deg, ${combo.color}99 0%, ${combo.color} 100%)` }} />
        <ShoppingBag size={40} color="white" className="relative z-10 opacity-30" />
        {combo.badge && (
          <span className="absolute top-3 left-3 bg-accent-yellow text-primary-dark
            text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wide shadow">
            {combo.badge}
          </span>
        )}
        {combo.popular && (
          <div className="absolute top-3 right-3 flex items-center gap-1 bg-white/20
            text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
            <Star size={9} className="fill-white" />
            Popular
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-4">
        <p className="font-bold text-app-text text-sm group-hover:text-primary transition-colors">
          {combo.nombre}
        </p>
        <p className="text-xs text-app-muted mt-1 leading-relaxed mb-3">
          {combo.descripcion}
        </p>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-base font-extrabold text-primary">{combo.precio}</p>
            {combo.precioSocio && (
              <p className="text-xs text-app-muted">
                Socio: <span className="font-bold text-accent-teal">{combo.precioSocio}</span>
              </p>
            )}
          </div>
          <button
            className="flex items-center gap-1 bg-primary hover:bg-primary-dark text-white
              text-xs font-bold px-3 py-2 rounded-lg transition-colors"
          >
            Agregar
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Componente principal ──────────────────────────────────────
export default function DulceriaPage() {
  const [ciudad, setCiudad] = useState('');
  const [cine,   setCine]   = useState('');

  const cinesDisponibles = ciudad ? (CINES_POR_CIUDAD[ciudad] ?? []) : [];
  const puedeVerCatalogo = ciudad !== '' && cine !== '';

  function handleCiudad(v: string) {
    setCiudad(v);
    setCine('');
  }

  return (
    <div className="bg-white min-h-screen">

      {/* ══ Hero con foto de fondo simulada ══ */}
      <section className="relative overflow-hidden" style={{ minHeight: '300px' }}>
        {/* Fondo: 3 rectangulos simulando fotos */}
        <div className="flex h-64 sm:h-72">
          {[
            { color1: '#1A1A2E', color2: '#B5127F' },
            { color1: '#0D1B4B', color2: '#204D8A' },
            { color1: '#1A1A2E', color2: '#CB2054' },
          ].map(({ color1, color2 }, i) => (
            <div
              key={i}
              className="flex-1 relative overflow-hidden"
              style={{ background: `linear-gradient(160deg, ${color1} 0%, ${color2} 100%)` }}
            >
              <div className="absolute inset-0 flex items-center justify-center opacity-10">
                <ShoppingBag size={60} color="white" />
              </div>
              {/* Texto de marca */}
              <div className="absolute bottom-3 left-3 flex gap-2">
                <span className="bg-primary text-white text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase">
                  socio
                </span>
                <span className="bg-white/20 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                  cineplanet
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ══ Selector de sede ══ */}
      <section className="bg-white border-b border-app-border">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 text-center">
          <h2 className="text-xl sm:text-2xl font-extrabold text-primary-dark mb-1">
            Escoge un Cineplanet para comprar productos de nuestra dulcería
          </h2>
          <p className="text-app-muted text-sm mb-7">
            Selecciona tu ciudad y el cine para ver el catálogo disponible.
          </p>
          <div className="flex flex-wrap gap-3 justify-center items-center">
            <Selector
              valor={ciudad}
              opciones={CIUDADES}
              onChange={handleCiudad}
              placeholder="Selecciona una ciudad"
            />
            <Selector
              valor={cine}
              opciones={cinesDisponibles}
              onChange={setCine}
              placeholder="Selecciona un cine"
            />
            <button
              disabled={!puedeVerCatalogo}
              className={`flex items-center gap-2 font-bold text-sm px-6 py-2.5 rounded-xl
                transition-colors
                ${puedeVerCatalogo
                  ? 'bg-primary hover:bg-primary-dark text-white shadow-sm'
                  : 'bg-app-border text-app-muted cursor-not-allowed'
                }`}
            >
              <ArrowRight size={15} />
              Continuar
            </button>
          </div>
        </div>
      </section>

      {/* ══ Catálogo de combos ══ */}
      <section className="bg-app-bg py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {!puedeVerCatalogo ? (
            <div className="text-center py-16 text-app-muted">
              <ShoppingBag size={40} className="mx-auto mb-3 opacity-30" />
              <p className="font-semibold">Selecciona una ciudad y un cine para ver los combos disponibles.</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-extrabold text-app-text">
                  Combos disponibles — {cine}
                </h2>
                <span className="text-xs text-app-muted">
                  Precios en soles. Válidos en dulcería física.
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {COMBOS.map((c) => <TarjetaCombo key={c.id} combo={c} />)}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
