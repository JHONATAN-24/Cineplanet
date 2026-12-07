// ============================================================
// Mis Entradas — tarjetas resumen con cuenta regresiva
// Modal de boleto estilo ticket físico al hacer click
// ============================================================
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Film, X, Clock, MapPin, Monitor,
  Armchair, Calendar, Facebook, Instagram, Twitter, Youtube, Mail,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import LogoCineplanet from '../../components/layout/LogoCineplanet';
import DecorativeBanner from '../../components/layout/DecorativeBanner';

// ── Tabs ──────────────────────────────────────────────────────
const TABS = [
  { id: 'beneficios',      label: 'Mis Beneficios',  href: '/cliente/mis-beneficios'  },
  { id: 'compras',         label: 'Mis Compras',     href: '/cliente/mis-compras'     },
  { id: 'entradas',        label: 'Mis Entradas',    href: '/cliente/mis-entradas'    },
  { id: 'datos',           label: 'Mis Datos',       href: '/cliente/mis-datos'       },
  { id: 'reportes',        label: 'Mis Reportes',    href: '/cliente/mis-reportes'    },
  { id: 'configuraciones', label: 'Configuraciones', href: '/cliente/configuraciones' },
];

// ── Datos demo de entradas ────────────────────────────────────
interface EntradaDemo {
  id:            string;
  pelicula:      string;
  genero:        string;
  clasificacion: string;
  colorGenero:   string;
  fecha:         string;       // ISO — para cuenta regresiva
  fechaDisplay:  string;       // "Dom 6 Jul"
  hora:          string;       // "11:30"
  sala:          string;
  formato:       string;
  sede:          string;
  butaca:        string;
  total:         number;
  codigo:        string;
  operacion:     string;
  idioma:        string;
  color:         string;       // color de fondo tarjeta izq.
}

// Fechas relativas a hoy para que la cuenta regresiva sea real
function sumarDias(d: number): string {
  const f = new Date();
  f.setDate(f.getDate() + d);
  return f.toISOString();
}

const ENTRADAS: EntradaDemo[] = [
  {
    id: '1',
    pelicula: 'La Caja del Demonio',
    genero: 'TERROR', clasificacion: '+18', colorGenero: 'text-red-400',
    fecha: sumarDias(1), fechaDisplay: 'Mañana', hora: '11:30',
    sala: 'Sala 2', formato: 'REGULAR', sede: 'Cineplanet Arequipa',
    butaca: 'A-5', total: 19.50,
    codigo: 'CP-MXCWZHJW', operacion: 'OP-82466484',
    idioma: 'Español', color: '#1a2744',
  },
  {
    id: '2',
    pelicula: 'Horizonte Oscuro',
    genero: 'ACCIÓN', clasificacion: '+14', colorGenero: 'text-orange-400',
    fecha: sumarDias(3), fechaDisplay: 'En 3 días', hora: '19:00',
    sala: 'Sala 1', formato: '2D', sede: 'Cineplanet San Miguel',
    butaca: 'C-8', total: 25.00,
    codigo: 'CP-ABCD1234', operacion: 'OP-11223344',
    idioma: 'Español', color: '#1f3359',
  },
  {
    id: '3',
    pelicula: 'Dragones del Sur',
    genero: 'ANIMACIÓN', clasificacion: 'ATP', colorGenero: 'text-green-400',
    fecha: sumarDias(5), fechaDisplay: 'En 5 días', hora: '15:30',
    sala: 'IMAX', formato: 'IMAX', sede: 'Cineplanet Primavera',
    butaca: 'F-3', total: 42.00,
    codigo: 'CP-XYZ98765', operacion: 'OP-55667788',
    idioma: 'Subtitulada', color: '#1b4a2e',
  },
];

// ── Helpers ───────────────────────────────────────────────────
function iniciales(nombre: string) {
  return nombre.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}

function useCuentaRegresiva(isoFecha: string, hora: string) {
  const [texto, setTexto] = useState('');

  useEffect(() => {
    const calcular = () => {
      const [h, m] = hora.split(':').map(Number);
      const objetivo = new Date(isoFecha);
      objetivo.setHours(h, m, 0, 0);
      const diff = objetivo.getTime() - Date.now();
      if (diff <= 0) { setTexto('¡Ya comenzó!'); return; }
      const dias  = Math.floor(diff / 86400000);
      const horas = Math.floor((diff % 86400000) / 3600000);
      const mins  = Math.floor((diff % 3600000)  / 60000);
      if (dias > 0)  setTexto(`Faltan ${dias}d ${horas}h ${mins}m`);
      else if (horas > 0) setTexto(`Faltan ${horas}h ${mins}m`);
      else setTexto(`Faltan ${mins} minutos`);
    };
    calcular();
    const id = setInterval(calcular, 60000);
    return () => clearInterval(id);
  }, [isoFecha, hora]);

  return texto;
}

