// ============================================================
// FuncionesPage — Ruta: /peliculas/:id/funciones
// Muestra portada + título de la película a la izquierda,
// y a la derecha filtros por sede + tarjetas de funciones.
// ============================================================
import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Film, MapPin, Calendar, Clock,
  Monitor, Tag, ChevronDown, ChevronUp, Ticket,
} from 'lucide-react';

// ── Tipos ─────────────────────────────────────────────────────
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
  sinopsis?: string;
  director?: string;
  anio?: number;
}

interface Funcion {
  id: string;
  peliculaId: string;
  sede: string;
  ciudad: string;
  sala: string;
  fecha: string;        // 'YYYY-MM-DD'
  hora: string;         // 'HH:mm'
  formato: string;
  idioma: string;
  precio: number;
  asientosDisponibles: number;
  asientosTotales: number;
}

// ── Datos de películas (mismos que PeliculasPage) ─────────────
const PELICULAS: Pelicula[] = [
  { id: '1',  titulo: 'Forrest Gump [1994]',                 categoria: 'Re-Estrenos',    duracion: '2h 22min', censura: '+14', genero: 'Drama',          idioma: 'Español', formato: 'REGULAR', estreno: true,  tab: ['En cartelera'],                    color: '#D1592B', director: 'Robert Zemeckis', anio: 1994, sinopsis: 'La historia épica de un hombre de Alabama cuya vida toca varios momentos históricos clave del siglo XX.' },
  { id: '2',  titulo: 'La Caja del Demonio',                 categoria: 'Terror',         duracion: '1h 45min', censura: '+18', genero: 'Terror',         idioma: 'Español', formato: 'REGULAR', estreno: false, tab: ['En cartelera'],                    color: '#1F3359', director: 'James Wan', anio: 2025, sinopsis: 'Un objeto misterioso desata el terror en una familia cuando descubren su oscuro poder.' },
  { id: '3',  titulo: 'Noche Sin Paz 2',                     categoria: 'Acción',         duracion: '1h 51min', censura: '+14', genero: 'Acción',         idioma: 'Español', formato: '3D',      estreno: true,  tab: ['En cartelera'],                    color: '#CB2054', director: 'Tommy Wirkola', anio: 2025, sinopsis: 'Santa Claus regresa para enfrentarse a una amenaza aún mayor que la vez anterior.' },
  { id: '4',  titulo: 'ONE PIECE: Doble Aventura',           categoria: 'Animación',      duracion: '2h 05min', censura: '+7',  genero: 'Animación',      idioma: 'Japonés', formato: 'IMAX',    estreno: true,  tab: ['En cartelera', 'Preventa'],        color: '#15A9B8', director: 'Gorô Taniguchi', anio: 2025, sinopsis: 'Luffy y su tripulación se aventuran en dos historias épicas que pondrán a prueba sus lazos.' },
  { id: '5',  titulo: 'Spider-Man: Un Nuevo Día',            categoria: 'Acción / Marvel',duracion: '2h 15min', censura: '+7',  genero: 'Acción',         idioma: 'Español', formato: 'IMAX',    estreno: true,  tab: ['En cartelera', 'Preventa'],        color: '#204D8A', director: 'Destin Daniel Cretton', anio: 2025, sinopsis: 'Peter Parker enfrenta una nueva amenaza que pondrá en riesgo todo lo que conoce en el multiverso.' },
  { id: '6',  titulo: 'Clayface',                            categoria: 'Acción / DC',    duracion: '2h 00min', censura: '+14', genero: 'Acción',         idioma: 'Español', formato: '3D',      estreno: true,  tab: ['En cartelera'],                    color: '#CB2054', director: 'James Mangold', anio: 2025, sinopsis: 'El famoso villano de DC llega a la pantalla grande con efectos visuales que desafían la realidad.' },
  { id: '7',  titulo: 'Godzilla Minus Zero',                 categoria: 'Ciencia ficción',duracion: '2h 05min', censura: '+12', genero: 'Ciencia ficción',idioma: 'Japonés', formato: 'REGULAR', estreno: false, tab: ['En cartelera'],                    color: '#30A67D', director: 'Takashi Yamazaki', anio: 2025, sinopsis: 'Godzilla regresa más devastador que nunca en esta nueva entrega que redefine el género.' },
  { id: '8',  titulo: 'La Nueva Focker',                     categoria: 'Comedia',        duracion: '1h 55min', censura: '+14', genero: 'Comedia',        idioma: 'Español', formato: 'REGULAR', estreno: true,  tab: ['En cartelera'],                    color: '#DE9430', director: 'Jay Roach', anio: 2025, sinopsis: 'Los Focker están de vuelta con más caos familiar y situaciones hilarantes que nunca.' },
  { id: '9',  titulo: 'Ramayana: El nacimiento de Rama',     categoria: 'Animación',      duracion: '2h 10min', censura: '+7',  genero: 'Animación',      idioma: 'Hindi',   formato: 'REGULAR', estreno: false, tab: ['En cartelera', 'Preventa'],        color: '#B5127F', director: 'Nitesh Tiwari', anio: 2025, sinopsis: 'La epopeya más grande de la India llega en forma animada con una producción sin precedentes.' },
  { id: '10', titulo: 'Los Juegos del Hambre: Amanecer',     categoria: 'Acción',         duracion: '2h 25min', censura: '+14', genero: 'Acción',         idioma: 'Español', formato: 'IMAX',    estreno: true,  tab: ['Preventa', 'Próximos estrenos'],   color: '#7E2582', director: 'Francis Lawrence', anio: 2025, sinopsis: 'El capítulo final de la saga que definió una generación llega cargado de acción y emoción.' },
  { id: '11', titulo: 'Avatar: El Último Horizonte',         categoria: 'Ciencia ficción',duracion: '2h 40min', censura: '+7',  genero: 'Ciencia ficción',idioma: 'Español', formato: 'IMAX',    estreno: true,  tab: ['Próximos estrenos'],               color: '#1F7A8C', director: 'James Cameron', anio: 2025, sinopsis: 'Jake y Neytiri enfrentan su mayor desafío en las profundidades inexploradas de Pandora.' },
  { id: '12', titulo: 'El Señor de los Anillos: La Guerra',  categoria: 'Fantasía',       duracion: '3h 05min', censura: '+14', genero: 'Fantasía',       idioma: 'Español', formato: '4DX',     estreno: false, tab: ['Próximos estrenos'],               color: '#6B4226', director: 'Peter Jackson', anio: 2025, sinopsis: 'La Tierra Media se prepara para la guerra definitiva en esta épica conclusión de la saga.' },
];

