// ============================================================
// Mis Beneficios — Portal del cliente
// Tabs: Mis Beneficios | Mis Compras | Mis Datos | Configuraciones
// ============================================================
import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Ticket, ShoppingBag, User, Settings,
  Gift, Star, MapPin, Sparkles, ArrowUpRight,
  Edit3, Save, X, Eye, EyeOff,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

// ── Tipos ─────────────────────────────────────────────────────
// ── Imports adicionales ───────────────────────────────────────
import { useNavigate } from 'react-router-dom';

type Tab = 'beneficios' | 'compras' | 'entradas' | 'datos' | 'reportes' | 'configuraciones';

const TABS: { id: Tab; label: string; href: string }[] = [
  { id: 'beneficios',      label: 'Mis Beneficios',  href: '/cliente/mis-beneficios'  },
  { id: 'compras',         label: 'Mis Compras',     href: '/cliente/mis-compras'     },
  { id: 'entradas',        label: 'Mis Entradas',    href: '/cliente/mis-entradas'    },
  { id: 'datos',           label: 'Mis Datos',       href: '/cliente/mis-datos'       },
  { id: 'reportes',        label: 'Mis Reportes',    href: '/cliente/mis-reportes'    },
  { id: 'configuraciones', label: 'Configuraciones', href: '/cliente/configuraciones' },
];

// ── Beneficios demo ───────────────────────────────────────────
const ENTRADAS_DEMO = [
  { tag: 'Precio Especial', tagColor: 'bg-blue-100 text-blue-700',
    nombre: 'Entrada 2D — Precio especial socio',
    detalle: '2 entradas 2D a S/ 20.00 c/u — Válido hasta 31/12/2026', cantidad: 3 },
  { tag: 'PROMO2X1', tagColor: 'bg-green-100 text-green-700',
    nombre: '2 entradas 2D por S/ 25.00',
    detalle: 'Válido solo los martes — Expira 16/12/2026', cantidad: 2 },
  { tag: 'Socio Nuevo', tagColor: 'bg-amber-100 text-amber-700',
    nombre: 'Entrada Socio Nuevo',
    detalle: '2 Entradas 2D × S/ 25.00 — Expira 09/12/2026', cantidad: 2 },
];

function iniciales(nombre: string) {
  return nombre.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}

// ── Campo de dato socio ───────────────────────────────────────
function CampoDato({ label, valor }: { label: string; valor: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-gray-400">{label}</span>
      <span className="text-base text-gray-800">{valor}</span>
    </div>
  );
}

