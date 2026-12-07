// ============================================================
// LandingPage — página pública de presentación de Cineplanet
// Ruta: /   (no requiere autenticación)
// ============================================================
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, MapPin, Film, ChevronDown, Star, Ticket,
  Gift, Smartphone, ChevronRight, Facebook, Instagram,
  Twitter, Youtube, Mail, User, HelpCircle, Lock,
} from 'lucide-react';
import LogoCineplanet from '../components/layout/LogoCineplanet';
import DecorativeBanner from '../components/layout/DecorativeBanner';
import UserMenu from '../components/layout/UserMenu';
import { useAuth } from '../context/AuthContext';

// ── Datos estáticos ───────────────────────────────────────────

const PELICULAS_CARTELERA = [
  { titulo: 'Clayface',                      genero: 'Acción / DC',       estreno: true,  color: '#CB2054' },
  { titulo: 'Spider-Man: Un Nuevo Día',      genero: 'Acción / Marvel',   estreno: true,  color: '#204D8A' },
  { titulo: 'Godzilla Minus Zero',           genero: 'Ciencia ficción',   estreno: false, color: '#1F3359' },
  { titulo: 'La Nueva Focker',               genero: 'Comedia',           estreno: true,  color: '#DE9430' },
  { titulo: 'Ramayana: El nacimiento…',      genero: 'Animación',         estreno: false, color: '#30A67D' },
  { titulo: 'Los Juegos del Hambre: Amanecer', genero: 'Acción',          estreno: true,  color: '#7E2582' },
  { titulo: 'ONE PIECE Doble Aventura',      genero: 'Animación / Anime', estreno: false, color: '#15A9B8' },
  { titulo: 'Forrest Gump [1994]',           genero: 'Drama / Clásico',   estreno: false, color: '#D1592B' },
];

const CIUDADES = [
  'Lima', 'Arequipa', 'Trujillo', 'Chiclayo', 'Cusco',
  'Piura', 'Huancayo', 'Tacna', 'Pucallpa', 'Juliaca',
];

const CINES = [
  'CP San Miguel', 'CP La Molina', 'CP Norte', 'CP Primavera',
  'CP San Borja', 'CP El Polo', 'CP Risso', 'CP Pro',
  'CP Salaverry', 'CP Arequipa Real Plaza',
];

const DIAS = ['Hoy Dom 6', 'Mañana Lun 7', 'Martes 8', 'Miércoles 9'];

const BENEFICIOS_SOCIO = [
  { icono: Ticket,     titulo: 'Entradas 2×1',       descripcion: 'Todos los martes con tu tarjeta Socio.' },
  { icono: Gift,       titulo: 'Dulcería exclusiva',  descripcion: 'Descuentos en combos solo para Socios.' },
  { icono: Star,       titulo: 'Preventas',           descripcion: 'Acceso anticipado a los grandes estrenos.' },
  { icono: Smartphone, titulo: 'App Cineplanet',      descripcion: 'Compra fácil y rápido desde tu celular.' },
];

const ACCENT_COLORS = [
  '#B5127F', '#CB2054', '#D1592B', '#DE9430',
  '#FAE93F', '#9CC450', '#30A67D', '#15A9B8',
];

// ── Selector con chevron ──────────────────────────────────────
interface SelectorProps {
  icono: React.ReactNode;
  placeholder: string;
  opciones: string[];
  valor: string;
  onChange: (v: string) => void;
}

