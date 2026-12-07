// ============================================================
// PeliculasPage — Ruta: /peliculas
// Cartelera con panel de filtros lateral + grilla de pósters
// ============================================================
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Film, SlidersHorizontal, Plus, Minus } from 'lucide-react';

// ── Datos mock ────────────────────────────────────────────────
type TabCartelera = 'En cartelera' | 'Preventa' | 'Próximos estrenos';

interface Pelicula {
  id: string;
  titulo: string;
  categoria: string;
  duracion: string;
  censura: string;
  genero: string;
  idioma: string;
  formato: string;
  estreno: boolean;
  tab: TabCartelera[];
  color: string;
}

const PELICULAS: Pelicula[] = [
  { id: '1',  titulo: 'Forrest Gump [1994]',                 categoria: 'Re-Estrenos',    duracion: '2h 22min', censura: '+14', genero: 'Drama',          idioma: 'Español', formato: 'REGULAR', estreno: true,  tab: ['En cartelera'],                    color: '#D1592B' },
  { id: '2',  titulo: 'La Caja del Demonio',                 categoria: 'Terror',         duracion: '1h 45min', censura: '+18', genero: 'Terror',         idioma: 'Español', formato: 'REGULAR', estreno: false, tab: ['En cartelera'],                    color: '#1F3359' },
  { id: '3',  titulo: 'Noche Sin Paz 2',                     categoria: 'Acción',         duracion: '1h 51min', censura: '+14', genero: 'Acción',         idioma: 'Español', formato: '3D',      estreno: true,  tab: ['En cartelera'],                    color: '#CB2054' },
  { id: '4',  titulo: 'ONE PIECE: Doble Aventura',           categoria: 'Animación',      duracion: '2h 05min', censura: '+7',  genero: 'Animación',      idioma: 'Japonés', formato: 'IMAX',    estreno: true,  tab: ['En cartelera', 'Preventa'],        color: '#15A9B8' },
  { id: '5',  titulo: 'Spider-Man: Un Nuevo Día',            categoria: 'Acción / Marvel',duracion: '2h 15min', censura: '+7',  genero: 'Acción',         idioma: 'Español', formato: 'IMAX',    estreno: true,  tab: ['En cartelera', 'Preventa'],        color: '#204D8A' },
  { id: '6',  titulo: 'Clayface',                            categoria: 'Acción / DC',    duracion: '2h 00min', censura: '+14', genero: 'Acción',         idioma: 'Español', formato: '3D',      estreno: true,  tab: ['En cartelera'],                    color: '#CB2054' },
  { id: '7',  titulo: 'Godzilla Minus Zero',                 categoria: 'Ciencia ficción',duracion: '2h 05min', censura: '+12', genero: 'Ciencia ficción',idioma: 'Japonés', formato: 'REGULAR', estreno: false, tab: ['En cartelera'],                    color: '#30A67D' },
  { id: '8',  titulo: 'La Nueva Focker',                     categoria: 'Comedia',        duracion: '1h 55min', censura: '+14', genero: 'Comedia',        idioma: 'Español', formato: 'REGULAR', estreno: true,  tab: ['En cartelera'],                    color: '#DE9430' },
  { id: '9',  titulo: 'Ramayana: El nacimiento de Rama',     categoria: 'Animación',      duracion: '2h 10min', censura: '+7',  genero: 'Animación',      idioma: 'Hindi',   formato: 'REGULAR', estreno: false, tab: ['En cartelera', 'Preventa'],        color: '#B5127F' },
  { id: '10', titulo: 'Los Juegos del Hambre: Amanecer',     categoria: 'Acción',         duracion: '2h 25min', censura: '+14', genero: 'Acción',         idioma: 'Español', formato: 'IMAX',    estreno: true,  tab: ['Preventa', 'Próximos estrenos'],   color: '#7E2582' },
  { id: '11', titulo: 'Avatar: El Último Horizonte',         categoria: 'Ciencia ficción',duracion: '2h 40min', censura: '+7',  genero: 'Ciencia ficción',idioma: 'Español', formato: 'IMAX',    estreno: true,  tab: ['Próximos estrenos'],               color: '#1F7A8C' },
  { id: '12', titulo: 'El Señor de los Anillos: La Guerra',  categoria: 'Fantasía',       duracion: '3h 05min', censura: '+14', genero: 'Fantasía',       idioma: 'Español', formato: '4DX',     estreno: false, tab: ['Próximos estrenos'],               color: '#6B4226' },
];

