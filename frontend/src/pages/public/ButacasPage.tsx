// ============================================================
// ButacasPage — Ruta: /peliculas/:id/funciones/:funcId/butacas
// Matriz de butacas con estados: libre (verde), reservado
// (amarillo = otro usuario procesando pago), ocupado (rojo).
// El cliente selecciona una o más butacas y pasa a Pago.
// ============================================================
import { useState, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, Film, MapPin, Calendar, Clock,
  Monitor, Tag, Armchair, Info,
} from 'lucide-react';

// ── Tipos ─────────────────────────────────────────────────────
type EstadoButaca = 'libre' | 'ocupado' | 'reservado' | 'seleccionado';
type TipoButaca  = 'normal' | 'preferencial' | 'pareja';

interface Butaca {
  id: string;        // e.g. "A-1"
  fila: string;
  numero: number;
  tipo: TipoButaca;
  estado: EstadoButaca;
}

// ── Shared data (también en FuncionesPage) ───────────────────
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
}

interface Funcion {
  id: string;
  peliculaId: string;
  sede: string;
  ciudad: string;
  sala: string;
  fecha: string;
  hora: string;
  formato: string;
  idioma: string;
  precio: number;
  asientosDisponibles: number;
  asientosTotales: number;
}

const PELICULAS: Pelicula[] = [
  { id: '1',  titulo: 'Forrest Gump [1994]',                 categoria: 'Re-Estrenos',    duracion: '2h 22min', censura: '+14', genero: 'Drama',          idioma: 'Español', formato: 'REGULAR', estreno: true,  tab: ['En cartelera'],                    color: '#D1592B', director: 'Robert Zemeckis' },
  { id: '2',  titulo: 'La Caja del Demonio',                 categoria: 'Terror',         duracion: '1h 45min', censura: '+18', genero: 'Terror',         idioma: 'Español', formato: 'REGULAR', estreno: false, tab: ['En cartelera'],                    color: '#1F3359', director: 'James Wan' },
  { id: '3',  titulo: 'Noche Sin Paz 2',                     categoria: 'Acción',         duracion: '1h 51min', censura: '+14', genero: 'Acción',         idioma: 'Español', formato: '3D',      estreno: true,  tab: ['En cartelera'],                    color: '#CB2054', director: 'Tommy Wirkola' },
  { id: '4',  titulo: 'ONE PIECE: Doble Aventura',           categoria: 'Animación',      duracion: '2h 05min', censura: '+7',  genero: 'Animación',      idioma: 'Japonés', formato: 'IMAX',    estreno: true,  tab: ['En cartelera', 'Preventa'],        color: '#15A9B8', director: 'Gorô Taniguchi' },
  { id: '5',  titulo: 'Spider-Man: Un Nuevo Día',            categoria: 'Acción / Marvel',duracion: '2h 15min', censura: '+7',  genero: 'Acción',         idioma: 'Español', formato: 'IMAX',    estreno: true,  tab: ['En cartelera', 'Preventa'],        color: '#204D8A', director: 'Destin Daniel Cretton' },
  { id: '6',  titulo: 'Clayface',                            categoria: 'Acción / DC',    duracion: '2h 00min', censura: '+14', genero: 'Acción',         idioma: 'Español', formato: '3D',      estreno: true,  tab: ['En cartelera'],                    color: '#CB2054', director: 'James Mangold' },
  { id: '7',  titulo: 'Godzilla Minus Zero',                 categoria: 'Ciencia ficción',duracion: '2h 05min', censura: '+12', genero: 'Ciencia ficción',idioma: 'Japonés', formato: 'REGULAR', estreno: false, tab: ['En cartelera'],                    color: '#30A67D', director: 'Takashi Yamazaki' },
  { id: '8',  titulo: 'La Nueva Focker',                     categoria: 'Comedia',        duracion: '1h 55min', censura: '+14', genero: 'Comedia',        idioma: 'Español', formato: 'REGULAR', estreno: true,  tab: ['En cartelera'],                    color: '#DE9430', director: 'Jay Roach' },
  { id: '9',  titulo: 'Ramayana: El nacimiento de Rama',     categoria: 'Animación',      duracion: '2h 10min', censura: '+7',  genero: 'Animación',      idioma: 'Hindi',   formato: 'REGULAR', estreno: false, tab: ['En cartelera', 'Preventa'],        color: '#B5127F', director: 'Nitesh Tiwari' },
  { id: '10', titulo: 'Los Juegos del Hambre: Amanecer',     categoria: 'Acción',         duracion: '2h 25min', censura: '+14', genero: 'Acción',         idioma: 'Español', formato: 'IMAX',    estreno: true,  tab: ['Preventa', 'Próximos estrenos'],   color: '#7E2582', director: 'Francis Lawrence' },
  { id: '11', titulo: 'Avatar: El Último Horizonte',         categoria: 'Ciencia ficción',duracion: '2h 40min', censura: '+7',  genero: 'Ciencia ficción',idioma: 'Español', formato: 'IMAX',    estreno: true,  tab: ['Próximos estrenos'],               color: '#1F7A8C', director: 'James Cameron' },
  { id: '12', titulo: 'El Señor de los Anillos: La Guerra',  categoria: 'Fantasía',       duracion: '3h 05min', censura: '+14', genero: 'Fantasía',       idioma: 'Español', formato: '4DX',     estreno: false, tab: ['Próximos estrenos'],               color: '#6B4226', director: 'Peter Jackson' },
];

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
  const seed = parseInt(peliculaId, 10) * 7;
  const sedesSeleccionadas = SEDES_LIMA.filter((_, i) => ((seed + i * 3) % 10) < 7);

  for (const { sede, ciudad } of sedesSeleccionadas) {
    const nFechas = 2 + (n % 2);
    for (let f = 0; f < nFechas; f++) {
      const fecha = FECHAS_MOCK[f % FECHAS_MOCK.length];
      const horasDisp = HORAS_MOCK.filter((_, i) => ((n + f + i) % 3) !== 0);
      const nHoras = 2 + ((n + f) % 3);
      for (let h = 0; h < nHoras && h < horasDisp.length; h++) {
        const asientosTotales = 120 + (n * 7 % 80);
        const asientosDisponibles = Math.max(2, asientosTotales - (n * 13 % asientosTotales));
        const funcFormato = n % 4 === 0 ? 'IMAX' : n % 3 === 0 ? '3D' : formato;
        const precioBase = funcFormato === 'IMAX' ? 28 : funcFormato === '4DX' ? 32 : funcFormato === '3D' ? 22 : 18;
        funciones.push({
          id: `func-${peliculaId}-${n}`,
          peliculaId, sede, ciudad,
          sala: `Sala ${(n % 8) + 1}`,
          fecha, hora: horasDisp[h],
          formato: funcFormato, idioma,
          precio: precioBase,
          asientosDisponibles, asientosTotales,
        });
        n++;
      }
    }
  }
  return funciones;
}

