// ============================================================
// CinesPage — Ruta: /cines
// Listado de complejos con filtro por ciudad y formato
// ============================================================
import { useState } from 'react';
import { MapPin, Grid3X3, Map, ChevronDown } from 'lucide-react';

// ── Datos mock ────────────────────────────────────────────────
interface Cine {
  id: string;
  nombre: string;
  ciudad: string;
  direccion: string;
  formatos: string[];
  /** Color de fondo para el póster simulado */
  color: string;
}

const CINES_DATA: Cine[] = [
  { id: 'c01', nombre: 'CP Alcazar',                    ciudad: 'Lima',      direccion: 'Av. Santa Cruz 814-816',                       formatos: ['2D', 'REGULAR', '3D'],         color: '#204D8A' },
  { id: 'c02', nombre: 'CP Arequipa Mall Plaza',        ciudad: 'Arequipa',  direccion: 'Av. Ejercito 793 Cayma',                       formatos: ['2D', '3D', 'REGULAR'],         color: '#CB2054' },
  { id: 'c03', nombre: 'CP Arequipa Paseo Central',     ciudad: 'Arequipa',  direccion: 'Av. Arturo Ibañez S/N',                        formatos: ['2D', '3D', 'REGULAR'],         color: '#1F3359' },
  { id: 'c04', nombre: 'CP San Miguel',                 ciudad: 'Lima',      direccion: 'Centro Comercial Plaza San Miguel',            formatos: ['2D', '3D', 'IMAX', 'REGULAR'], color: '#30A67D' },
  { id: 'c05', nombre: 'CP La Molina',                  ciudad: 'Lima',      direccion: 'C.C. La Rambla, La Molina',                    formatos: ['2D', '3D', 'REGULAR'],         color: '#DE9430' },
  { id: 'c06', nombre: 'CP Norte',                      ciudad: 'Lima',      direccion: 'C.C. Mega Plaza, Independencia',               formatos: ['2D', '3D', 'IMAX', 'REGULAR'], color: '#B5127F' },
  { id: 'c07', nombre: 'CP Primavera',                  ciudad: 'Lima',      direccion: 'Av. Angamos Este s/n, Surquillo',              formatos: ['2D', '3D', 'REGULAR'],         color: '#15A9B8' },
  { id: 'c08', nombre: 'CP San Borja',                  ciudad: 'Lima',      direccion: 'C.C. San Borja, San Borja',                    formatos: ['2D', '3D', 'REGULAR'],         color: '#7E2582' },
  { id: 'c09', nombre: 'CP Real Plaza Callao',          ciudad: 'Callao',    direccion: 'Real Plaza Callao, Cercado',                   formatos: ['2D', '3D', 'REGULAR'],         color: '#D1592B' },
  { id: 'c10', nombre: 'CP Cusco',                      ciudad: 'Cusco',     direccion: 'Real Plaza Cusco, Wanchaq',                    formatos: ['2D', '3D', 'REGULAR'],         color: '#9CC450' },
  { id: 'c11', nombre: 'CP Real Plaza Trujillo',        ciudad: 'Trujillo',  direccion: 'Real Plaza Trujillo, Trujillo',                formatos: ['2D', '3D', 'REGULAR'],         color: '#CB2054' },
  { id: 'c12', nombre: 'CP Real Plaza Piura',           ciudad: 'Piura',     direccion: 'Real Plaza Piura, Piura',                      formatos: ['2D', '3D', 'REGULAR'],         color: '#204D8A' },
  { id: 'c13', nombre: 'CP Chiclayo',                   ciudad: 'Chiclayo',  direccion: 'Real Plaza Chiclayo, Chiclayo',                formatos: ['2D', '3D', 'REGULAR'],         color: '#30A67D' },
  { id: 'c14', nombre: 'CP Risso',                      ciudad: 'Lima',      direccion: 'C.C. Risso, Lince',                            formatos: ['2D', 'REGULAR'],               color: '#DE9430' },
  { id: 'c15', nombre: 'CP Pro',                        ciudad: 'Lima',      direccion: 'C.C. Pro, Los Olivos',                         formatos: ['2D', '3D', 'REGULAR'],         color: '#1F3359' },
];

const TODAS_CIUDADES = ['Todas las ciudades', ...Array.from(new Set(CINES_DATA.map((c) => c.ciudad))).sort()];
const TODOS_FORMATOS = ['Todos los formatos', '2D', '3D', 'IMAX', '4DX', 'REGULAR'];