// ── Tab Configuraciones ───────────────────────────────────────
function TabConfiguraciones() {
  const [plataformas, setPlataformas] = useState({
    app:    true,
    web:    true,
    kiosco: true,
  });
  const [guardado, setGuardado] = useState(false);

  const toggle = (key: keyof typeof plataformas) => {
    setPlataformas(prev => ({ ...prev, [key]: !prev[key] }));
    setGuardado(false);
  };

  const guardar = () => setGuardado(true);

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row gap-8">

        {/* Panel izquierdo — descripción */}
        <div className="sm:w-64 shrink-0">
          <h2 className="text-xl font-bold text-[#0056b3] mb-3">Compras por Plataforma</h2>
          <p className="text-sm text-gray-500 leading-relaxed">
            Con el fin de prevenir compras no reconocidas desde otros canales,
            por favor activa solo las plataformas que usas habitualmente.
          </p>
          <div className="mt-6">
            <button
              onClick={guardar}
              className={`inline-flex items-center gap-2 font-bold text-sm px-6 py-2.5 rounded-lg transition-colors
                ${guardado
                  ? 'bg-green-100 text-green-700 cursor-default'
                  : 'bg-gray-200 text-gray-500 hover:bg-gray-300 cursor-pointer'}`}
            >
              {guardado ? '✓ Guardado' : 'Guardar'}
            </button>
          </div>
        </div>

        {/* Panel derecho — toggles */}
        <div className="flex-1 border border-gray-200 rounded-xl overflow-hidden">
          {([
            { key: 'app'    as const, label: 'Compras por App'    },
            { key: 'web'    as const, label: 'Compras por Web'    },
            { key: 'kiosco' as const, label: 'Compras por Kiosco' },
          ]).map(({ key, label }, i, arr) => (
            <div
              key={key}
              className={`flex items-center justify-between px-5 py-4
                ${i < arr.length - 1 ? 'border-b border-gray-200' : ''}`}
            >
              <span className="text-sm font-medium text-gray-700">{label}</span>

              {/* Toggle */}
              <button
                role="switch"
                aria-checked={plataformas[key]}
                aria-label={label}
                onClick={() => toggle(key)}
                className={`relative w-12 h-6 rounded-full transition-colors focus-visible:outline-none
                  focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2
                  ${plataformas[key] ? 'bg-blue-600' : 'bg-gray-300'}`}
              >
                <span
                  className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform
                    ${plataformas[key] ? 'translate-x-7' : 'translate-x-1'}`}
                />
              </button>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
export default function MisBeneficios() {
  const { usuario } = useAuth();
  const location    = useLocation();
  const navigate    = useNavigate();

  // Detectar tab inicial según ruta
  const tabInicial: Tab =
    location.pathname.includes('mis-compras')     ? 'compras'         :
    location.pathname.includes('mis-entradas')    ? 'entradas'        :
    location.pathname.includes('configuraciones') ? 'configuraciones' :
    location.pathname.includes('mis-datos')       ? 'datos'           :
    location.pathname.includes('mis-reportes')    ? 'reportes'        :
    location.pathname.includes('perfil')          ? 'datos'           : 'beneficios';

  const [tab, setTab] = useState<Tab>(tabInicial);

  // Estado formulario datos de contacto
  const [editandoContacto, setEditandoContacto] = useState(false);
  const [telefono, setTelefono]     = useState(usuario?.telefono ?? '');
  const [direccion, setDireccion]   = useState('');
  const [acepta, setAcepta]         = useState(true);

  // Estado cambiar contraseña
  const [nuevaPass, setNuevaPass]       = useState('');
  const [confirmaPass, setConfirmaPass] = useState('');
  const [verNueva, setVerNueva]         = useState(false);
  const [verConfirma, setVerConfirma]   = useState(false);

  useEffect(() => { setTab(tabInicial); }, [location.pathname]);

  if (!usuario) return null;

  const nombre = usuario.nombre;
  const correo = usuario.correo;

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── Hero ─────────────────────────────────────────── */}
      <div className="relative bg-gradient-to-br from-[#0056b3] via-[#1a7fd4] to-[#29a8e0] overflow-hidden"
        style={{ minHeight: '220px' }}>

        {/* Burbujas / formas decorativas fondo */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
          {/* Círculos grandes */}
          <div className="absolute w-48 h-48 rounded-3xl bg-white/10 -top-10 right-16 rotate-12" />
          <div className="absolute w-32 h-32 rounded-3xl bg-white/10 top-8 right-64 -rotate-6" />
          <div className="absolute w-24 h-24 rounded-3xl bg-white/10 -bottom-6 right-32 rotate-6" />
          <div className="absolute w-16 h-16 rounded-2xl bg-white/15 top-4 right-40 rotate-12" />
          <div className="absolute w-20 h-20 rounded-3xl bg-[#1a7fd4]/40 bottom-4 right-96" />
          {/* Círculos pequeños flotantes */}
          <div className="absolute w-8 h-8 rounded-full bg-white/20 top-6 right-80" />
          <div className="absolute w-5 h-5 rounded-full bg-white/25 bottom-8 right-56" />
          <div className="absolute w-6 h-6 rounded-full bg-white/15 top-16 right-24" />
          <div className="absolute w-10 h-10 rounded-full bg-[#29a8e0]/50 bottom-2 right-72" />
        </div>

        <div className="relative max-w-5xl mx-auto px-6 sm:px-8 lg:px-10 py-12 sm:py-16">
          <div className="flex items-center gap-5">
            {/* Avatar */}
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

            {/* Tarjeta */}
            <div className="flex flex-col items-center gap-2 sm:pr-6 pb-4 sm:pb-0">
              <p className="text-sm font-semibold text-gray-700 self-start">{nombre}</p>
              <p className="text-xs text-gray-400 self-start">{correo}</p>
              {/* Tarjeta visual */}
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
                onClick={() => { setTab(id); navigate(href); }}
                className={`px-4 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors min-h-[44px]
                  ${tab === id
                    ? 'border-red-500 text-red-500'
                    : 'border-transparent text-gray-500 hover:text-gray-800'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* ════════════════════════════════════════════════
            TAB: MIS BENEFICIOS
        ════════════════════════════════════════════════ */}
        {tab === 'beneficios' && (
          <div className="space-y-8 animate-fade-in">
            <section>
              <h2 className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-3">
                <Ticket size={16} className="text-blue-600" />
                Entradas
              </h2>
              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="text-left px-4 py-3 text-xs font-bold text-gray-400 uppercase">Entradas</th>
                      <th className="text-left px-4 py-3 text-xs font-bold text-gray-400 uppercase hidden md:table-cell">Precio Especial</th>
                      <th className="text-left px-4 py-3 text-xs font-bold text-gray-400 uppercase hidden lg:table-cell">Promo activa</th>
                      <th className="text-center px-4 py-3 text-xs font-bold text-gray-400 uppercase">Cantidad</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ENTRADAS_DEMO.map((e, i) => (
                      <tr key={i} className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-4">
                          <div className="flex flex-col gap-1">
                            <span className={`inline-block w-fit text-[10px] font-bold px-2 py-0.5 rounded-full ${e.tagColor}`}>
                              {e.tag}
                            </span>
                            <span className="text-sm font-medium text-gray-700">{e.nombre}</span>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-xs text-gray-500 hidden md:table-cell">{e.detalle}</td>
                        <td className="px-4 py-4 hidden lg:table-cell">
                          <span className="text-xs text-gray-400 italic">— Aplica con código socio</span>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <span className="inline-flex items-center justify-center w-8 h-8 rounded-full
                            bg-blue-50 text-blue-700 font-extrabold text-sm border border-blue-100">
                            {e.cantidad}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Banner Socio+ */}
            <div className="bg-gradient-to-r from-[#0056b3] to-[#4da6ff] rounded-2xl p-6 relative overflow-hidden">
              <div className="absolute right-0 top-0 bottom-0 w-1/2 flex items-center justify-end pr-6" aria-hidden="true">
                <div className="flex flex-col gap-1 items-end">
                  {[['#f59e0b','Mucho más'],['#3b82f6','Productos Financieros'],
                    ['#06b6d4','Educación'],['#ef4444','Alimentos'],['#1d4ed8','Entretenimiento']
                  ].map(([bg, cat], i) => (
                    <span key={i} className="text-white text-xs font-bold px-3 py-1 rounded-l-full"
                      style={{ background: bg }}>{cat}</span>
                  ))}
                </div>
              </div>
              <div className="relative z-10 flex flex-col gap-3 max-w-xs">
                <div className="flex items-center gap-2">
                  <Sparkles size={18} className="text-white" />
                  <span className="text-white text-xl font-black">socio+</span>
                </div>
                <p className="text-white/90 text-sm">¡Ahora con más beneficios pensados en ti!</p>
                <button className="inline-flex items-center gap-2 bg-white text-blue-700 font-bold text-sm
                  px-4 py-2 rounded-lg hover:bg-white/90 transition-colors w-fit">
                  Explorar Beneficios <ArrowUpRight size={14} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════
            TAB: MIS COMPRAS
        ════════════════════════════════════════════════ */}
        {tab === 'compras' && (
          <div className="animate-fade-in">
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="text-left px-4 py-3 text-xs font-bold text-gray-400 uppercase">Fecha</th>
                    <th className="text-left px-4 py-3 text-xs font-bold text-gray-400 uppercase">Tipo</th>
                    <th className="text-left px-4 py-3 text-xs font-bold text-gray-400 uppercase hidden sm:table-cell">Descripción</th>
                    <th className="text-left px-4 py-3 text-xs font-bold text-gray-400 uppercase hidden lg:table-cell">Cine / Punto</th>
                    <th className="text-right px-4 py-3 text-xs font-bold text-gray-400 uppercase">Total</th>
                    <th className="text-center px-4 py-3 text-xs font-bold text-gray-400 uppercase">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    {
                      fecha: '06/07/2025',
                      tipo: 'Entradas', tipoColor: 'bg-blue-100 text-blue-700',
                      desc: 'Horizonte Oscuro · 2D · 2 entradas',
                      lugar: 'CP San Miguel',
                      total: 'S/ 50.00',
                      estado: 'Completado', estadoColor: 'bg-green-100 text-green-700',
                    },
                    {
                      fecha: '05/07/2025',
                      tipo: 'Dulcería', tipoColor: 'bg-orange-100 text-orange-700',
                      desc: 'Combo Grande + 2 Chocobares + Agua',
                      lugar: 'CP San Miguel',
                      total: 'S/ 38.50',
                      estado: 'Completado', estadoColor: 'bg-green-100 text-green-700',
                    },
                    {
                      fecha: '01/07/2025',
                      tipo: 'Entradas', tipoColor: 'bg-blue-100 text-blue-700',
                      desc: 'Dragones del Sur · IMAX · 1 entrada',
                      lugar: 'CP Primavera',
                      total: 'S/ 42.00',
                      estado: 'Completado', estadoColor: 'bg-green-100 text-green-700',
                    },
                    {
                      fecha: '28/06/2025',
                      tipo: 'Promoción', tipoColor: 'bg-purple-100 text-purple-700',
                      desc: 'PROMO2X1 — 2 entradas 2D Martes',
                      lugar: 'CP Primavera',
                      total: 'S/ 25.00',
                      estado: 'Completado', estadoColor: 'bg-green-100 text-green-700',
                    },
                    {
                      fecha: '25/06/2025',
                      tipo: 'Dulcería', tipoColor: 'bg-orange-100 text-orange-700',
                      desc: 'Combo Familiar XL + 4 Palomitas medianas',
                      lugar: 'CP San Miguel',
                      total: 'S/ 55.00',
                      estado: 'Completado', estadoColor: 'bg-green-100 text-green-700',
                    },
                    {
                      fecha: '20/06/2025',
                      tipo: 'Promoción', tipoColor: 'bg-purple-100 text-purple-700',
                      desc: 'DESC20 — Descuento 20% entrada IMAX',
                      lugar: 'CP Arequipa',
                      total: 'S/ 33.60',
                      estado: 'Completado', estadoColor: 'bg-green-100 text-green-700',
                    },
                    {
                      fecha: '18/06/2025',
                      tipo: 'Entradas', tipoColor: 'bg-blue-100 text-blue-700',
                      desc: 'Tormenta Digital · Subtitulada · 2 entradas',
                      lugar: 'CP Callao',
                      total: 'S/ 64.00',
                      estado: 'Reembolsado', estadoColor: 'bg-amber-100 text-amber-700',
                    },
                    {
                      fecha: '10/06/2025',
                      tipo: 'Entradas', tipoColor: 'bg-blue-100 text-blue-700',
                      desc: 'Amor en Pausa · Español · 2 entradas',
                      lugar: 'CP Primavera',
                      total: 'S/ 50.00',
                      estado: 'Completado', estadoColor: 'bg-green-100 text-green-700',
                    },
                  ].map((c, i) => (
                    <tr key={i} className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{c.fecha}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${c.tipoColor}`}>
                          {c.tipo}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700 hidden sm:table-cell">{c.desc}</td>
                      <td className="px-4 py-3 text-xs text-gray-500 hidden lg:table-cell">{c.lugar}</td>
                      <td className="px-4 py-3 text-sm font-bold text-gray-800 text-right whitespace-nowrap">{c.total}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${c.estadoColor}`}>
                          {c.estado}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Resumen rápido por tipo */}
            <div className="mt-4 grid grid-cols-3 gap-3">
              {[
                { tipo: 'Entradas',   color: 'bg-blue-50   border-blue-200',   texto: 'text-blue-700',   total: 'S/ 206.00', cant: 4 },
                { tipo: 'Dulcería',   color: 'bg-orange-50 border-orange-200', texto: 'text-orange-700', total: 'S/ 93.50',  cant: 2 },
                { tipo: 'Promociones',color: 'bg-purple-50 border-purple-200', texto: 'text-purple-700', total: 'S/ 58.60',  cant: 2 },
              ].map(({ tipo, color, texto, total, cant }) => (
                <div key={tipo} className={`border rounded-xl p-3 ${color}`}>
                  <p className={`text-xs font-bold ${texto}`}>{tipo}</p>
                  <p className="text-lg font-extrabold text-gray-800 mt-0.5">{total}</p>
                  <p className="text-xs text-gray-500">{cant} compra{cant !== 1 ? 's' : ''}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex justify-center">
              <Link
                to="/peliculas"
                className="inline-flex items-center gap-2 bg-[#0056b3] text-white font-bold text-sm
                  px-6 py-3 rounded-xl hover:bg-[#004494] transition-colors"
              >
                <Ticket size={16} />
                Ver películas en cartelera
              </Link>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════
            TAB: MIS DATOS
        ════════════════════════════════════════════════ */}
        {tab === 'datos' && (
          <div className="space-y-10 animate-fade-in">

            {/* ── Datos de Socio Cineplanet ────────────── */}
            <section>
              <h2 className="text-xl font-bold text-[#0056b3] mb-6">Datos de Socio Cineplanet</h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-6 mb-6">
                <CampoDato label="Nombre Completo" valor={nombre} />
                <CampoDato label="Fecha de nacimiento" valor="—" />
                <CampoDato label="Tipo de documento" valor="DNI" />
                <CampoDato label="Género" valor="—" />
                <CampoDato label="Número de documento" valor="—" />
                <CampoDato label="Correo electrónico" valor={correo} />
              </div>

              <div className="border-t border-gray-200 pt-4">
                <button
                  onClick={() => setEditandoContacto(true)}
                  className="inline-flex items-center gap-2 bg-[#0056b3] text-white font-bold text-sm
                    px-6 py-2.5 rounded-lg hover:bg-[#004494] transition-colors"
                >
                  <Edit3 size={15} />
                  Editar
                </button>
              </div>
            </section>

            <div className="border-t border-gray-200" />

            {/* ── Datos de Contacto ────────────────────── */}
            <section>
              <h2 className="text-xl font-bold text-[#0056b3] mb-6">Datos de Contacto</h2>

              <div className="space-y-4 max-w-2xl">
                {/* Fila 1 */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-gray-400">Teléfono de contacto</label>
                    <input
                      type="tel"
                      value={telefono}
                      onChange={(e) => setTelefono(e.target.value.replace(/\D/g,'').slice(0,9))}
                      placeholder="9XXXXXXXX"
                      maxLength={9}
                      className="border-b border-gray-300 pb-1 text-sm text-gray-700 focus:outline-none
                        focus:border-blue-500 bg-transparent"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-gray-400">Dirección</label>
                    <input
                      type="text"
                      value={direccion}
                      onChange={(e) => setDireccion(e.target.value)}
                      placeholder="Dirección"
                      className="border-b border-gray-300 pb-1 text-sm text-gray-700 focus:outline-none
                        focus:border-blue-500 bg-transparent"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-gray-400">Estado civil</label>
                    <select className="border-b border-gray-300 pb-1 text-sm text-gray-500 focus:outline-none
                      focus:border-blue-500 bg-transparent">
                      <option value="">Estado civil</option>
                      <option>Soltero/a</option>
                      <option>Casado/a</option>
                      <option>Conviviente</option>
                      <option>Divorciado/a</option>
                      <option>Viudo/a</option>
                    </select>
                  </div>
                </div>

                {/* Fila 2 */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-gray-400">Departamento</label>
                    <select className="border-b border-gray-300 pb-1 text-sm text-gray-500 focus:outline-none
                      focus:border-blue-500 bg-transparent">
                      <option value="">Departamento</option>
                      {['Lima','Arequipa','Cusco','La Libertad','Piura','Callao','Lambayeque','Ancash',
                        'Junín','Ica','Loreto','Puno','San Martín'].map(d => (
                        <option key={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-gray-400">Provincia</label>
                    <select className="border-b border-gray-300 pb-1 text-sm text-gray-500 focus:outline-none
                      focus:border-blue-500 bg-transparent">
                      <option value="">Provincia</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-gray-400">Distrito</label>
                    <select className="border-b border-gray-300 pb-1 text-sm text-gray-500 focus:outline-none
                      focus:border-blue-500 bg-transparent">
                      <option value="">Distrito</option>
                    </select>
                  </div>
                </div>

                {/* Fila 3 */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1 sm:col-span-1">
                    <label className="text-xs text-gray-400">La Cineplanet favorita</label>
                    <select className="border-b border-gray-300 pb-1 text-sm text-gray-500 focus:outline-none
                      focus:border-blue-500 bg-transparent">
                      <option value="">Selecciona tu cine</option>
                      {['San Miguel','Primavera','Callao','Real Plaza Arequipa',
                        'Cusco','Real Plaza Trujillo','Real Plaza Piura','Chiclayo'].map(s => (
                        <option key={s}>Cineplanet {s}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <label className="text-xs text-gray-400">Campo Opcional</label>
                    <input type="text" placeholder="Campo Opcional"
                      className="border-b border-gray-300 pb-1 text-sm text-gray-700 focus:outline-none
                        focus:border-blue-500 bg-transparent" />
                  </div>
                </div>

                {/* Consentimiento */}
                <label className="flex items-start gap-2 cursor-pointer select-none mt-2">
                  <input
                    type="checkbox"
                    checked={acepta}
                    onChange={(e) => setAcepta(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-blue-600"
                  />
                  <span className="text-xs text-gray-500">
                    Acepto recibir promociones, descuentos y publicidad de Cineplanet
                    mediante el uso de datos personales brindados.
                  </span>
                </label>

                {/* Botón guardar */}
                <div className="pt-2">
                  <button className="inline-flex items-center gap-2 bg-gray-200 text-gray-400 font-bold text-sm
                    px-6 py-2.5 rounded-lg cursor-not-allowed" disabled>
                    <Save size={15} />
                    Guardar Datos
                  </button>
                </div>
              </div>
            </section>

            <div className="border-t border-gray-200" />

            {/* ── Cambiar Contraseña ───────────────────── */}
            <section className="pb-8">
              <h2 className="text-xl font-bold text-[#0056b3] mb-6">Cambiar Contraseña</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
                {/* Nueva contraseña */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-400">Nueva contraseña</label>
                  <div className="relative">
                    <input
                      type={verNueva ? 'text' : 'password'}
                      value={nuevaPass}
                      onChange={(e) => setNuevaPass(e.target.value)}
                      placeholder="Nueva contraseña"
                      className="w-full border-b border-gray-300 pb-1 pr-8 text-sm text-gray-700
                        focus:outline-none focus:border-blue-500 bg-transparent"
                    />
                    <button type="button" onClick={() => setVerNueva(v => !v)}
                      className="absolute right-0 bottom-1.5 text-gray-400 hover:text-gray-600">
                      {verNueva ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                {/* Confirmar contraseña */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-400">Confirmar contraseña</label>
                  <div className="relative">
                    <input
                      type={verConfirma ? 'text' : 'password'}
                      value={confirmaPass}
                      onChange={(e) => setConfirmaPass(e.target.value)}
                      placeholder="Confirmar contraseña"
                      className="w-full border-b border-gray-300 pb-1 pr-8 text-sm text-gray-700
                        focus:outline-none focus:border-blue-500 bg-transparent"
                    />
                    <button type="button" onClick={() => setVerConfirma(v => !v)}
                      className="absolute right-0 bottom-1.5 text-gray-400 hover:text-gray-600">
                      {verConfirma ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <button
                  disabled={!nuevaPass || nuevaPass !== confirmaPass}
                  className={`inline-flex items-center gap-2 font-bold text-sm px-6 py-2.5 rounded-lg transition-colors
                    ${nuevaPass && nuevaPass === confirmaPass
                      ? 'bg-[#0056b3] text-white hover:bg-[#004494] cursor-pointer'
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
                >
                  <Save size={15} />
                  Guardar Contraseña
                </button>
                {nuevaPass && confirmaPass && nuevaPass !== confirmaPass && (
                  <p className="text-xs text-red-500 mt-2">Las contraseñas no coinciden.</p>
                )}
              </div>
            </section>

          </div>
        )}

        {/* ════════════════════════════════════════════════
            TAB: CONFIGURACIONES
        ════════════════════════════════════════════════ */}
        {tab === 'configuraciones' && (
          <TabConfiguraciones />
        )}

      </div>

      {/* ── Footer ───────────────────────────────────────── */}      <footer className="bg-[#0a1f44] text-white mt-16 py-10 px-4">
        <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-8 text-sm">
          <div>
            <p className="font-bold mb-3 text-white/80 uppercase text-xs tracking-wider">Acerca de Cineplanet</p>
            {['Nosotros','Trabaja en Cineplanet','Ventas Corporativas','Política de SST','Diversidad e Inclusión'].map(l => (
              <p key={l} className="text-white/50 hover:text-white cursor-pointer mb-1">{l}</p>
            ))}
          </div>
          <div>
            <p className="font-bold mb-3 text-white/80 uppercase text-xs tracking-wider">Sostenibilidad</p>
            {['Política de Sostenibilidad','Memoria de Gestión 2025'].map(l => (
              <p key={l} className="text-white/50 hover:text-white cursor-pointer mb-1">{l}</p>
            ))}
          </div>
          <div>
            <p className="font-bold mb-3 text-white/80 uppercase text-xs tracking-wider">Ayuda y Contacto</p>
            {['Centro de Ayuda','Contáctanos','Boleta Electrónica','Lista de productos permitidos'].map(l => (
              <p key={l} className="text-white/50 hover:text-white cursor-pointer mb-1">{l}</p>
            ))}
            <p className="text-white/40 text-xs mt-2">ayuda@cineplanet.com.pe</p>
          </div>
        </div>
        <div className="max-w-5xl mx-auto border-t border-white/10 mt-8 pt-6 flex flex-wrap gap-4 justify-between text-xs text-white/30">
          <span>© 2025 Cineplanet S.A. Todos los derechos reservados.</span>
          <div className="flex gap-4">
            {['Política de Privacidad','Condiciones de Uso','Términos','Reglas de Convivencia'].map(l => (
              <span key={l} className="hover:text-white/60 cursor-pointer">{l}</span>
            ))}
          </div>
        </div>
      </footer>

    </div>
  );
}