// ── Generador de butacas (seed determinista por funcId) ───────
const FILAS = ['A','B','C','D','E','F','G','H','J','K'];

function generarButacas(funcId: string, total: number): Butaca[] {
  const seed = funcId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const butacas: Butaca[] = [];
  const columnas = Math.ceil(total / FILAS.length);

  FILAS.forEach((fila, fi) => {
    const colsEstaFila = fi < FILAS.length - 1 ? columnas : total - columnas * (FILAS.length - 1);
    for (let col = 1; col <= Math.max(colsEstaFila, 1); col++) {
      const idx = fi * columnas + col;
      const rnd = ((seed * idx * 2654435761) >>> 0) / 4294967296;

      // Últimas dos filas: butacas de pareja (más anchas)
      const tipo: TipoButaca =
        fi >= FILAS.length - 2 && col % 2 === 1 ? 'pareja'
        : fi === 0 ? 'preferencial'
        : 'normal';

      // Distribución: ~30% ocupado, ~10% reservado, ~60% libre
      let estado: EstadoButaca;
      if (rnd < 0.30)      estado = 'ocupado';
      else if (rnd < 0.40) estado = 'reservado';
      else                 estado = 'libre';

      butacas.push({ id: `${fila}-${col}`, fila, numero: col, tipo, estado });
    }
  });
  return butacas;
}

// ── Helpers ───────────────────────────────────────────────────
const DIAS_ES  = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const MESES_ES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

function formatearFecha(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const fecha = new Date(y, m - 1, d);
  return `${DIAS_ES[fecha.getDay()]} ${d} ${MESES_ES[m - 1]}`;
}