// ── Funciones mock (3-6 por cine, varios días) ───────────────
const SEDES_LIMA = [
  { sede: 'Cineplanet San Miguel',   ciudad: 'Lima' },
  { sede: 'Cineplanet La Molina',    ciudad: 'Lima' },
  { sede: 'Cineplanet Norte',        ciudad: 'Lima' },
  { sede: 'Cineplanet Primavera',    ciudad: 'Lima' },
  { sede: 'Cineplanet San Borja',    ciudad: 'Lima' },
  { sede: 'Cineplanet Miraflores',   ciudad: 'Lima' },
  { sede: 'Cineplanet Surco',        ciudad: 'Lima' },
  { sede: 'Cineplanet El Polo',      ciudad: 'Lima' },
  { sede: 'Cineplanet Chiclayo',     ciudad: 'Chiclayo' },
  { sede: 'Cineplanet Trujillo',     ciudad: 'Trujillo' },
  { sede: 'Cineplanet Arequipa',     ciudad: 'Arequipa' },
  { sede: 'Cineplanet Cusco',        ciudad: 'Cusco' },
];

const FECHAS_MOCK = ['2025-07-06', '2025-07-07', '2025-07-08', '2025-07-09', '2025-07-10'];
const HORAS_MOCK  = ['11:30', '14:00', '16:30', '19:00', '21:30', '23:50'];

