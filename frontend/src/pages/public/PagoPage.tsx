// ============================================================
// PagoPage — Ruta: /peliculas/:id/funciones/:funcId/pago
// Pasarela de pago multicanal (Perú): tarjeta débito/crédito,
// Yape, Plin, BIM, PagoEfectivo (código en agentes).
// ============================================================
import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, CreditCard, Smartphone, QrCode,
  Store, ChevronRight, Lock, CheckCircle2, Loader2,
  Film, Clock, MapPin, Calendar, Tag, Monitor, Armchair,
  AlertCircle, Eye, EyeOff,
} from 'lucide-react';

// ── Tipos compartidos ─────────────────────────────────────────
type TabCartelera = 'En cartelera' | 'Preventa' | 'Próximos estrenos';

interface Pelicula {
  id: string; titulo: string; categoria: string; duracion: string;
  censura: string; genero: string; idioma: string; formato: string;
  estreno: boolean; tab: TabCartelera[]; color: string;
}

interface Funcion {
  id: string; peliculaId: string; sede: string; ciudad: string;
  sala: string; fecha: string; hora: string; formato: string;
  idioma: string; precio: number; asientosDisponibles: number; asientosTotales: number;
}

// ── Datos (mismo seed que las demás páginas) ──────────────────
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

const SEDES_LIMA = [
  { sede: 'Cineplanet San Miguel', ciudad: 'Lima' }, { sede: 'Cineplanet La Molina', ciudad: 'Lima' },
  { sede: 'Cineplanet Norte', ciudad: 'Lima' },      { sede: 'Cineplanet Primavera', ciudad: 'Lima' },
  { sede: 'Cineplanet San Borja', ciudad: 'Lima' },  { sede: 'Cineplanet Miraflores', ciudad: 'Lima' },
  { sede: 'Cineplanet Surco', ciudad: 'Lima' },      { sede: 'Cineplanet El Polo', ciudad: 'Lima' },
  { sede: 'Cineplanet Chiclayo', ciudad: 'Chiclayo' }, { sede: 'Cineplanet Trujillo', ciudad: 'Trujillo' },
  { sede: 'Cineplanet Arequipa', ciudad: 'Arequipa' }, { sede: 'Cineplanet Cusco', ciudad: 'Cusco' },
];

const FECHAS_MOCK = ['2025-07-06','2025-07-07','2025-07-08','2025-07-09','2025-07-10'];
const HORAS_MOCK  = ['11:30','14:00','16:30','19:00','21:30','23:50'];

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
        funciones.push({ id: `func-${peliculaId}-${n}`, peliculaId, sede, ciudad, sala: `Sala ${(n % 8) + 1}`, fecha, hora: horasDisp[h], formato: funcFormato, idioma, precio: precioBase, asientosDisponibles, asientosTotales });
        n++;
      }
    }
  }
  return funciones;
}

// ── Helpers ───────────────────────────────────────────────────
const DIAS_ES  = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const MESES_ES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

function formatearFecha(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const fecha = new Date(y, m - 1, d);
  return `${DIAS_ES[fecha.getDay()]} ${d} ${MESES_ES[m - 1]}`;
}

function formatearTarjeta(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
}
function formatearVencimiento(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return digits;
}

// ── Tipos de canales de pago ──────────────────────────────────
type CanalPago = 'tarjeta' | 'yape' | 'plin' | 'pagoefectivo';

interface CanalConfig {
  id: CanalPago;
  label: string;
  descripcion: string;
  icon: React.ReactNode;
  logoColor: string;
}

const CANALES: CanalConfig[] = [
  {
    id: 'tarjeta',
    label: 'Tarjeta débito / crédito',
    descripcion: 'Visa, Mastercard, Amex',
    icon: <CreditCard size={22} />,
    logoColor: '#1a1a2e',
  },
  {
    id: 'yape',
    label: 'Yape',
    descripcion: 'Paga con tu QR de Yape',
    icon: <Smartphone size={22} />,
    logoColor: '#6823bb',
  },
  {
    id: 'plin',
    label: 'Plin',
    descripcion: 'BCP, Interbank, Scotiabank, BBVA',
    icon: <Smartphone size={22} />,
    logoColor: '#00b4d8',
  },
  {
    id: 'pagoefectivo',
    label: 'PagoEfectivo',
    descripcion: 'Paga en Kasnet, Western Union, agentes',
    icon: <Store size={22} />,
    logoColor: '#ff6b35',
  },
];