// ── QR SVG simulado ───────────────────────────────────────────
function QRSimulado({ codigo }: { codigo: string }) {
  // Genera un patrón determinista a partir del código
  const seed = codigo.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const celdas = Array.from({ length: 7 * 7 }, (_, i) => {
    // Esquinas siempre oscuras (patrón de posición QR)
    const r = Math.floor(i / 7), c = i % 7;
    if ((r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2)) return true;
    return ((seed * (i + 1) * 31) % 17) > 7;
  });

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="grid gap-[2px] p-2 bg-white rounded-lg shadow-inner"
        style={{ gridTemplateColumns: 'repeat(7, 1fr)', width: 72, height: 72 }}>
        {celdas.map((on, i) => (
          <div key={i} className={`rounded-[1px] ${on ? 'bg-gray-900' : 'bg-white'}`} />
        ))}
      </div>
    </div>
  );
}

// ── Modal de boleto ───────────────────────────────────────────
function ModalBoleto({ entrada, onClose }: { entrada: EntradaDemo; onClose: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', h);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', h); document.body.style.overflow = ''; };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-w-2xl w-full rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Entrada: ${entrada.pelicula}`}
      >
        {/* Botón cerrar */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/20 hover:bg-white/30
            flex items-center justify-center text-white transition-colors"
          aria-label="Cerrar"
        >
          <X size={16} />
        </button>

        {/* Banner de colores arriba (decorativo) */}
        <div className="h-1.5 w-full flex">
          {['#B5127F','#CB2054','#D1592B','#DE9430','#FAE93F','#9CC450','#30A67D','#15A9B8'].map((c) => (
            <div key={c} className="flex-1" style={{ background: c }} />
          ))}
        </div>

        <div className="flex" style={{ background: entrada.color }}>

          {/* ── Sección izquierda ── */}
          <div className="flex-1 p-6 flex flex-col gap-4 min-w-0">
            {/* Género y clasificación */}
            <p className={`text-xs font-bold tracking-widest ${entrada.colorGenero}`}>
              {entrada.genero} · {entrada.clasificacion}
            </p>

            {/* Título */}
            <h2 className="text-white text-2xl font-extrabold leading-tight">
              {entrada.pelicula}
            </h2>

            {/* Fecha y Hora */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              <div>
                <p className="text-white/40 text-[10px] font-bold uppercase tracking-wider mb-0.5">Fecha</p>
                <p className="text-white text-sm font-semibold">{entrada.fechaDisplay}</p>
              </div>
              <div>
                <p className="text-white/40 text-[10px] font-bold uppercase tracking-wider mb-0.5">Hora</p>
                <p className="text-white text-3xl font-extrabold leading-none">{entrada.hora}</p>
              </div>
              <div>
                <p className="text-white/40 text-[10px] font-bold uppercase tracking-wider mb-0.5">Sala</p>
                <p className="text-white text-sm font-semibold">{entrada.sala}</p>
              </div>
              <div>
                <p className="text-white/40 text-[10px] font-bold uppercase tracking-wider mb-0.5">Formato</p>
                <p className="text-white text-sm font-semibold">{entrada.formato}</p>
              </div>
              <div className="col-span-2">
                <p className="text-white/40 text-[10px] font-bold uppercase tracking-wider mb-0.5">Sede</p>
                <p className="text-white text-sm font-semibold">{entrada.sede}</p>
              </div>
            </div>

            {/* Butaca */}
            <div>
              <p className="text-white/40 text-[10px] font-bold uppercase tracking-wider mb-1">Butaca</p>
              <span className="inline-block bg-white/20 text-white text-sm font-extrabold
                px-3 py-1 rounded-full border border-white/30">
                {entrada.butaca}
              </span>
            </div>

            {/* Separador y total */}
            <div className="mt-auto pt-4 border-t border-white/20 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Film size={18} className="text-white/40" aria-hidden="true" />
                <span className="text-white/40 text-xs font-bold tracking-widest uppercase">Cineplanet</span>
              </div>
              <div className="text-right">
                <p className="text-white/40 text-[10px] uppercase tracking-wider">Total pagado</p>
                <p className="text-white text-xl font-extrabold">S/ {entrada.total.toFixed(2)}</p>
              </div>
            </div>
          </div>

          {/* ── Divisor punteado vertical ── */}
          <div className="relative flex flex-col items-center w-6 shrink-0" aria-hidden="true">
            {/* Círculo arriba */}
            <div className="absolute -top-3 w-6 h-6 rounded-full bg-black/40" />
            {/* Línea punteada */}
            <div className="flex-1 border-l-2 border-dashed border-white/20 mt-3 mb-3" />
            {/* Círculo abajo */}
            <div className="absolute -bottom-3 w-6 h-6 rounded-full bg-black/40" />
          </div>

          {/* ── Sección derecha (QR) ── */}
          <div className="w-44 shrink-0 flex flex-col items-center justify-center gap-4 p-5"
            style={{ background: 'rgba(255,255,255,0.05)' }}>
            <QRSimulado codigo={entrada.codigo} />

            <div className="text-center space-y-3">
              <div>
                <p className="text-white/40 text-[9px] font-bold uppercase tracking-widest mb-0.5">Código</p>
                <p className="text-white text-xs font-mono font-bold">{entrada.codigo}</p>
              </div>
              <div>
                <p className="text-white/40 text-[9px] font-bold uppercase tracking-widest mb-0.5">Operación</p>
                <p className="text-white text-xs font-mono">{entrada.operacion}</p>
              </div>
            </div>

            <p className="text-white/30 text-[10px] text-center mt-auto">
              1 entrada · {entrada.idioma}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Tarjeta resumen ───────────────────────────────────────────
function TarjetaEntrada({ entrada, onVerEntrada }: {
  entrada: EntradaDemo;
  onVerEntrada: () => void;
}) {
  const cuenta = useCuentaRegresiva(entrada.fecha, entrada.hora);
  const yaComenzo = cuenta === '¡Ya comenzó!';

  return (
    <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm
      hover:shadow-md transition-shadow">
      <div className="flex gap-0">
        {/* Franja de color izquierda */}
        <div className="w-2 shrink-0" style={{ background: entrada.color }} />

        <div className="flex-1 p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row gap-4 justify-between">

            {/* Info principal */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-[10px] font-bold uppercase tracking-wider ${entrada.colorGenero}`}>
                  {entrada.genero}
                </span>
                <span className="text-[10px] text-gray-400 border border-gray-300 rounded px-1">
                  {entrada.clasificacion}
                </span>
              </div>
              <h3 className="text-base font-extrabold text-gray-800 leading-tight truncate">
                {entrada.pelicula}
              </h3>

              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
                <span className="flex items-center gap-1 text-xs text-gray-500">
                  <Calendar size={12} className="text-gray-400" />
                  {entrada.fechaDisplay} · {entrada.hora}
                </span>
                <span className="flex items-center gap-1 text-xs text-gray-500">
                  <MapPin size={12} className="text-gray-400" />
                  {entrada.sede}
                </span>
                <span className="flex items-center gap-1 text-xs text-gray-500">
                  <Monitor size={12} className="text-gray-400" />
                  {entrada.sala} · {entrada.formato}
                </span>
                <span className="flex items-center gap-1 text-xs text-gray-500">
                  <Armchair size={12} className="text-gray-400" />
                  Butaca {entrada.butaca}
                </span>
              </div>
            </div>

            {/* Columna derecha: cuenta regresiva + precio + botón */}
            <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3 shrink-0">
              {/* Cuenta regresiva */}
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold
                ${yaComenzo
                  ? 'bg-green-100 text-green-700'
                  : 'bg-blue-50 text-blue-700 border border-blue-200'}`}>
                <Clock size={12} />
                {cuenta}
              </div>

              <div className="text-right">
                <p className="text-xs text-gray-400">Total pagado</p>
                <p className="text-lg font-extrabold text-gray-800">S/ {entrada.total.toFixed(2)}</p>
              </div>

              <button
                onClick={onVerEntrada}
                className="bg-[#0056b3] hover:bg-[#004494] text-white text-xs font-bold
                  px-4 py-2 rounded-xl transition-colors whitespace-nowrap"
              >
                Ver entrada
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
export default function MisEntradas() {
  const { usuario }  = useAuth();
  const navigate     = useNavigate();
  const [modal, setModal] = useState<EntradaDemo | null>(null);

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
          <div className="absolute w-32 h-32 rounded-3xl bg-white/10 top-8  right-64 -rotate-6" />
          <div className="absolute w-24 h-24 rounded-3xl bg-white/10 -bottom-6 right-32 rotate-6" />
          <div className="absolute w-16 h-16 rounded-2xl bg-white/15 top-4  right-40 rotate-12" />
          <div className="absolute w-8  h-8  rounded-full bg-white/20 top-6  right-80" />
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
                  ${id === 'entradas'
                    ? 'border-red-500 text-red-500'
                    : 'border-transparent text-gray-500 hover:text-gray-800'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Lista de entradas ─────────────────────────── */}
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-500">
              {ENTRADAS.length} entrada{ENTRADAS.length !== 1 ? 's' : ''} próxima{ENTRADAS.length !== 1 ? 's' : ''}
            </p>
          </div>

          {ENTRADAS.map((entrada) => (
            <TarjetaEntrada
              key={entrada.id}
              entrada={entrada}
              onVerEntrada={() => setModal(entrada)}
            />
          ))}
        </div>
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

      {/* ── Modal ────────────────────────────────────────── */}
      {modal && <ModalBoleto entrada={modal} onClose={() => setModal(null)} />}
    </div>
  );
}