function generarFunciones(peliculaId: string, formato: string, idioma: string): Funcion[] {
  const funciones: Funcion[] = [];
  let n = 1;

  // Seleccionar aleatoriamente 6-9 sedes (seed determinista por peliculaId)
  const seed = parseInt(peliculaId, 10) * 7;
  const sedesSeleccionadas = SEDES_LIMA.filter((_, i) => ((seed + i * 3) % 10) < 7);

  for (const { sede, ciudad } of sedesSeleccionadas) {
    // 2-3 fechas por sede
    const nFechas = 2 + (n % 2);
    for (let f = 0; f < nFechas; f++) {
      const fecha = FECHAS_MOCK[f % FECHAS_MOCK.length];
      // 2-4 horarios por fecha
      const nHoras = 2 + ((n + f) % 3);
      const horasDisp = HORAS_MOCK.filter((_, i) => ((n + f + i) % 3) !== 0);

      for (let h = 0; h < nHoras && h < horasDisp.length; h++) {
        const asientosTotales = 120 + (n * 7 % 80);
        const asientosDisponibles = Math.max(2, asientosTotales - (n * 13 % asientosTotales));
        const formatos = ['REGULAR', '3D', 'IMAX', '4DX'];
        const funcFormato = n % 4 === 0 && formatos.includes('IMAX') ? 'IMAX'
          : n % 3 === 0 ? '3D'
          : formato;
        const precioBase = funcFormato === 'IMAX' ? 28
          : funcFormato === '4DX' ? 32
          : funcFormato === '3D' ? 22
          : 18;

        funciones.push({
          id: `func-${peliculaId}-${n}`,
          peliculaId,
          sede,
          ciudad,
          sala: `Sala ${(n % 8) + 1}`,
          fecha,
          hora: horasDisp[h],
          formato: funcFormato,
          idioma,
          precio: precioBase,
          asientosDisponibles,
          asientosTotales,
        });
        n++;
      }
    }
  }
  return funciones;
}

// ── Helpers ───────────────────────────────────────────────────
const DIAS_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MESES_ES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function formatearFecha(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const fecha = new Date(y, m - 1, d);
  return `${DIAS_ES[fecha.getDay()]} ${d} ${MESES_ES[m - 1]}`;
}

const FORMAT_COLORS: Record<string, string> = {
  REGULAR: 'bg-slate-100 text-slate-700',
  '3D':    'bg-blue-100  text-blue-700',
  IMAX:    'bg-purple-100 text-purple-700',
  '4DX':   'bg-orange-100 text-orange-700',
};

const OCUPACION_COLOR = (pct: number) =>
  pct < 30 ? 'text-green-600' : pct < 70 ? 'text-yellow-600' : 'text-red-600';