const CIUDADES  = ['Lima', 'Arequipa', 'Trujillo', 'Chiclayo', 'Cusco', 'Piura'];
const CINES     = ['CP San Miguel', 'CP La Molina', 'CP Norte', 'CP Primavera', 'CP San Borja', 'CP El Polo'];
const FECHAS    = ['Hoy Dom 6', 'Mañana Lun 7', 'Martes 8', 'Miércoles 9'];
const GENEROS   = ['Acción', 'Terror', 'Comedia', 'Drama', 'Animación', 'Ciencia ficción', 'Fantasía'];
const IDIOMAS   = ['Español', 'Japonés', 'Hindi'];
const FORMATOS  = ['REGULAR', '3D', 'IMAX', '4DX'];
const CENSURAS  = ['+7', '+12', '+14', '+18'];

const ACCENT_COLORS = ['#B5127F','#CB2054','#D1592B','#DE9430','#FAE93F','#9CC450','#30A67D','#15A9B8'];

// ── Subcomponente: sección de filtro colapsable ───────────────
function FiltroSeccion({ titulo, opciones, seleccionadas, onToggle }: {
  titulo: string;
  opciones: string[];
  seleccionadas: string[];
  onToggle: (v: string) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  return (
    <div className="border-b border-app-border">
      <button
        onClick={() => setAbierto((p) => !p)}
        className="w-full flex items-center justify-between py-3 text-sm font-semibold
          text-app-text hover:text-primary transition-colors"
      >
        <span>{titulo}</span>
        {abierto ? <Minus size={14} className="text-app-muted" /> : <Plus size={14} className="text-app-muted" />}
      </button>
      {abierto && (
        <div className="pb-3 flex flex-col gap-1.5">
          {opciones.map((op) => (
            <label key={op} className="flex items-center gap-2 text-sm text-app-text cursor-pointer
              hover:text-primary transition-colors">
              <input
                type="checkbox"
                checked={seleccionadas.includes(op)}
                onChange={() => onToggle(op)}
                className="rounded accent-primary"
              />
              {op}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Subcomponente: tarjeta de película ────────────────────────
function TarjetaPelicula({ pelicula }: { pelicula: Pelicula }) {
  const navigate = useNavigate();

  return (
    <div className="group cursor-pointer" onClick={() => navigate(`/peliculas/${pelicula.id}/funciones`)}>
      {/* Póster */}
      <div
        className="w-full aspect-[2/3] rounded-xl overflow-hidden relative shadow-md
          group-hover:shadow-xl transition-shadow duration-300"
        style={{ backgroundColor: pelicula.color }}
      >
        {/* Degradé interno */}
        <div className="absolute inset-0"
          style={{ background: `linear-gradient(160deg, ${pelicula.color}99 0%, ${pelicula.color} 100%)` }} />
        {/* Icono */}
        <div className="absolute inset-0 flex items-center justify-center opacity-20">
          <Film size={56} color="white" />
        </div>
        {/* Badge estreno — cinta diagonal */}
        {pelicula.estreno && (
          <div className="absolute top-0 left-0 overflow-hidden w-24 h-24">
            <div
              className="absolute bg-accent-crimson text-white text-[9px] font-extrabold
                tracking-wide uppercase text-center"
              style={{
                width: '120px',
                top: '18px',
                left: '-22px',
                transform: 'rotate(-45deg)',
                padding: '2px 0',
              }}
            >
              Estreno
            </div>
          </div>
        )}
        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors duration-300
          flex items-end justify-center pb-4 opacity-0 group-hover:opacity-100">
          <span className="bg-white text-primary text-xs font-bold px-3 py-1.5 rounded-full shadow">
            Ver funciones
          </span>
        </div>
      </div>
      {/* Info */}
      <div className="mt-2.5 px-0.5">
        <p className="text-sm font-bold text-app-text leading-tight line-clamp-2
          group-hover:text-primary transition-colors">
          {pelicula.titulo}
        </p>
        <p className="text-xs text-app-muted mt-0.5">
          {pelicula.categoria}, {pelicula.duracion}, {pelicula.censura}
        </p>
      </div>
    </div>
  );
}

// ── Componente principal ──────────────────────────────────────
export default function PeliculasPage() {
  const [tabActiva, setTabActiva] = useState<TabCartelera>('En cartelera');
  const [ciudades,  setCiudades]  = useState<string[]>([]);
  const [cines,     setCines]     = useState<string[]>([]);
  const [fechas,    setFechas]    = useState<string[]>([]);
  const [generos,   setGeneros]   = useState<string[]>([]);
  const [idiomas,   setIdiomas]   = useState<string[]>([]);
  const [formatos,  setFormatos]  = useState<string[]>([]);
  const [censuras,  setCensuras]  = useState<string[]>([]);

  function toggleFiltro(lista: string[], setter: (v: string[]) => void, valor: string) {
    setter(lista.includes(valor) ? lista.filter((x) => x !== valor) : [...lista, valor]);
  }

  const peliculasFiltradas = PELICULAS.filter((p) => {
    if (!p.tab.includes(tabActiva)) return false;
    if (generos.length  && !generos.includes(p.genero))   return false;
    if (idiomas.length  && !idiomas.includes(p.idioma))   return false;
    if (formatos.length && !formatos.includes(p.formato)) return false;
    if (censuras.length && !censuras.includes(p.censura)) return false;
    return true;
  });

  const hayFiltros = ciudades.length || cines.length || fechas.length ||
    generos.length || idiomas.length || formatos.length || censuras.length;

  function limpiarFiltros() {
    setCiudades([]); setCines([]); setFechas([]);
    setGeneros([]); setIdiomas([]); setFormatos([]); setCensuras([]);
  }

  return (
    <div className="bg-white">
      {/* ── Encabezado ── */}
      <div className="border-b border-app-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-primary-dark mb-5">
            Películas
          </h1>
          {/* Tabs + separador de colores */}
          <div className="relative">
            <div className="flex gap-0">
              {(['En cartelera', 'Preventa', 'Próximos estrenos'] as TabCartelera[]).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setTabActiva(tab)}
                  className={`px-4 py-2.5 text-sm font-bold transition-colors relative
                    ${tabActiva === tab
                      ? 'text-primary-dark'
                      : 'text-app-muted hover:text-app-text'
                    }`}
                >
                  {tab}
                  {tabActiva === tab && (
                    <span className="absolute bottom-0 left-0 w-full h-0.5 bg-accent-crimson rounded-full" />
                  )}
                </button>
              ))}
            </div>
            {/* Línea de colores decorativa */}
            <div className="h-0.5 flex gap-0.5 mt-0">
              {ACCENT_COLORS.map((color) => (
                <div key={color} className="flex-1" style={{ backgroundColor: color }} />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Cuerpo: filtros + grilla ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex gap-6 items-start">

        {/* Panel de filtros — sticky lateral */}
        <aside className="hidden md:block w-52 flex-shrink-0 sticky top-20">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-sm font-bold text-app-text">
              <SlidersHorizontal size={15} className="text-primary" />
              Filtrar Por:
            </div>
            {hayFiltros ? (
              <button
                onClick={limpiarFiltros}
                className="text-xs text-primary hover:underline font-semibold"
              >
                Limpiar
              </button>
            ) : null}
          </div>

          <FiltroSeccion titulo="Ciudad"  opciones={CIUDADES} seleccionadas={ciudades} onToggle={(v) => toggleFiltro(ciudades,  setCiudades,  v)} />
          <FiltroSeccion titulo="Cine"    opciones={CINES}    seleccionadas={cines}    onToggle={(v) => toggleFiltro(cines,     setCines,     v)} />
          <FiltroSeccion titulo="Fecha"   opciones={FECHAS}   seleccionadas={fechas}   onToggle={(v) => toggleFiltro(fechas,    setFechas,    v)} />
          <FiltroSeccion titulo="Género"  opciones={GENEROS}  seleccionadas={generos}  onToggle={(v) => toggleFiltro(generos,   setGeneros,   v)} />
          <FiltroSeccion titulo="Idioma"  opciones={IDIOMAS}  seleccionadas={idiomas}  onToggle={(v) => toggleFiltro(idiomas,   setIdiomas,   v)} />
          <FiltroSeccion titulo="Formato" opciones={FORMATOS} seleccionadas={formatos} onToggle={(v) => toggleFiltro(formatos,  setFormatos,  v)} />
          <FiltroSeccion titulo="Censura" opciones={CENSURAS} seleccionadas={censuras} onToggle={(v) => toggleFiltro(censuras,  setCensuras,  v)} />
        </aside>

        {/* Grilla de películas */}
        <div className="flex-1 min-w-0">
          {peliculasFiltradas.length === 0 ? (
            <div className="text-center py-16 text-app-muted">
              <Film size={40} className="mx-auto mb-3 opacity-30" />
              <p className="font-semibold">No hay películas para los filtros seleccionados.</p>
              <button onClick={limpiarFiltros} className="mt-3 text-primary font-bold text-sm hover:underline">
                Limpiar filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
              {peliculasFiltradas.map((p) => (
                <TarjetaPelicula key={p.id} pelicula={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
