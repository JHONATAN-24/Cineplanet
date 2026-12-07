// ============================================================
// Enrutador principal
// ============================================================
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import RutaProtegida from './RutaProtegida';
import { useAuth } from '../context/AuthContext';

// Landing pública
import LandingPage from '../pages/LandingPage';

// Auth
import LoginPage from '../pages/auth/LoginPage';

// FAQ pública (envuelta con layout propio)
import FaqPagePublica from '../pages/cliente/FaqPage';

// ── Páginas públicas ──────────────────────────────────────────
import PublicLayout      from '../pages/public/PublicLayout';
import PeliculasPage     from '../pages/public/PeliculasPage';
import FuncionesPage     from '../pages/public/FuncionesPage';
import ButacasPage       from '../pages/public/ButacasPage';
import PagoPage          from '../pages/public/PagoPage';
import CinesPage         from '../pages/public/CinesPage';
import PromocionesPage   from '../pages/public/PromocionesPage';
import SocioPage         from '../pages/public/SocioPage';
import DulceriaPage      from '../pages/public/DulceriaPage';

// ── Envoltorio para /ayuda ────────────────────────────────────
function PaginaAyudaPublica() {
  return (
    <div className="min-h-screen bg-app-bg flex flex-col">
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-primary font-bold text-sm
            hover:text-primary-dark transition-colors mb-4"
        >
          <ArrowLeft size={16} />
          Volver al inicio
        </Link>
        <FaqPagePublica />
      </main>
    </div>
  );
}

// ── Cliente ──────────────────────────────────────────────────
import ClienteLayout        from '../pages/cliente/ClienteLayout';
import ClienteDashboard     from '../pages/cliente/ClienteDashboard';
import NuevoTicketPage      from '../pages/cliente/NuevoTicketPage';
import MisTicketsPage       from '../pages/cliente/MisTicketsPage';
import DetalleTicketClientePage from '../pages/cliente/DetalleTicketClientePage';
import FaqPage              from '../pages/cliente/FaqPage';
import MiPerfilPage         from '../pages/cliente/MiPerfilPage';
import LibroReclamacionesPage   from '../pages/cliente/LibroReclamacionesPage';
import MisReclamacionesPage     from '../pages/cliente/MisReclamacionesPage';
import DetalleReclamoClientePage from '../pages/cliente/DetalleReclamoClientePage';
import MisBeneficios             from '../pages/cliente/MisBeneficios';
import MisEntradas               from '../pages/cliente/MisEntradas';
import MisReportes               from '../pages/cliente/MisReportes';

// ── Responsable de sede ───────────────────────────────────────
import SedeLayout           from '../pages/sede/SedeLayout';
import MiSedePage           from '../pages/sede/MiSedePage';
import PersonalPage         from '../pages/sede/PersonalPage';
import ReclamosPage         from '../pages/sede/ReclamosPage';
import DetalleReclamoSedePage from '../pages/sede/DetalleReclamoSedePage';

// ── Admin ─────────────────────────────────────────
import AdminLayout          from '../pages/admin/AdminLayout';
import DashboardPage        from '../pages/admin/DashboardPage';
import SedesPage            from '../pages/admin/SedesPage';
import ReclamosGlobalPage   from '../pages/admin/ReclamosGlobalPage';
import UsuariosPage         from '../pages/admin/UsuariosPage';

// ── Empleado (Boletería / POS) ─────────────────────────────────
import EmpleadoLayout       from '../pages/empleado/EmpleadoLayout';
import EmpleadoInicio       from '../pages/empleado/InicioPage';
import CartelerapPage       from '../pages/empleado/CartelerapPage';
import PosPage              from '../pages/empleado/PosPage';
import CanjePage            from '../pages/empleado/CanjePage';
import DevolucionesPage     from '../pages/empleado/DevolucionesPage';
import CajaPage             from '../pages/empleado/CajaPage';
import MisVentasPage        from '../pages/empleado/MisVentasPage';

