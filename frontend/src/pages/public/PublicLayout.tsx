// ============================================================
// PublicLayout — envoltorio para páginas públicas con navbar
// igual al del LandingPage, reutilizable.
// ============================================================
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Search, User, HelpCircle, Facebook, Instagram, Twitter, Youtube, Mail } from 'lucide-react';
import LogoCineplanet from '../../components/layout/LogoCineplanet';
import DecorativeBanner from '../../components/layout/DecorativeBanner';
import UserMenu from '../../components/layout/UserMenu';
import { useAuth } from '../../context/AuthContext';

const NAV_LINKS = [
  { label: 'Películas',    to: '/peliculas' },
  { label: 'Cines',        to: '/cines' },
  { label: 'Promociones',  to: '/promociones' },
  { label: 'Socio',        to: '/socio' },
  { label: 'Dulcería',     to: '/dulceria' },
  { label: 'Corporativo',  to: '/corporativo' },
  { label: 'Blog',         to: '/blog' },
];

export default function PublicLayout() {
  const navigate = useNavigate();
  const { usuario } = useAuth();

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">

      {/* ── Navbar ── */}
      <header className="sticky top-0 z-50 bg-white shadow-sm border-b border-app-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-6">

            <button onClick={() => navigate('/')} className="flex-shrink-0">
              <LogoCineplanet size="md" />
            </button>

            <nav className="hidden lg:flex items-center gap-5 flex-1" aria-label="Navegación principal">
              {NAV_LINKS.map(({ label, to }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `text-sm font-semibold transition-colors whitespace-nowrap pb-0.5
                    ${isActive
                      ? 'text-primary border-b-2 border-primary'
                      : 'text-app-text hover:text-primary'
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))}
            </nav>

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
              <button
                className="w-9 h-9 flex items-center justify-center rounded-full
                  hover:bg-app-bg transition-colors text-app-muted hover:text-app-text"
                aria-label="Buscar"
              >
                <Search size={18} />
              </button>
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

      {/* ── Contenido de cada página ── */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* ── Footer ── */}
      <footer className="bg-primary-dark text-white/70 text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <LogoCineplanet dark size="md" />
              <p className="mt-3 text-white/40 text-xs leading-relaxed">
                Cineplex S.A. | RUC 20429683581<br />
                Todos los derechos reservados 2025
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
              <p className="text-white font-bold mb-3 text-xs uppercase tracking-widest">Acerca de Cineplanet</p>
              <ul className="space-y-2">
                {['Nosotros', 'Trabaja en Cineplanet', 'Ventas Corporativas', 'Política de SST',
                  'Diversidad e Inclusión'].map((l) => (
                  <li key={l}><button className="hover:text-accent-yellow transition-colors text-xs">{l}</button></li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-white font-bold mb-3 text-xs uppercase tracking-widest">Sostenibilidad</p>
              <ul className="space-y-2">
                {['Política de Sostenibilidad', 'Memoria de Gestión 2025',
                  'Puntos de entrega RAEE', 'Solicitud de recolección RAEE'].map((l) => (
                  <li key={l}><button className="hover:text-accent-yellow transition-colors text-xs">{l}</button></li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-white font-bold mb-3 text-xs uppercase tracking-widest">Ayuda y contacto</p>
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
        <DecorativeBanner className="h-1.5" />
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