const FORMAT_COLORS: Record<string, string> = {
  REGULAR: 'bg-slate-100 text-slate-700',
  '3D':    'bg-blue-100 text-blue-700',
  IMAX:    'bg-purple-100 text-purple-700',
  '4DX':   'bg-orange-100 text-orange-700',
};

// ── Componente de una butaca ──────────────────────────────────
function ButacaIcon({
  butaca,
  seleccionada,
  onClick,
}: {
  butaca: Butaca;
  seleccionada: boolean;
  onClick: () => void;
}) {
  const interactiva = butaca.estado === 'libre';

  const colorClasses = seleccionada
    ? 'text-blue-600 drop-shadow-[0_0_6px_rgba(37,99,235,0.7)]'
    : butaca.estado === 'ocupado'
    ? 'text-red-500'
    : butaca.estado === 'reservado'
    ? 'text-yellow-400'
    : 'text-green-500 hover:text-green-400';

  return (
    <button
      onClick={interactiva || seleccionada ? onClick : undefined}
      disabled={butaca.estado === 'ocupado' || butaca.estado === 'reservado'}
      title={
        seleccionada ? `Butaca ${butaca.id} — seleccionada`
        : butaca.estado === 'ocupado'   ? `Butaca ${butaca.id} — ocupada`
        : butaca.estado === 'reservado' ? `Butaca ${butaca.id} — siendo reservada`
        : `Butaca ${butaca.id} — libre`
      }
      className={`transition-transform duration-100 focus:outline-none focus-visible:ring-2
        focus-visible:ring-blue-500 rounded
        ${interactiva || seleccionada ? 'cursor-pointer hover:scale-110 active:scale-95' : 'cursor-not-allowed opacity-80'}
        ${butaca.tipo === 'pareja' ? 'w-9' : 'w-6'}
      `}
      aria-pressed={seleccionada}
      aria-label={`Butaca ${butaca.id}`}
    >
      <Armchair
        size={butaca.tipo === 'preferencial' ? 22 : butaca.tipo === 'pareja' ? 26 : 20}
        className={`${colorClasses} transition-colors`}
        strokeWidth={seleccionada ? 2.5 : 1.8}
      />
    </button>
  );
}