export default function AppRouter() {
  const { sesion, cargando } = useAuth();
  if (cargando) return null;

  /** Ruta a la que va un usuario ya autenticado cuando accede a /login */
  const rutaAutenticado = (): string => {
    if (!sesion) return '/';
    if (sesion.usuario.rol === 'cliente')          return '/';
    if (sesion.usuario.rol === 'responsable_sede') return '/sede';
    if (sesion.usuario.rol === 'empleado')         return '/empleado';
    return '/admin';
  };

  return (
    <Routes>
      {/* Landing pública — punto de entrada por defecto */}
      <Route path="/" element={<LandingPage />} />

      {/* Centro de Ayuda — FAQ pública, no requiere autenticación */}
      <Route path="/ayuda" element={<PaginaAyudaPublica />} />

      {/* ── Páginas públicas con navbar compartido ──────────── */}
      <Route element={<PublicLayout />}>
        <Route path="/peliculas"                                        element={<PeliculasPage />} />
        <Route path="/peliculas/:id/funciones"                          element={<FuncionesPage />} />
        <Route path="/peliculas/:id/funciones/:funcId/butacas"          element={<ButacasPage />} />
        <Route path="/peliculas/:id/funciones/:funcId/pago"             element={<PagoPage />} />
        <Route path="/cines"       element={<CinesPage />} />
        <Route path="/promociones" element={<PromocionesPage />} />
        <Route path="/socio"       element={<SocioPage />} />
        <Route path="/dulceria"    element={<DulceriaPage />} />
      </Route>

      {/* Si ya está autenticado y va a /login, redirigir a su panel */}
      <Route
        path="/login"
        element={sesion ? <Navigate to={rutaAutenticado()} replace /> : <LoginPage />}
      />

      {/* ── Cliente ─────────────────────────────────────── */}
      <Route path="/cliente"
        element={<RutaProtegida roles={['cliente']}><ClienteLayout /></RutaProtegida>}>
        <Route index                        element={<ClienteDashboard />} />
        <Route path="nuevo-ticket"          element={<NuevoTicketPage />} />
        <Route path="mis-tickets"           element={<MisTicketsPage />} />
        <Route path="mis-tickets/:id"       element={<DetalleTicketClientePage />} />
        <Route path="faq"                   element={<FaqPage />} />
        <Route path="perfil"                element={<MiPerfilPage />} />
        <Route path="libro-reclamaciones"   element={<LibroReclamacionesPage />} />
        <Route path="mis-reclamaciones"     element={<MisReclamacionesPage />} />
        <Route path="mis-reclamaciones/:id" element={<DetalleReclamoClientePage />} />
        <Route path="mis-beneficios"        element={<MisBeneficios />} />
        <Route path="mis-compras"           element={<MisBeneficios />} />
        <Route path="mis-entradas"          element={<MisEntradas />} />
        <Route path="mis-datos"             element={<MisBeneficios />} />
        <Route path="configuraciones"       element={<MisBeneficios />} />
        <Route path="mis-reportes"          element={<MisReportes />} />
      </Route>

      {/* ── Responsable de sede ──────────────────────────── */}
      <Route path="/sede"
        element={<RutaProtegida roles={['responsable_sede']}><SedeLayout /></RutaProtegida>}>
        <Route index               element={<MiSedePage />} />
        <Route path="personal"     element={<PersonalPage />} />
        <Route path="reclamos"     element={<ReclamosPage />} />
        <Route path="reclamos/:id" element={<DetalleReclamoSedePage />} />
        <Route path="perfil"       element={<MiPerfilPage />} />
      </Route>

      {/* ── Admin ─────────────────────────────────────────── */}
      <Route path="/admin"
        element={<RutaProtegida roles={['administrador']}><AdminLayout /></RutaProtegida>}>
        <Route index               element={<DashboardPage />} />
        <Route path="sedes"        element={<SedesPage />} />
        <Route path="reclamos"     element={<ReclamosGlobalPage />} />
        <Route path="usuarios"     element={<UsuariosPage />} />
        <Route path="perfil"       element={<MiPerfilPage />} />
      </Route>

      {/* ── Empleado (Boletería / POS) ────────────────────── */}
      <Route path="/empleado"
        element={<RutaProtegida roles={['empleado']}><EmpleadoLayout /></RutaProtegida>}>
        <Route index                 element={<EmpleadoInicio />} />
        <Route path="cartelera"      element={<CartelerapPage />} />
        <Route path="pos"            element={<PosPage />} />
        <Route path="canje"          element={<CanjePage />} />
        <Route path="devoluciones"   element={<DevolucionesPage />} />
        <Route path="caja"           element={<CajaPage />} />
        <Route path="ventas"         element={<MisVentasPage />} />
        <Route path="perfil"         element={<MiPerfilPage />} />
      </Route>

      {/* 404 */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