function Selector({ icono, placeholder, opciones, valor, onChange }: SelectorProps) {
  return (
    <div className="relative flex-1 min-w-[160px]">
      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-primary pointer-events-none">
        {icono}
      </div>
      <select
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none pl-9 pr-8 py-3 rounded-xl border-2 border-app-border
          bg-white text-sm text-app-text focus:outline-none focus:border-primary
          focus:ring-2 focus:ring-primary/20 transition-colors cursor-pointer"
      >
        <option value="">{placeholder}</option>
        {opciones.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-app-muted pointer-events-none" />
    </div>
  );
}

// ── Tarjeta de película ───────────────────────────────────────
type PeliculaItem = {
  titulo: string;
  genero: string;
  estreno: boolean;
  color: string;
};

interface TarjetaPeliculaProps extends PeliculaItem {
  puedeComprar: boolean;
  onComprar: () => void;
}

function TarjetaPelicula({ titulo, genero, estreno, color, puedeComprar, onComprar }: TarjetaPeliculaProps) {
  return (
    <div className="group flex-shrink-0 w-40 sm:w-44 cursor-pointer" onClick={onComprar}>
      {/* Póster simulado */}
      <div
        className="w-full h-56 sm:h-60 rounded-2xl mb-2.5 relative overflow-hidden
          shadow-md group-hover:shadow-xl transition-shadow duration-300"
        style={{ backgroundColor: color }}
      >
        {/* Degradé interno */}
        <div className="absolute inset-0"
          style={{ background: `linear-gradient(160deg, ${color}99 0%, ${color} 100%)` }} />
        {/* Icono central */}
        <div className="absolute inset-0 flex items-center justify-center opacity-20">
          <Film size={56} color="white" />
        </div>
        {/* Badge estreno */}
        {estreno && (
          <span className="absolute top-2 left-2 bg-accent-yellow text-primary-dark
            text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wide shadow">
            Estreno
          </span>
        )}
        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300
          flex items-end justify-center pb-4 opacity-0 group-hover:opacity-100">
          {puedeComprar ? (
            <span className="bg-white text-primary text-xs font-bold px-3 py-1.5 rounded-full shadow">
              Comprar entrada
            </span>
          ) : (
            <span className="bg-white/90 text-app-muted text-xs font-bold px-3 py-1.5 rounded-full shadow flex items-center gap-1">
              <Lock size={11} />
              Ver detalles
            </span>
          )}
        </div>
      </div>
      <p className="text-xs font-bold text-app-text leading-tight line-clamp-2 group-hover:text-primary transition-colors">
        {titulo}
      </p>
      <p className="text-[11px] text-app-muted mt-0.5">{genero}</p>
    </div>
  );
}

// ── Componente principal ──────────────────────────────────────
export default function LandingPage() {
  const navigate = useNavigate();
  const { esCliente, usuario } = useAuth();
  const [pelicula, setPelicula] = useState('');
  const [ciudad,   setCiudad]   = useState('');
  const [cine,     setCine]     = useState('');
  const [dia,      setDia]      = useState('');

  // Modal de acceso restringido
  const [mostrarModalAcceso, setMostrarModalAcceso] = useState(false);

  const handleClickPelicula = () => {
    if (esCliente) {
      // Aquí irá la navegación real a la función/compra
      navigate('/login'); // placeholder hasta que exista la ruta de compra
    } else {
      setMostrarModalAcceso(true);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">

      {/* ══════════════════ NAVBAR ══════════════════ */}
      <header className="sticky top-0 z-50 bg-white shadow-sm border-b border-app-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-6">

            {/* Logo */}
            <LogoCineplanet size="md" />

            {/* Nav links — solo desktop */}
            <nav className="hidden lg:flex items-center gap-5 flex-1" aria-label="Navegación principal">
              {([
                { label: 'Películas',   to: '/peliculas' },
                { label: 'Cines',       to: '/cines' },
                { label: 'Promociones', to: '/promociones' },
                { label: 'Socio',       to: '/socio' },
                { label: 'Dulcería',    to: '/dulceria' },
                { label: 'Corporativo' },
                { label: 'Blog' },
              ] as { label: string; to?: string; href?: string }[]).map(({ label, to, href }) => {
                if (to) return (
                  <button
                    key={label}
                    onClick={() => navigate(to)}
                    className="text-app-text hover:text-primary text-sm font-semibold
                      transition-colors whitespace-nowrap"
                  >
                    {label}
                  </button>
                );
                if (href) return (
                  <a
                    key={label}
                    href={href}
                    className="text-app-text hover:text-primary text-sm font-semibold
                      transition-colors whitespace-nowrap"
                  >
                    {label}
                  </a>
                );
                return (
                  <span
                    key={label}
                    className="text-app-text/50 text-sm font-semibold whitespace-nowrap
                      cursor-not-allowed"
                    title="Página en construcción"
                  >
                    {label}
                  </span>
                );
              })}
            </nav>

            {/* Acciones */}
            <div className="flex items-center gap-2">
              {/* Si hay sesión activa: mostrar UserMenu; si no: botón Únete */}
              {usuario ? (
                <UserMenu variante="clara" />
              ) : (
                <button
                  onClick={() => navigate('/login?tab=registro')}
                  className="flex items-center gap-1.5 bg-accent-crimson hover:bg-red-700
                    text-white text-xs font-extrabold px-3 py-1.5 rounded-full
                    transition-colors shadow-sm"
                >
                  <User size={14} />
                  Únete
                </button>
              )}

              {/* Búsqueda */}
              <button
                className="w-9 h-9 flex items-center justify-center rounded-full
                  hover:bg-app-bg transition-colors text-app-muted hover:text-app-text"
                aria-label="Buscar"
              >
                <Search size={18} />
              </button>

              {/* Ayuda — botón rojo con ícono ? — FAQ pública */}
              <button
                onClick={() => navigate('/ayuda')}
                className="flex items-center gap-1.5 bg-accent-crimson hover:bg-red-700
                  text-white text-xs font-extrabold px-3 py-1.5 rounded-full
                  transition-colors shadow-sm"
                aria-label="Ayuda"
              >
                <HelpCircle size={14} />
                Ayuda
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Modal de acceso restringido */}
      {mostrarModalAcceso && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-titulo"
          onClick={() => setMostrarModalAcceso(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 flex flex-col items-center gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
              <Lock size={28} className="text-primary" />
            </div>
            <div className="text-center">
              <h3 id="modal-titulo" className="text-lg font-extrabold text-app-text mb-1">
                Regístrate para comprar
              </h3>
              <p className="text-sm text-app-muted leading-relaxed">
                Solo los clientes registrados pueden seleccionar una película y comprar entradas.
                Puedes seguir navegando y ver detalles sin cuenta.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 w-full">
              <button
                onClick={() => { setMostrarModalAcceso(false); navigate('/login?tab=registro'); }}
                className="flex-1 bg-primary hover:bg-primary-dark text-white font-bold
                  text-sm px-4 py-2.5 rounded-xl transition-colors"
              >
                Crear cuenta
              </button>
              <button
                onClick={() => { setMostrarModalAcceso(false); navigate('/login'); }}
                className="flex-1 border-2 border-primary text-primary font-bold
                  text-sm px-4 py-2.5 rounded-xl hover:bg-primary/5 transition-colors"
              >
                Iniciar sesión
              </button>
            </div>
            <button
              onClick={() => setMostrarModalAcceso(false)}
              className="text-xs text-app-muted hover:text-app-text transition-colors"
            >
              Continuar solo viendo
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════ HERO ══════════════════ */}
      <section
        className="relative bg-primary-dark overflow-hidden"
        style={{ minHeight: '420px' }}
      >
        {/* Fondo con rombos decorativos */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          {Array.from({ length: 5 }).map((_, r) =>
            Array.from({ length: 6 }).map((_, c) => (
              <div
                key={`${r}-${c}`}
                className="absolute rounded-2xl opacity-[0.08]"
                style={{
                  width: 110, height: 110,
                  left: c * 170 - 50, top: r * 120 - 30,
                  backgroundColor: ACCENT_COLORS[(r + c) % ACCENT_COLORS.length],
                  transform: 'skewX(-12deg)',
                }}
              />
            ))
          )}
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="text-center mb-10">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white leading-tight mb-3">
              Lo mejor del cine<br />
              <span className="text-accent-yellow">y entretenimiento</span>
            </h1>
            <p className="text-white/60 text-base sm:text-lg">
              Encuentra tu película favorita y compra tus entradas en segundos.
            </p>
          </div>

          {/* Buscador */}
          <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-2xl p-4 sm:p-5">
            <div className="flex flex-wrap gap-3">
              <Selector
                icono={<Film size={16} />}
                placeholder="¿Qué quieres ver?"
                opciones={PELICULAS_CARTELERA.map((p) => p.titulo)}
                valor={pelicula}
                onChange={setPelicula}
              />
              <Selector
                icono={<MapPin size={16} />}
                placeholder="¿Dónde estás?"
                opciones={CIUDADES}
                valor={ciudad}
                onChange={setCiudad}
              />
              <Selector
                icono={<Film size={16} />}
                placeholder="Elige tu Cineplanet"
                opciones={CINES}
                valor={cine}
                onChange={setCine}
              />
              <Selector
                icono={<Search size={16} />}
                placeholder="Elige un día"
                opciones={DIAS}
                valor={dia}
                onChange={setDia}
              />
              <button
                className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white
                  font-bold text-sm px-6 py-3 rounded-xl transition-colors shadow-sm
                  whitespace-nowrap flex-shrink-0"
              >
                <Search size={16} />
                Filtrar
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════ CARTELERA ══════════════════ */}
      <section id="peliculas" className="bg-app-bg py-12 sm:py-16 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* Encabezado con tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-app-text">Películas</h2>
            <div className="flex gap-1 bg-white rounded-xl border border-app-border p-1 shadow-sm w-fit">
              {['En cartelera', 'Preventa', 'Próximos estrenos'].map((tab, i) => (
                <button
                  key={tab}
                  className={`px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all
                    ${i === 0
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-app-muted hover:text-app-text hover:bg-app-bg'
                    }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {/* Scroll horizontal de tarjetas */}
          <div className="flex gap-4 overflow-x-auto pb-4 -mx-4 px-4 sm:-mx-6 sm:px-6
            scrollbar-thin scrollbar-thumb-app-border">
            {PELICULAS_CARTELERA.map((peli) => (
              <TarjetaPelicula
                key={peli.titulo}
                {...peli}
                puedeComprar={esCliente}
                onComprar={handleClickPelicula}
              />
            ))}
          </div>

          {/* Ver más */}
          <div className="text-center mt-8">
            <button className="inline-flex items-center gap-2 text-primary font-bold
              hover:text-primary-dark transition-colors text-sm border-2 border-primary
              hover:border-primary-dark px-6 py-2.5 rounded-xl">
              Ver más películas
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════ BANNER SOCIO ══════════════════ */}
      <section id="socio" className="bg-primary-dark relative overflow-hidden py-14 sm:py-20 scroll-mt-16">
        {/* Fondo decorativo */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          {ACCENT_COLORS.map((color, i) => (
            <div
              key={i}
              className="absolute rounded-full opacity-10"
              style={{
                width: 200, height: 200,
                left: `${i * 13}%`, top: i % 2 === 0 ? '-20%' : '60%',
                backgroundColor: color,
              }}
            />
          ))}
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <span className="inline-block bg-accent-yellow text-primary-dark text-xs font-extrabold
            px-3 py-1 rounded-full uppercase tracking-widest mb-4">
            Socio Cineplanet
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white mb-3">
            ¿Preparado para vivir una experiencia<br className="hidden sm:block" />
            <span className="text-accent-yellow"> de cine única?</span>
          </h2>
          <p className="text-white/60 text-base mb-10 max-w-xl mx-auto">
            ¡Ser Socio Cineplanet tiene beneficios dentro y fuera del cine!
          </p>

          {/* Beneficios */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-10">
            {BENEFICIOS_SOCIO.map(({ icono: Icono, titulo, descripcion }) => (
              <div
                key={titulo}
                className="bg-white/5 hover:bg-white/10 border border-white/10
                  rounded-2xl p-5 text-left transition-colors group"
              >
                <div className="w-10 h-10 rounded-xl bg-accent-yellow/20 flex items-center
                  justify-center mb-3 group-hover:bg-accent-yellow/30 transition-colors">
                  <Icono size={20} className="text-accent-yellow" />
                </div>
                <p className="text-white font-bold text-sm mb-1">{titulo}</p>
                <p className="text-white/50 text-xs leading-relaxed">{descripcion}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => navigate('/login?tab=registro')}
              className="inline-flex items-center justify-center gap-2 bg-accent-yellow
                hover:bg-yellow-400 text-primary-dark font-extrabold px-8 py-3.5
                rounded-xl transition-colors shadow-lg text-sm"
            >
              Únete ahora
              <ChevronRight size={18} />
            </button>
            <button
              className="inline-flex items-center justify-center gap-2 border-2
                border-white/30 hover:border-white text-white font-bold px-8 py-3.5
                rounded-xl transition-colors text-sm"
            >
              Explorar Socio+
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════ PORTAL DE SERVICIOS CTA ══════════════════ */}
      <section className="bg-white py-12 sm:py-14 border-y border-app-border">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary
            text-xs font-bold px-3 py-1.5 rounded-full mb-4">
            <Ticket size={14} />
            Mesa de Servicios
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-app-text mb-3">
            ¿Tuviste un problema con tu compra?
          </h2>
          <p className="text-app-muted text-base mb-6 max-w-lg mx-auto">
            Resuelve cobros no reflejados, entradas sin QR y devoluciones en menos de 15 minutos
            con nuestro portal de autoservicio.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => navigate('/login')}
              className="inline-flex items-center justify-center gap-2 bg-primary
                hover:bg-primary-dark text-white font-bold px-7 py-3 rounded-xl
                transition-colors shadow-sm text-sm"
            >
              Ir al portal de servicios
              <ChevronRight size={16} />
            </button>
            <button
              onClick={() => navigate('/login')}
              className="inline-flex items-center justify-center text-primary font-bold
                px-7 py-3 rounded-xl border-2 border-primary hover:bg-primary/5
                transition-colors text-sm"
            >
              Registrar reclamo
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════ FOOTER ══════════════════ */}
      <footer className="bg-primary-dark text-white/70 text-sm">

        {/* Links */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">

            <div>
              <LogoCineplanet dark size="md" />
              <p className="mt-3 text-white/40 text-xs leading-relaxed">
                Cineplex S.A. | RUC 20429683581<br />
                Todos los derechos reservados 2025
              </p>
              {/* Redes sociales */}
              <div className="flex gap-3 mt-4">
                {[Facebook, Instagram, Twitter, Youtube].map((Icon, i) => (
                  <button
                    key={i}
                    className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20
                      flex items-center justify-center transition-colors"
                    aria-label="Red social"
                  >
                    <Icon size={15} />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-white font-bold mb-3 text-xs uppercase tracking-widest">
                Acerca de Cineplanet
              </p>
              <ul className="space-y-2">
                {['Nosotros', 'Trabaja en Cineplanet', 'Ventas Corporativas', 'Política de SST',
                  'Diversidad e Inclusión'].map((l) => (
                  <li key={l}>
                    <button className="hover:text-accent-yellow transition-colors text-xs">{l}</button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-white font-bold mb-3 text-xs uppercase tracking-widest">
                Sostenibilidad
              </p>
              <ul className="space-y-2">
                {['Política de Sostenibilidad', 'Memoria de Gestión 2025',
                  'Puntos de entrega RAEE', 'Solicitud de recolección RAEE'].map((l) => (
                  <li key={l}>
                    <button className="hover:text-accent-yellow transition-colors text-xs">{l}</button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-white font-bold mb-3 text-xs uppercase tracking-widest">
                Ayuda y contacto
              </p>
              <ul className="space-y-2">
                {['Centro de Ayuda', 'Contáctanos', 'Boleta Electrónica',
                  'Lista de productos permitidos'].map((l) => (
                  <li key={l}>
                    <button
                      onClick={l === 'Centro de Ayuda' ? () => navigate('/ayuda') : undefined}
                      className="hover:text-accent-yellow transition-colors text-xs"
                    >
                      {l}
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex items-center gap-2 text-xs text-white/40">
                <Mail size={13} />
                <span>ayuda@cineplanet.com.pe</span>
              </div>
            </div>
          </div>
        </div>

        {/* Franja de colores */}
        <DecorativeBanner className="h-1.5" />

        {/* Sub-footer */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-wrap gap-3 justify-center sm:justify-between items-center text-xs text-white/30">
            <span>© 2025 Cineplex S.A. Todos los derechos reservados.</span>
            <div className="flex flex-wrap gap-4 justify-center">
              {['Protección de Datos', 'Condiciones de uso', 'Términos y condiciones', 'Reglas de Convivencia'].map((l) => (
                <button key={l} className="hover:text-white/60 transition-colors">{l}</button>
              ))}
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