// ── Selector con chevron ──────────────────────────────────────
function Selector({ valor, opciones, onChange }: {
  valor: string; opciones: string[]; onChange: (v: string) => void;
}) {
  return (
    <div className="relative min-w-[180px]">
      <select
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none pl-3 pr-8 py-2.5 rounded-lg border-2 border-app-border
          bg-white text-sm font-semibold text-app-text focus:outline-none focus:border-primary
          focus:ring-2 focus:ring-primary/20 transition-colors cursor-pointer"
      >
        {opciones.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-app-muted pointer-events-none" />
    </div>
  );
}

// ── Tarjeta de cine ───────────────────────────────────────────
function TarjetaCine({ cine }: { cine: Cine }) {
  return (
    <div className="group border border-app-border rounded-2xl overflow-hidden
      hover:shadow-md transition-shadow cursor-pointer bg-white">
      {/* Imagen simulada (placeholder con color) */}
      <div
        className="w-full h-40 relative overflow-hidden"
        style={{ backgroundColor: cine.color }}
      >
        <div className="absolute inset-0"
          style={{ background: `linear-gradient(160deg, ${cine.color}99 0%, ${cine.color} 100%)` }} />
        {/* Icono cineplanet */}
        <div className="absolute inset-0 flex items-center justify-center">
          <MapPin size={40} color="white" className="opacity-20" />
        </div>
        {/* Logo texto sobre la imagen */}
        <div className="absolute bottom-2 right-3">
          <span className="text-white/60 text-xs font-bold tracking-widest uppercase">cineplanet</span>
        </div>
      </div>
      {/* Info */}
      <div className="p-4">
        <p className="font-bold text-app-text text-sm group-hover:text-primary transition-colors">
          {cine.nombre}
        </p>
        <p className="text-xs text-app-muted mt-1 flex items-start gap-1">
          <MapPin size={11} className="mt-0.5 flex-shrink-0" />
          {cine.direccion}
        </p>
        <p className="text-xs text-app-muted mt-1.5">
          {cine.formatos.join(', ')}
        </p>
      </div>
    </div>
  );
}

// ── Componente principal ──────────────────────────────────────
export default function CinesPage() {
  const [ciudad,  setCiudad]  = useState('Todas las ciudades');
  const [formato, setFormato] = useState('Todos los formatos');
  const [vista,   setVista]   = useState<'lista' | 'mapa'>('lista');

  const cinesFiltrados = CINES_DATA.filter((c) => {
    if (ciudad  !== 'Todas las ciudades' && c.ciudad !== ciudad)         return false;
    if (formato !== 'Todos los formatos' && !c.formatos.includes(formato)) return false;
    return true;
  });

  return (
    <div className="bg-white">
      {/* ── Encabezado ── */}
      <div className="border-b border-app-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-primary-dark mb-6">Cines</h1>

          {/* Barra de filtros */}
          <div className="flex flex-wrap items-center gap-3">
            <Selector valor={ciudad}  opciones={TODAS_CIUDADES} onChange={setCiudad} />
            <Selector valor={formato} opciones={TODOS_FORMATOS} onChange={setFormato} />

            {/* Separador */}
            <div className="flex-1" />

            {/* Toggle lista / mapa */}
            <div className="flex items-center gap-1 border border-app-border rounded-lg p-1">
              <button
                onClick={() => setVista('lista')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors
                  ${vista === 'lista' ? 'bg-primary text-white' : 'text-app-muted hover:text-app-text'}`}
              >
                <Grid3X3 size={13} />
                Lista
              </button>
              <button
                onClick={() => setVista('mapa')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors
                  ${vista === 'mapa' ? 'bg-primary text-white' : 'text-app-muted hover:text-app-text'}`}
              >
                <Map size={13} />
                Mapa
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Contenido ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {vista === 'lista' ? (
          cinesFiltrados.length === 0 ? (
            <div className="text-center py-16 text-app-muted">
              <MapPin size={40} className="mx-auto mb-3 opacity-30" />
              <p className="font-semibold">No hay cines para los filtros seleccionados.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {cinesFiltrados.map((c) => <TarjetaCine key={c.id} cine={c} />)}
            </div>
          )
        ) : (
          /* Vista mapa — placeholder */
          <div className="rounded-2xl border border-app-border bg-app-bg flex items-center
            justify-center h-96 text-app-muted gap-3">
            <Map size={28} className="opacity-40" />
            <p className="font-semibold text-sm">Vista de mapa próximamente disponible.</p>
          </div>
        )}
      </div>
    </div>
  );
}