// ── Subcomponente: tarjeta de función ─────────────────────────
function TarjetaFuncion({ funcion, peliculaId }: { funcion: Funcion; peliculaId: string }) {
  const navigate = useNavigate();
  const pctOcupado = Math.round(
    ((funcion.asientosTotales - funcion.asientosDisponibles) / funcion.asientosTotales) * 100
  );
  const hayLugar = funcion.asientosDisponibles > 0;

  return (
    <article
      className="bg-white border border-app-border rounded-2xl p-4 shadow-sm
        hover:shadow-md hover:border-primary/30 transition-all duration-200 flex flex-col gap-3"
      aria-label={`Función a las ${funcion.hora} en ${funcion.sala}`}
    >
      {/* Cabecera: hora + formato */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock size={16} className="text-primary flex-shrink-0" />
          <span className="text-xl font-extrabold text-primary-dark">{funcion.hora}</span>
        </div>
        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${FORMAT_COLORS[funcion.formato] ?? 'bg-gray-100 text-gray-700'}`}>
          {funcion.formato}
        </span>
      </div>

      {/* Detalles */}
      <ul className="flex flex-col gap-1.5 text-sm">
        <li className="flex items-center gap-2 text-app-text">
          <Monitor size={14} className="text-app-muted flex-shrink-0" />
          <span>{funcion.sala}</span>
        </li>
        <li className="flex items-center gap-2 text-app-text">
          <MapPin size={14} className="text-app-muted flex-shrink-0" />
          <span className="line-clamp-1">{funcion.sede}</span>
        </li>
        <li className="flex items-center gap-2 text-app-text">
          <Calendar size={14} className="text-app-muted flex-shrink-0" />
          <span>{formatearFecha(funcion.fecha)}</span>
        </li>
        <li className="flex items-center gap-2 text-app-text">
          <Tag size={14} className="text-app-muted flex-shrink-0" />
          <span>{funcion.idioma}</span>
        </li>
      </ul>

      {/* Ocupación */}
      <div className="space-y-1">
        <div className="flex justify-between text-xs text-app-muted">
          <span>Disponibles</span>
          <span className={`font-bold ${OCUPACION_COLOR(pctOcupado)}`}>
            {funcion.asientosDisponibles} / {funcion.asientosTotales}
          </span>
        </div>
        <div className="w-full h-1.5 bg-app-bg rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              pctOcupado < 30 ? 'bg-green-500' : pctOcupado < 70 ? 'bg-yellow-400' : 'bg-red-500'
            }`}
            style={{ width: `${pctOcupado}%` }}
          />
        </div>
      </div>

      {/* Precio + CTA */}
      <div className="flex items-center justify-between pt-1 border-t border-app-border/60">
        <span className="text-lg font-extrabold text-primary-dark">
          S/ {funcion.precio.toFixed(2)}
        </span>
        <button
          disabled={!hayLugar}
          onClick={() => hayLugar && navigate(`/peliculas/${peliculaId}/funciones/${funcion.id}/butacas`)}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold
            transition-all shadow-sm ${
              hayLugar
                ? 'bg-accent-crimson hover:bg-red-700 text-white'
                : 'bg-app-border text-app-muted cursor-not-allowed'
            }`}
          aria-label={hayLugar ? 'Seleccionar butacas' : 'Sin disponibilidad'}
        >
          <Ticket size={13} />
          {hayLugar ? 'Seleccionar' : 'Agotado'}
        </button>
      </div>
    </article>
  );
}

// ── Subcomponente: sección de sede colapsable ─────────────────
function SeccionSede({ sede, funciones, peliculaId }: { sede: string; funciones: Funcion[]; peliculaId: string }) {
  const [abierto, setAbierto] = useState(true);
  const ciudad = funciones[0]?.ciudad ?? '';

  return (
    <section className="mb-6">
      <button
        onClick={() => setAbierto((p) => !p)}
        className="w-full flex items-center justify-between bg-app-bg px-4 py-3
          rounded-xl border border-app-border hover:border-primary/30 transition-colors mb-3"
        aria-expanded={abierto}
      >
        <div className="flex items-center gap-2">
          <MapPin size={16} className="text-primary" />
          <span className="font-bold text-app-text">{sede}</span>
          <span className="text-xs text-app-muted bg-white border border-app-border
            px-2 py-0.5 rounded-full">{ciudad}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-app-muted">{funciones.length} función{funciones.length !== 1 && 'es'}</span>
          {abierto ? <ChevronUp size={16} className="text-app-muted" /> : <ChevronDown size={16} className="text-app-muted" />}
        </div>
      </button>
      {abierto && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {funciones.map((f) => (
            <TarjetaFuncion key={f.id} funcion={f} peliculaId={peliculaId} />
          ))}
        </div>
      )}
    </section>
  );
}

// ── Componente principal ──────────────────────────────────────
export default function FuncionesPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const pelicula = PELICULAS.find((p) => p.id === id);

  // Si no existe la película, volver
  if (!pelicula) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-app-muted">
        <Film size={48} className="opacity-30" />
        <p className="font-semibold">Película no encontrada.</p>
        <button
          onClick={() => navigate('/peliculas')}
          className="text-primary font-bold text-sm hover:underline flex items-center gap-1.5"
        >
          <ArrowLeft size={15} /> Volver a Películas
        </button>
      </div>
    );
  }

  const todasLasFunciones = useMemo(
    () => generarFunciones(pelicula.id, pelicula.formato, pelicula.idioma),
    [pelicula.id, pelicula.formato, pelicula.idioma]
  );

  // ── Estado de filtros ──────────────────────────────────────
  const ciudadesDisp  = useMemo(() => [...new Set(todasLasFunciones.map((f) => f.ciudad))].sort(), [todasLasFunciones]);
  const sedesDisp     = useMemo(() => [...new Set(todasLasFunciones.map((f) => f.sede))].sort(),   [todasLasFunciones]);
  const fechasDisp    = useMemo(() => [...new Set(todasLasFunciones.map((f) => f.fecha))].sort(),  [todasLasFunciones]);
  const formatosDisp  = useMemo(() => [...new Set(todasLasFunciones.map((f) => f.formato))].sort(),[todasLasFunciones]);

  const [ciudadSel,  setCiudadSel]  = useState<string>('');
  const [sedeSel,    setSedeSel]    = useState<string>('');
  const [fechaSel,   setFechaSel]   = useState<string>('');
  const [formatoSel, setFormatoSel] = useState<string>('');

  const funcionesFiltradas = useMemo(() => {
    return todasLasFunciones.filter((f) => {
      if (ciudadSel  && f.ciudad  !== ciudadSel)  return false;
      if (sedeSel    && f.sede    !== sedeSel)    return false;
      if (fechaSel   && f.fecha   !== fechaSel)   return false;
      if (formatoSel && f.formato !== formatoSel) return false;
      return true;
    });
  }, [todasLasFunciones, ciudadSel, sedeSel, fechaSel, formatoSel]);

  // Agrupar por sede
  const porSede = useMemo(() => {
    const mapa: Record<string, Funcion[]> = {};
    for (const f of funcionesFiltradas) {
      if (!mapa[f.sede]) mapa[f.sede] = [];
      mapa[f.sede].push(f);
    }
    return mapa;
  }, [funcionesFiltradas]);

  const hayFiltros = ciudadSel || sedeSel || fechaSel || formatoSel;

  function limpiar() {
    setCiudadSel(''); setSedeSel(''); setFechaSel(''); setFormatoSel('');
  }

  // Sedes filtradas por ciudad seleccionada
  const sedesParaFiltro = ciudadSel
    ? sedesDisp.filter((s) => todasLasFunciones.some((f) => f.sede === s && f.ciudad === ciudadSel))
    : sedesDisp;

  return (
    <div className="bg-white min-h-screen">

      {/* ── Encabezado con color de la película ── */}
      <div
        className="relative overflow-hidden"
        style={{ background: `linear-gradient(135deg, ${pelicula.color}22 0%, ${pelicula.color}08 100%)` }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Botón volver */}
          <button
            onClick={() => navigate('/peliculas')}
            className="inline-flex items-center gap-1.5 text-primary font-bold text-sm
              hover:text-primary-dark transition-colors mb-6"
          >
            <ArrowLeft size={16} />
            Volver a Películas
          </button>

          {/* Layout: portada izquierda + info derecha */}
          <div className="flex flex-col sm:flex-row gap-6 sm:gap-8 items-start">

            {/* ── Portada ── */}
            <div className="flex-shrink-0 w-40 sm:w-48">
              {/* Título sobre la portada (mobile) */}
              <h1 className="sm:hidden text-2xl font-extrabold text-primary-dark mb-3 leading-tight">
                {pelicula.titulo}
              </h1>

              <div
                className="w-full aspect-[2/3] rounded-2xl overflow-hidden relative shadow-xl"
                style={{ backgroundColor: pelicula.color }}
              >
                <div className="absolute inset-0"
                  style={{ background: `linear-gradient(160deg, ${pelicula.color}99 0%, ${pelicula.color} 100%)` }} />
                <div className="absolute inset-0 flex items-center justify-center opacity-20">
                  <Film size={48} color="white" />
                </div>
                {pelicula.estreno && (
                  <div className="absolute top-0 left-0 overflow-hidden w-24 h-24">
                    <div
                      className="absolute bg-accent-crimson text-white text-[9px] font-extrabold
                        tracking-wide uppercase text-center"
                      style={{ width: '120px', top: '18px', left: '-22px', transform: 'rotate(-45deg)', padding: '2px 0' }}
                    >
                      Estreno
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ── Información de la película ── */}
            <div className="flex-1 min-w-0">
              {/* Título (desktop) */}
              <h1 className="hidden sm:block text-3xl lg:text-4xl font-extrabold text-primary-dark mb-2 leading-tight">
                {pelicula.titulo}
              </h1>

              {/* Metadatos en chips */}
              <div className="flex flex-wrap gap-2 mb-3">
                <span className="text-xs font-semibold bg-app-bg border border-app-border
                  text-app-text px-2.5 py-1 rounded-full">
                  {pelicula.categoria}
                </span>
                <span className="text-xs font-semibold bg-app-bg border border-app-border
                  text-app-text px-2.5 py-1 rounded-full flex items-center gap-1">
                  <Clock size={11} />
                  {pelicula.duracion}
                </span>
                <span className="text-xs font-bold bg-primary-dark text-white px-2.5 py-1 rounded-full">
                  {pelicula.censura}
                </span>
                <span className="text-xs font-semibold bg-app-bg border border-app-border
                  text-app-text px-2.5 py-1 rounded-full">
                  {pelicula.genero}
                </span>
                {pelicula.director && (
                  <span className="text-xs text-app-muted px-2.5 py-1">
                    Dir. {pelicula.director}
                  </span>
                )}
              </div>

              {pelicula.sinopsis && (
                <p className="text-sm text-app-muted leading-relaxed max-w-2xl">
                  {pelicula.sinopsis}
                </p>
              )}

              {/* Contador de funciones */}
              <p className="mt-3 text-sm font-bold text-primary">
                {funcionesFiltradas.length} función{funcionesFiltradas.length !== 1 && 'es'} disponibles
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Separador de colores ── */}
      <div className="h-1 flex">
        {['#B5127F','#CB2054','#D1592B','#DE9430','#FAE93F','#9CC450','#30A67D','#15A9B8'].map((c) => (
          <div key={c} className="flex-1" style={{ backgroundColor: c }} />
        ))}
      </div>

      {/* ── Cuerpo: filtros + funciones ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* ── Barra de filtros ── */}
        <div className="mb-6 p-4 bg-app-bg rounded-2xl border border-app-border">
          <div className="flex flex-wrap items-end gap-3">
            <p className="text-sm font-bold text-app-text w-full sm:w-auto sm:mr-2">Filtrar funciones:</p>

            {/* Ciudad */}
            <div className="flex flex-col gap-1 min-w-[140px]">
              <label htmlFor="fil-ciudad" className="text-xs font-semibold text-app-muted">Ciudad</label>
              <select
                id="fil-ciudad"
                value={ciudadSel}
                onChange={(e) => { setCiudadSel(e.target.value); setSedeSel(''); }}
                className="text-sm border border-app-border rounded-lg px-3 py-2 bg-white
                  text-app-text focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="">Todas</option>
                {ciudadesDisp.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            {/* Sede */}
            <div className="flex flex-col gap-1 min-w-[220px]">
              <label htmlFor="fil-sede" className="text-xs font-semibold text-app-muted">Sede</label>
              <select
                id="fil-sede"
                value={sedeSel}
                onChange={(e) => setSedeSel(e.target.value)}
                className="text-sm border border-app-border rounded-lg px-3 py-2 bg-white
                  text-app-text focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="">Todas las sedes</option>
                {sedesParaFiltro.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            {/* Fecha */}
            <div className="flex flex-col gap-1 min-w-[150px]">
              <label htmlFor="fil-fecha" className="text-xs font-semibold text-app-muted">Fecha</label>
              <select
                id="fil-fecha"
                value={fechaSel}
                onChange={(e) => setFechaSel(e.target.value)}
                className="text-sm border border-app-border rounded-lg px-3 py-2 bg-white
                  text-app-text focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="">Todos los días</option>
                {fechasDisp.map((f) => (
                  <option key={f} value={f}>{formatearFecha(f)}</option>
                ))}
              </select>
            </div>

            {/* Formato */}
            <div className="flex flex-col gap-1 min-w-[120px]">
              <label htmlFor="fil-formato" className="text-xs font-semibold text-app-muted">Formato</label>
              <select
                id="fil-formato"
                value={formatoSel}
                onChange={(e) => setFormatoSel(e.target.value)}
                className="text-sm border border-app-border rounded-lg px-3 py-2 bg-white
                  text-app-text focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="">Todos</option>
                {formatosDisp.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>

            {/* Limpiar */}
            {hayFiltros && (
              <button
                onClick={limpiar}
                className="text-sm font-bold text-primary hover:text-primary-dark
                  hover:underline transition-colors self-end pb-2"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        </div>

        {/* ── Lista de funciones agrupadas por sede ── */}
        {Object.keys(porSede).length === 0 ? (
          <div className="text-center py-16 text-app-muted">
            <Film size={40} className="mx-auto mb-3 opacity-30" />
            <p className="font-semibold">No hay funciones para los filtros seleccionados.</p>
            <button
              onClick={limpiar}
              className="mt-3 text-primary font-bold text-sm hover:underline"
            >
              Limpiar filtros
            </button>
          </div>
        ) : (
          Object.entries(porSede)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([sede, funciones]) => (
              <SeccionSede key={sede} sede={sede} funciones={funciones} peliculaId={pelicula.id} />
            ))
        )}
      </div>
    </div>
  );
}