// ── Estado de pago ────────────────────────────────────────────
type EstadoPago = 'idle' | 'procesando' | 'exitoso' | 'error';

// ── Formulario de tarjeta ─────────────────────────────────────
function FormTarjeta({ onPagar, procesando }: { onPagar: () => void; procesando: boolean }) {
  const [numero, setNumero]       = useState('');
  const [titular, setTitular]     = useState('');
  const [vence, setVence]         = useState('');
  const [cvv, setCvv]             = useState('');
  const [verCvv, setVerCvv]       = useState(false);
  const [cuotas, setCuotas]       = useState('1');
  const [errores, setErrores]     = useState<Record<string, string>>({});

  function validar() {
    const e: Record<string, string> = {};
    if (numero.replace(/\s/g,'').length < 16) e.numero = 'Número de tarjeta inválido';
    if (!titular.trim()) e.titular = 'Ingresa el nombre del titular';
    if (vence.length < 5) e.vence = 'Fecha inválida (MM/AA)';
    if (cvv.length < 3) e.cvv = 'CVV inválido';
    setErrores(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (validar()) onPagar();
  }

  // Detectar marca de tarjeta
  const marcaTarjeta =
    numero.replace(/\s/g,'').startsWith('4') ? 'Visa'
    : numero.replace(/\s/g,'').startsWith('5') ? 'Mastercard'
    : numero.replace(/\s/g,'').startsWith('3') ? 'Amex'
    : null;

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {/* Número */}
      <div>
        <label className="block text-xs font-bold text-app-muted mb-1" htmlFor="card-num">
          Número de tarjeta
        </label>
        <div className="relative">
          <input
            id="card-num"
            type="text"
            inputMode="numeric"
            autoComplete="cc-number"
            placeholder="0000 0000 0000 0000"
            value={numero}
            onChange={(e) => setNumero(formatearTarjeta(e.target.value))}
            maxLength={19}
            className={`w-full border rounded-xl px-4 py-3 text-sm font-mono focus:outline-none
              focus:ring-2 transition-all
              ${errores.numero ? 'border-red-400 focus:ring-red-300' : 'border-app-border focus:ring-primary/30'}`}
          />
          {marcaTarjeta && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-app-muted">
              {marcaTarjeta}
            </span>
          )}
        </div>
        {errores.numero && <p className="text-xs text-red-500 mt-1">{errores.numero}</p>}
      </div>

      {/* Titular */}
      <div>
        <label className="block text-xs font-bold text-app-muted mb-1" htmlFor="card-name">
          Nombre del titular
        </label>
        <input
          id="card-name"
          type="text"
          autoComplete="cc-name"
          placeholder="Tal como aparece en la tarjeta"
          value={titular}
          onChange={(e) => setTitular(e.target.value.toUpperCase())}
          className={`w-full border rounded-xl px-4 py-3 text-sm uppercase focus:outline-none
            focus:ring-2 transition-all
            ${errores.titular ? 'border-red-400 focus:ring-red-300' : 'border-app-border focus:ring-primary/30'}`}
        />
        {errores.titular && <p className="text-xs text-red-500 mt-1">{errores.titular}</p>}
      </div>

      {/* Vencimiento + CVV */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-app-muted mb-1" htmlFor="card-exp">
            Vencimiento
          </label>
          <input
            id="card-exp"
            type="text"
            inputMode="numeric"
            autoComplete="cc-exp"
            placeholder="MM/AA"
            value={vence}
            onChange={(e) => setVence(formatearVencimiento(e.target.value))}
            maxLength={5}
            className={`w-full border rounded-xl px-4 py-3 text-sm font-mono focus:outline-none
              focus:ring-2 transition-all
              ${errores.vence ? 'border-red-400 focus:ring-red-300' : 'border-app-border focus:ring-primary/30'}`}
          />
          {errores.vence && <p className="text-xs text-red-500 mt-1">{errores.vence}</p>}
        </div>
        <div>
          <label className="block text-xs font-bold text-app-muted mb-1" htmlFor="card-cvv">
            CVV
          </label>
          <div className="relative">
            <input
              id="card-cvv"
              type={verCvv ? 'text' : 'password'}
              inputMode="numeric"
              autoComplete="cc-csc"
              placeholder="•••"
              value={cvv}
              onChange={(e) => setCvv(e.target.value.replace(/\D/g,'').slice(0, 4))}
              maxLength={4}
              className={`w-full border rounded-xl px-4 py-3 pr-10 text-sm font-mono focus:outline-none
                focus:ring-2 transition-all
                ${errores.cvv ? 'border-red-400 focus:ring-red-300' : 'border-app-border focus:ring-primary/30'}`}
            />
            <button
              type="button"
              onClick={() => setVerCvv((p) => !p)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-app-muted hover:text-app-text"
              aria-label={verCvv ? 'Ocultar CVV' : 'Mostrar CVV'}
            >
              {verCvv ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          {errores.cvv && <p className="text-xs text-red-500 mt-1">{errores.cvv}</p>}
        </div>
      </div>

      {/* Cuotas */}
      <div>
        <label className="block text-xs font-bold text-app-muted mb-1" htmlFor="cuotas">
          Pago en cuotas
        </label>
        <select
          id="cuotas"
          value={cuotas}
          onChange={(e) => setCuotas(e.target.value)}
          className="w-full border border-app-border rounded-xl px-4 py-3 text-sm bg-white
            focus:outline-none focus:ring-2 focus:ring-primary/30"
        >
          <option value="1">1 cuota (sin interés)</option>
          <option value="2">2 cuotas</option>
          <option value="3">3 cuotas</option>
          <option value="6">6 cuotas</option>
          <option value="12">12 cuotas</option>
        </select>
      </div>

      <button
        type="submit"
        disabled={procesando}
        className="w-full py-3.5 bg-accent-crimson hover:bg-red-700 disabled:opacity-70
          text-white font-extrabold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2"
      >
        {procesando ? <Loader2 size={18} className="animate-spin" /> : <Lock size={16} />}
        {procesando ? 'Procesando pago...' : 'Pagar ahora'}
      </button>
    </form>
  );
}

// ── Pago con QR (Yape / Plin) ─────────────────────────────────
function FormQR({ canal, onPagar, procesando }: { canal: CanalConfig; onPagar: () => void; procesando: boolean }) {
  const [confirmado, setConfirmado] = useState(false);

  return (
    <div className="flex flex-col items-center gap-4 py-2">
      {/* QR simulado */}
      <div
        className="w-48 h-48 rounded-2xl flex items-center justify-center border-2 border-dashed"
        style={{ borderColor: canal.logoColor + '66', backgroundColor: canal.logoColor + '0d' }}
      >
        <QrCode size={80} style={{ color: canal.logoColor }} />
      </div>
      <p className="text-sm text-center text-app-muted max-w-xs leading-relaxed">
        Abre tu app de <strong style={{ color: canal.logoColor }}>{canal.label}</strong>, escanea este
        código QR y confirma el pago. Tienes <strong>5 minutos</strong> antes de que expire.
      </p>
      <label className="flex items-center gap-2 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={confirmado}
          onChange={(e) => setConfirmado(e.target.checked)}
          className="rounded accent-primary"
        />
        <span className="text-sm text-app-text">Ya realicé el pago en {canal.label}</span>
      </label>
      <button
        onClick={onPagar}
        disabled={!confirmado || procesando}
        className="w-full py-3.5 font-extrabold rounded-xl text-white transition-all shadow-sm
          flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        style={{ backgroundColor: confirmado && !procesando ? canal.logoColor : undefined }}
      >
        {procesando ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={16} />}
        {procesando ? 'Verificando...' : 'Confirmar pago'}
      </button>
    </div>
  );
}

// ── Pago en agentes (PagoEfectivo) ───────────────────────────
function FormPagoEfectivo({ onPagar, procesando }: { onPagar: () => void; procesando: boolean }) {
  const codigoCIP = `CP${Date.now().toString().slice(-8)}`;
  const [copiado, setCopiado] = useState(false);

  function copiar() {
    navigator.clipboard.writeText(codigoCIP).then(() => {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    });
  }

  return (
    <div className="space-y-4">
      <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 text-sm text-orange-800 leading-relaxed">
        <p className="font-bold mb-1">¿Cómo pagar en agentes?</p>
        <ol className="list-decimal pl-4 space-y-1 text-xs">
          <li>Acércate a un agente <strong>Kasnet, Western Union, Tambo+</strong> o <strong>agente BCP</strong>.</li>
          <li>Indica que quieres pagar con <strong>PagoEfectivo</strong>.</li>
          <li>Proporciona tu <strong>código CIP</strong>.</li>
          <li>Realiza el pago en efectivo. Recibirás un comprobante.</li>
          <li>Tu entrada se enviará a tu correo en menos de 5 minutos.</li>
        </ol>
      </div>

      {/* Código CIP */}
      <div>
        <p className="text-xs font-bold text-app-muted mb-1">Tu código CIP</p>
        <div className="flex items-center gap-2 bg-app-bg border border-app-border rounded-xl px-4 py-3">
          <code className="flex-1 text-lg font-extrabold tracking-widest text-primary-dark">{codigoCIP}</code>
          <button
            onClick={copiar}
            className="text-xs font-bold text-primary hover:underline flex-shrink-0"
          >
            {copiado ? '¡Copiado!' : 'Copiar'}
          </button>
        </div>
        <p className="text-xs text-app-muted mt-1">Este código vence en <strong>24 horas</strong>.</p>
      </div>

      <button
        onClick={onPagar}
        disabled={procesando}
        className="w-full py-3.5 font-extrabold rounded-xl text-white transition-all shadow-sm
          flex items-center justify-center gap-2 disabled:opacity-50"
        style={{ backgroundColor: '#ff6b35' }}
      >
        {procesando ? <Loader2 size={18} className="animate-spin" /> : <Store size={16} />}
        {procesando ? 'Generando código...' : 'Generar código de pago'}
      </button>
    </div>
  );
}

// ── Componente principal ──────────────────────────────────────
export default function PagoPage() {
  const { id, funcId } = useParams<{ id: string; funcId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const butacasIds = (searchParams.get('butacas') ?? '').split(',').filter(Boolean);

  const pelicula = PELICULAS.find((p) => p.id === id);
  const todasFunciones = pelicula
    ? generarFunciones(pelicula.id, pelicula.formato, pelicula.idioma)
    : [];
  const funcion = todasFunciones.find((f) => f.id === funcId);

  const [canalActivo, setCanalActivo] = useState<CanalPago>('tarjeta');
  const [estadoPago, setEstadoPago]   = useState<EstadoPago>('idle');
  const [timer, setTimer]             = useState(600); // 10 min

  // Countdown
  useEffect(() => {
    if (estadoPago !== 'idle') return;
    const interval = setInterval(() => setTimer((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(interval);
  }, [estadoPago]);

  const minutos = String(Math.floor(timer / 60)).padStart(2, '0');
  const segundos = String(timer % 60).padStart(2, '0');

  const precioUnitario  = funcion?.precio ?? 0;
  const cargoPorServicio = butacasIds.length * 1.50;
  const subtotal         = butacasIds.length * precioUnitario;
  const total            = subtotal + cargoPorServicio;

  function procesarPago() {
    setEstadoPago('procesando');
    // Simular llamada a pasarela (~2 s)
    setTimeout(() => {
      setEstadoPago('exitoso');
    }, 2200);
  }

  if (!pelicula || !funcion) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-app-muted">
        <Film size={48} className="opacity-30" />
        <p className="font-semibold">Función no encontrada.</p>
        <button onClick={() => navigate(`/peliculas`)}
          className="text-primary font-bold text-sm hover:underline flex items-center gap-1.5">
          <ArrowLeft size={15} /> Volver a Películas
        </button>
      </div>
    );
  }

  // ── Pantalla de pago exitoso ──────────────────────────────────
  if (estadoPago === 'exitoso') {
    const codigoEntrada = `CP-${Date.now().toString(36).toUpperCase()}`;
    const nroOperacion  = `OP-${Math.floor(Math.random() * 90000000 + 10000000)}`;

    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10"
        style={{ background: 'linear-gradient(145deg, #f8f8ff 0%, #fff 60%, #f0f4ff 100%)' }}>

        {/* ── Encabezado de confirmación ── */}
        <div className="text-center mb-8">
          <div className="relative inline-flex items-center justify-center mb-4">
            <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center">
              <CheckCircle2 size={42} className="text-green-500" />
            </div>
            {/* Pulso */}
            <span className="absolute w-20 h-20 rounded-full bg-green-200 opacity-40 animate-ping" />
          </div>
          <h1 className="text-3xl font-extrabold text-primary-dark">¡Pago exitoso!</h1>
          <p className="text-sm text-app-muted mt-1">
            Tus entradas han sido confirmadas. Hemos enviado el código a tu correo.
          </p>
        </div>

        {/* ── ENTRADA ── */}
        {/*  Diseño tipo ticket físico horizontal, con perforación central  */}
        <div
          className="w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl print:shadow-none"
          style={{ background: `linear-gradient(135deg, ${pelicula.color} 0%, ${pelicula.color}cc 100%)` }}
        >
          {/* Franja superior decorativa — degradé de colores Cineplanet */}
          <div className="h-2 flex">
            {['#B5127F','#CB2054','#D1592B','#DE9430','#FAE93F','#9CC450','#30A67D','#15A9B8'].map((c) => (
              <div key={c} className="flex-1" style={{ backgroundColor: c }} />
            ))}
          </div>

          {/* Cuerpo del ticket */}
          <div className="flex">

            {/* ── Columna izquierda: portada ── */}
            <div
              className="flex-shrink-0 w-36 sm:w-44 flex flex-col items-center justify-center p-5 gap-3"
              style={{ background: 'rgba(0,0,0,0.25)' }}
            >
              {/* Póster simulado */}
              <div
                className="w-24 sm:w-32 aspect-[2/3] rounded-xl overflow-hidden relative shadow-xl border-2 border-white/20"
                style={{ backgroundColor: pelicula.color }}
              >
                <div className="absolute inset-0 flex items-center justify-center opacity-25">
                  <Film size={40} color="white" />
                </div>
                {/* Reflejo */}
                <div className="absolute inset-0"
                  style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.18) 0%, transparent 60%)' }} />
              </div>
              {/* Logo Cineplanet simplificado */}
              <span className="text-white/60 text-[10px] font-extrabold tracking-widest uppercase mt-1">
                Cineplanet
              </span>
            </div>

            {/* ── Columna central: información ── */}
            <div className="flex-1 min-w-0 p-5 sm:p-6 flex flex-col justify-between gap-4">

              {/* Título y categoría */}
              <div>
                <p className="text-white/60 text-[10px] font-bold uppercase tracking-widest mb-0.5">
                  {pelicula.categoria} · {pelicula.censura}
                </p>
                <h2 className="text-white font-extrabold text-xl sm:text-2xl leading-tight line-clamp-2">
                  {pelicula.titulo}
                </h2>
              </div>

              {/* Detalles de la función */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                <div>
                  <p className="text-white/50 text-[9px] uppercase tracking-widest font-bold">Fecha</p>
                  <p className="text-white font-bold text-sm">{formatearFecha(funcion.fecha)}</p>
                </div>
                <div>
                  <p className="text-white/50 text-[9px] uppercase tracking-widest font-bold">Hora</p>
                  <p className="text-white font-extrabold text-xl">{funcion.hora}</p>
                </div>
                <div>
                  <p className="text-white/50 text-[9px] uppercase tracking-widest font-bold">Sala</p>
                  <p className="text-white font-bold text-sm">{funcion.sala}</p>
                </div>
                <div>
                  <p className="text-white/50 text-[9px] uppercase tracking-widest font-bold">Formato</p>
                  <p className="text-white font-bold text-sm">{funcion.formato}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-white/50 text-[9px] uppercase tracking-widest font-bold">Sede</p>
                  <p className="text-white font-bold text-sm line-clamp-1">{funcion.sede}</p>
                </div>
              </div>

              {/* Butacas */}
              <div>
                <p className="text-white/50 text-[9px] uppercase tracking-widest font-bold mb-1.5">
                  Butaca{butacasIds.length !== 1 && 's'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {butacasIds.map((b) => (
                    <span key={b}
                      className="text-xs font-extrabold bg-white/20 text-white border border-white/30
                        px-2.5 py-1 rounded-full tracking-wide">
                      {b}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* ── Separador perforado ── */}
            <div className="relative flex flex-col items-center flex-shrink-0 w-5">
              {/* Semicírculo superior */}
              <div className="absolute -top-3 w-6 h-6 rounded-full"
                style={{ background: 'linear-gradient(145deg, #f8f8ff, #fff)' }} />
              {/* Línea punteada */}
              <div className="flex-1 border-l-2 border-dashed border-white/25 mt-3 mb-3" />
              {/* Semicírculo inferior */}
              <div className="absolute -bottom-3 w-6 h-6 rounded-full"
                style={{ background: 'linear-gradient(145deg, #f8f8ff, #fff)' }} />
            </div>

            {/* ── Columna derecha: QR + código ── */}
            <div
              className="flex-shrink-0 w-36 sm:w-44 flex flex-col items-center justify-center gap-3 p-5"
              style={{ background: 'rgba(0,0,0,0.20)' }}
            >
              {/* QR */}
              <div className="bg-white rounded-2xl p-2.5 shadow-lg">
                <QrCode size={80} className="text-primary-dark" />
              </div>
              {/* Código legible */}
              <div className="text-center">
                <p className="text-white/50 text-[9px] uppercase tracking-widest font-bold mb-0.5">
                  Código
                </p>
                <code className="text-white font-extrabold text-xs tracking-widest">
                  {codigoEntrada}
                </code>
              </div>
              {/* Nro operación */}
              <div className="text-center">
                <p className="text-white/40 text-[9px] uppercase tracking-widest font-bold mb-0.5">
                  Operación
                </p>
                <code className="text-white/70 font-mono text-[10px]">
                  {nroOperacion}
                </code>
              </div>
            </div>
          </div>

          {/* Franja inferior: total pagado */}
          <div
            className="flex items-center justify-between px-6 py-3 text-xs"
            style={{ background: 'rgba(0,0,0,0.30)' }}
          >
            <span className="text-white/60 uppercase tracking-widest font-bold">Total pagado</span>
            <span className="text-white font-extrabold text-base">S/ {total.toFixed(2)}</span>
            <span className="text-white/40 text-[10px]">
              {butacasIds.length} entrada{butacasIds.length !== 1 && 's'} · {funcion.idioma}
            </span>
          </div>
        </div>

        {/* ── Nota de validez ── */}
        <p className="text-xs text-app-muted mt-4 text-center max-w-sm">
          Presenta el código QR en la entrada del cine. Válido únicamente para la función indicada.
        </p>

        {/* ── Acciones ── */}
        <div className="flex flex-col sm:flex-row gap-3 mt-6">
          <button
            onClick={() => navigate('/peliculas')}
            className="px-6 py-2.5 border border-app-border rounded-xl text-sm font-bold
              text-app-text hover:bg-app-bg transition-colors"
          >
            Volver a Películas
          </button>
          <button
            onClick={() => window.print()}
            className="px-6 py-2.5 bg-accent-crimson hover:bg-red-700 text-white rounded-xl
              text-sm font-bold transition-colors shadow-sm flex items-center justify-center gap-2"
          >
            <QrCode size={15} />
            Imprimir / Guardar entrada
          </button>
        </div>
      </div>
    );
  }

  const canalConfig = CANALES.find((c) => c.id === canalActivo)!;

  return (
    <div className="bg-white min-h-screen">

      {/* ── Encabezado ── */}
      <div
        className="relative"
        style={{ background: `linear-gradient(135deg, ${pelicula.color}18 0%, transparent 60%)` }}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-primary font-bold text-sm
              hover:text-primary-dark transition-colors mb-4"
          >
            <ArrowLeft size={16} /> Volver a selección de butacas
          </button>
          <h1 className="text-2xl font-extrabold text-primary-dark">Pago seguro</h1>
          <p className="text-sm text-app-muted mt-0.5 flex items-center gap-1.5">
            <Lock size={13} className="text-green-500" />
            Conexión cifrada SSL · tus datos están protegidos
          </p>
        </div>
      </div>

      {/* Separador de colores */}
      <div className="h-1 flex">
        {['#B5127F','#CB2054','#D1592B','#DE9430','#FAE93F','#9CC450','#30A67D','#15A9B8'].map((c) => (
          <div key={c} className="flex-1" style={{ backgroundColor: c }} />
        ))}
      </div>

      {/* ── Layout: formulario + resumen ── */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8
        flex flex-col lg:flex-row gap-8 items-start">

        {/* ── Columna izquierda: selección de canal + formulario ── */}
        <div className="flex-1 min-w-0 space-y-6">

          {/* Timer */}
          {timer > 0 ? (
            <div className="flex items-center gap-2 text-sm">
              <div className="flex items-center gap-1.5 bg-yellow-50 border border-yellow-200
                text-yellow-800 px-3 py-2 rounded-xl">
                <Clock size={14} />
                <span>Tiempo para completar el pago:</span>
                <strong className="font-mono">{minutos}:{segundos}</strong>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200
              text-red-700 px-3 py-2 rounded-xl text-sm">
              <AlertCircle size={14} />
              <span>El tiempo expiró. Tus butacas se liberaron.</span>
            </div>
          )}

          {/* Canales de pago */}
          <div>
            <p className="text-sm font-bold text-app-text mb-3">Elige tu método de pago</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CANALES.map((canal) => (
                <button
                  key={canal.id}
                  onClick={() => setCanalActivo(canal.id)}
                  className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all text-center
                    ${canalActivo === canal.id
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : 'border-app-border hover:border-primary/40 bg-white'
                    }`}
                  aria-pressed={canalActivo === canal.id}
                >
                  <span style={{ color: canal.logoColor }}>{canal.icon}</span>
                  <span className="text-xs font-bold text-app-text leading-tight">{canal.label}</span>
                  <span className="text-[10px] text-app-muted leading-tight">{canal.descripcion}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Formulario según canal */}
          <div className="bg-white border border-app-border rounded-2xl p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-5">
              <span style={{ color: canalConfig.logoColor }}>{canalConfig.icon}</span>
              <div>
                <p className="font-bold text-app-text text-sm">{canalConfig.label}</p>
                <p className="text-xs text-app-muted">{canalConfig.descripcion}</p>
              </div>
            </div>

            {canalActivo === 'tarjeta' && (
              <FormTarjeta onPagar={procesarPago} procesando={estadoPago === 'procesando'} />
            )}
            {(canalActivo === 'yape' || canalActivo === 'plin') && (
              <FormQR canal={canalConfig} onPagar={procesarPago} procesando={estadoPago === 'procesando'} />
            )}
            {canalActivo === 'pagoefectivo' && (
              <FormPagoEfectivo onPagar={procesarPago} procesando={estadoPago === 'procesando'} />
            )}
          </div>

          {/* Logos de seguridad */}
          <div className="flex flex-wrap items-center gap-4 text-xs text-app-muted">
            <Lock size={13} className="text-green-500" />
            <span>Pago procesado por <strong>Niubiz</strong></span>
            <span>·</span>
            <span>Certificado <strong>PCI DSS</strong></span>
            <span>·</span>
            <span><strong>3D Secure</strong> activado</span>
          </div>
        </div>

        {/* ── Columna derecha: resumen de compra ── */}
        <aside className="w-full lg:w-80 flex-shrink-0 sticky top-20">
          <div className="bg-white border border-app-border rounded-2xl shadow-sm overflow-hidden">

            {/* Header del resumen */}
            <div
              className="px-5 py-5"
              style={{ background: `linear-gradient(135deg, ${pelicula.color}22, ${pelicula.color}0a)` }}
            >
              <div className="flex items-start gap-3">
                <div
                  className="w-14 h-20 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: pelicula.color }}
                >
                  <Film size={24} color="white" className="opacity-70" />
                </div>
                <div className="min-w-0">
                  <p className="font-extrabold text-primary-dark text-sm leading-tight line-clamp-2">
                    {pelicula.titulo}
                  </p>
                  <p className="text-xs text-app-muted mt-1">{pelicula.categoria} · {pelicula.censura}</p>
                </div>
              </div>
            </div>

            <div className="px-5 py-4 space-y-4">
              {/* Detalles de la función */}
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2 text-app-muted">
                  <Clock size={14} className="text-primary flex-shrink-0" />
                  <strong className="text-primary-dark">{funcion.hora}</strong>
                </li>
                <li className="flex items-center gap-2 text-app-muted">
                  <Monitor size={14} className="flex-shrink-0" /> {funcion.sala}
                </li>
                <li className="flex items-center gap-2 text-app-muted">
                  <MapPin size={14} className="flex-shrink-0" /> {funcion.sede}
                </li>
                <li className="flex items-center gap-2 text-app-muted">
                  <Calendar size={14} className="flex-shrink-0" /> {formatearFecha(funcion.fecha)}
                </li>
                <li className="flex items-center gap-2 text-app-muted">
                  <Tag size={14} className="flex-shrink-0" /> {funcion.idioma} · {funcion.formato}
                </li>
              </ul>

              {/* Butacas */}
              <div className="border-t border-app-border pt-3">
                <p className="text-xs font-bold text-app-muted uppercase tracking-widest mb-2">
                  <Armchair size={12} className="inline mr-1" />
                  Butacas
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {butacasIds.map((b) => (
                    <span key={b}
                      className="text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200
                        px-2 py-0.5 rounded-full">
                      {b}
                    </span>
                  ))}
                </div>
              </div>

              {/* Desglose precio */}
              <div className="border-t border-app-border pt-3 space-y-2 text-sm">
                <div className="flex justify-between text-app-muted">
                  <span>{butacasIds.length} entrada{butacasIds.length !== 1 && 's'} × S/ {precioUnitario.toFixed(2)}</span>
                  <span>S/ {subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-app-muted text-xs">
                  <span>Cargo por servicio</span>
                  <span>S/ {cargoPorServicio.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-extrabold text-primary-dark border-t border-app-border pt-2 text-base">
                  <span>Total</span>
                  <span>S/ {total.toFixed(2)}</span>
                </div>
              </div>

              {/* Siguiente paso visual */}
              <div className="text-xs text-app-muted space-y-1 pt-1">
                {['Seleccionar método de pago', 'Completar datos', 'Recibir entradas por correo'].map((paso, i) => (
                  <div key={paso} className="flex items-center gap-2">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0
                      ${i === 0 ? 'bg-accent-crimson text-white' : i === 1 ? 'bg-primary text-white' : 'bg-app-border text-app-muted'}`}>
                      {i + 1}
                    </div>
                    <span className={i < 2 ? 'text-app-text font-semibold' : ''}>{paso}</span>
                    {i < 2 && <ChevronRight size={12} className="ml-auto text-app-muted" />}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