// ── Componente principal ──────────────────────────────────────
export default function ButacasPage() {
  const { id, funcId } = useParams<{ id: string; funcId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const pelicula = PELICULAS.find((p) => p.id === id);
  const todasFunciones = useMemo(
    () => pelicula ? generarFunciones(pelicula.id, pelicula.formato, pelicula.idioma) : [],
    [pelicula]
  );
  const funcion = todasFunciones.find((f) => f.id === funcId);

  // Butacas generadas para esta función
  const butacasBase = useMemo(
    () => funcion ? generarButacas(funcId ?? '', funcion.asientosTotales) : [],
    [funcId, funcion]
  );

  const [seleccionadas, setSeleccionadas] = useState<Set<string>>(new Set());

  function toggleButaca(butacaId: string) {
    setSeleccionadas((prev) => {
      const next = new Set(prev);
      if (next.has(butacaId)) next.delete(butacaId);
      else next.add(butacaId);
      return next;
    });
  }

  const precioUnitario = funcion?.precio ?? 0;
  const totalPagar     = seleccionadas.size * precioUnitario;

  // Conteos para leyenda
  const libres    = butacasBase.filter((b) => b.estado === 'libre').length;
  const ocupados  = butacasBase.filter((b) => b.estado === 'ocupado').length;
  const reservados = butacasBase.filter((b) => b.estado === 'reservado').length;

  if (!pelicula || !funcion) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-app-muted">
        <Film size={48} className="opacity-30" />
        <p className="font-semibold">Función no encontrada.</p>
        <button
          onClick={() => navigate(`/peliculas/${id}/funciones`)}
          className="text-primary font-bold text-sm hover:underline flex items-center gap-1.5"
        >
          <ArrowLeft size={15} /> Volver a funciones
        </button>
      </div>
    );
  }

  // Agrupar butacas por fila
  const filaMap: Record<string, Butaca[]> = {};
  for (const b of butacasBase) {
    if (!filaMap[b.fila]) filaMap[b.fila] = [];
    filaMap[b.fila].push(b);
  }

  function irAPago() {
    if (seleccionadas.size === 0) return;
    const ids = Array.from(seleccionadas).join(',');
    navigate(
      `/peliculas/${id}/funciones/${funcId}/pago?butacas=${ids}`
    );
  }

  return (
    <div className="bg-white min-h-screen">

      {/* ── Encabezado con tinte de color ── */}
      <div
        className="relative"
        style={{ background: `linear-gradient(135deg, ${pelicula.color}18 0%, transparent 60%)` }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <button
            onClick={() => navigate(`/peliculas/${pelicula.id}/funciones`)}
            className="inline-flex items-center gap-1.5 text-primary font-bold text-sm
              hover:text-primary-dark transition-colors mb-5"
          >
            <ArrowLeft size={16} /> Volver a funciones
          </button>

          {/* Info compacta de la función */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-primary-dark leading-tight">
                {pelicula.titulo}
              </h1>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-app-muted">
                <span className="flex items-center gap-1.5">
                  <Clock size={14} className="text-primary" />
                  <strong className="text-primary-dark text-lg font-extrabold">{funcion.hora}</strong>
                </span>
                <span className="flex items-center gap-1.5">
                  <Monitor size={14} /> {funcion.sala}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin size={14} /> {funcion.sede}
                </span>
                <span className="flex items-center gap-1.5">
                  <Calendar size={14} /> {formatearFecha(funcion.fecha)}
                </span>
                <span className="flex items-center gap-1.5">
                  <Tag size={14} /> {funcion.idioma}
                </span>
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full
                  ${FORMAT_COLORS[funcion.formato] ?? 'bg-gray-100 text-gray-700'}`}>
                  {funcion.formato}
                </span>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-xs text-app-muted">Precio por butaca</p>
              <p className="text-2xl font-extrabold text-primary-dark">S/ {precioUnitario.toFixed(2)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Separador de colores */}
      <div className="h-1 flex">
        {['#B5127F','#CB2054','#D1592B','#DE9430','#FAE93F','#9CC450','#30A67D','#15A9B8'].map((c) => (
          <div key={c} className="flex-1" style={{ backgroundColor: c }} />
        ))}
      </div>

      {/* ── Layout: matriz + panel lateral ── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6
        flex flex-col lg:flex-row gap-6 items-start">

        {/* ── Columna: pantalla + butacas ── */}
        <div className="flex-1 min-w-0">

          {/* Pantalla */}
          <div className="mb-8">
            <div
              className="relative mx-auto h-5 rounded-b-[50%] shadow-lg"
              style={{
                maxWidth: '520px',
                background: `linear-gradient(90deg, ${pelicula.color}44, ${pelicula.color}cc, ${pelicula.color}44)`,
              }}
            />
            <p className="text-center text-xs text-app-muted mt-2 tracking-widest uppercase font-semibold">
              Pantalla
            </p>
          </div>

          {/* Leyenda */}
          <div className="flex flex-wrap justify-center gap-5 mb-6">
            {[
              { color: 'text-green-500',  label: `Libre (${libres})` },
              { color: 'text-yellow-400', label: `Reservado (${reservados})` },
              { color: 'text-red-500',    label: `Ocupado (${ocupados})` },
              { color: 'text-blue-600',   label: `Tu selección (${seleccionadas.size})` },
            ].map(({ color, label }) => (
              <div key={label} className="flex items-center gap-1.5 text-xs text-app-text">
                <Armchair size={16} className={color} strokeWidth={1.8} />
                {label}
              </div>
            ))}
          </div>

          {/* Nota de reservado */}
          <div className="flex items-start gap-2 bg-yellow-50 border border-yellow-200
            rounded-xl px-4 py-2.5 mb-6 max-w-lg mx-auto text-xs text-yellow-800">
            <Info size={14} className="flex-shrink-0 mt-0.5" />
            <span>Los asientos en <strong>amarillo</strong> están siendo reservados por otro cliente y se liberarán si no completan el pago.</span>
          </div>

          {/* Matriz de butacas */}
          <div className="overflow-x-auto pb-2">
            <div className="inline-block min-w-full">
              {FILAS.map((fila) => {
                const butacasFila = filaMap[fila] ?? [];
                if (butacasFila.length === 0) return null;
                return (
                  <div key={fila} className="flex items-center gap-1 mb-1.5 justify-center">
                    {/* Etiqueta de fila */}
                    <span className="w-5 text-center text-xs font-bold text-app-muted flex-shrink-0">
                      {fila}
                    </span>
                    {/* Pasillo izquierdo */}
                    <div className="w-4" />
                    {/* Butacas */}
                    {butacasFila.map((butaca) => (
                      <ButacaIcon
                        key={butaca.id}
                        butaca={butaca}
                        seleccionada={seleccionadas.has(butaca.id)}
                        onClick={() => toggleButaca(butaca.id)}
                      />
                    ))}
                    {/* Pasillo derecho */}
                    <div className="w-4" />
                    {/* Número de fila derecha */}
                    <span className="w-5 text-center text-xs font-bold text-app-muted flex-shrink-0">
                      {fila}
                    </span>
                  </div>
                );
              })}

              {/* Números de columna */}
              <div className="flex items-center gap-1 justify-center mt-2">
                <div className="w-5" />
                <div className="w-4" />
                {(filaMap['A'] ?? []).map((_, i) => (
                  <span
                    key={i}
                    className="text-[9px] text-app-muted text-center"
                    style={{ width: '24px' }}
                  >
                    {i + 1}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── Panel lateral: resumen de selección ── */}
        <aside className="w-full lg:w-72 flex-shrink-0 sticky top-20">
          <div className="bg-white border border-app-border rounded-2xl shadow-sm overflow-hidden">

            {/* Encabezado del panel */}
            <div
              className="px-5 py-4"
              style={{ background: `linear-gradient(135deg, ${pelicula.color}22, ${pelicula.color}0a)` }}
            >
              <p className="text-xs font-bold text-app-muted uppercase tracking-widest mb-1">Resumen</p>
              <h2 className="font-extrabold text-primary-dark text-sm leading-tight line-clamp-2">
                {pelicula.titulo}
              </h2>
              <p className="text-xs text-app-muted mt-1">{funcion.sede} · {funcion.sala}</p>
              <p className="text-xs text-app-muted">{formatearFecha(funcion.fecha)} · {funcion.hora}</p>
            </div>

            <div className="px-5 py-4 flex flex-col gap-4">
              {/* Butacas seleccionadas */}
              {seleccionadas.size === 0 ? (
                <p className="text-sm text-app-muted text-center py-3 border border-dashed border-app-border rounded-xl">
                  Selecciona al menos<br />una butaca en el mapa
                </p>
              ) : (
                <div>
                  <p className="text-xs font-bold text-app-muted uppercase tracking-widest mb-2">
                    Butacas seleccionadas
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from(seleccionadas).sort().map((bid) => (
                      <span
                        key={bid}
                        className="text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200
                          px-2 py-0.5 rounded-full"
                      >
                        {bid}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Desglose de precio */}
              {seleccionadas.size > 0 && (
                <div className="border-t border-app-border pt-4 space-y-2 text-sm">
                  <div className="flex justify-between text-app-muted">
                    <span>{seleccionadas.size} entrada{seleccionadas.size !== 1 && 's'} × S/ {precioUnitario.toFixed(2)}</span>
                    <span>S/ {(seleccionadas.size * precioUnitario).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-app-muted text-xs">
                    <span>Cargo por servicio</span>
                    <span>S/ {(seleccionadas.size * 1.50).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-extrabold text-primary-dark border-t border-app-border pt-2 text-base">
                    <span>Total</span>
                    <span>S/ {(totalPagar + seleccionadas.size * 1.50).toFixed(2)}</span>
                  </div>
                </div>
              )}

              {/* Botón Pagar */}
              <button
                onClick={irAPago}
                disabled={seleccionadas.size === 0}
                className={`w-full py-3 rounded-xl text-sm font-extrabold tracking-wide
                  transition-all shadow-sm flex items-center justify-center gap-2
                  ${seleccionadas.size > 0
                    ? 'bg-accent-crimson hover:bg-red-700 text-white'
                    : 'bg-app-border text-app-muted cursor-not-allowed'
                  }`}
              >
                <Armchair size={16} />
                {seleccionadas.size > 0
                  ? `Pagar S/ ${(totalPagar + seleccionadas.size * 1.50).toFixed(2)}`
                  : 'Selecciona una butaca'}
              </button>

              <p className="text-[10px] text-app-muted text-center leading-relaxed">
                Al continuar aceptas los <span className="underline cursor-pointer">términos y condiciones</span> de Cineplanet.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
