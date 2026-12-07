// Layout del Cliente — Navbar con UserMenu integrado + Outlet
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../../components/layout/Navbar';
import ToastContainer from '../../components/ui/ToastContainer';

// Rutas que necesitan ancho completo (sin padding ni max-width)
const RUTAS_FULL_WIDTH = [
  '/cliente/mis-beneficios',
  '/cliente/mis-compras',
  '/cliente/configuraciones',
];

export default function ClienteLayout() {
  const location = useLocation();
  const esFullWidth = RUTAS_FULL_WIDTH.some(r => location.pathname.startsWith(r));

  return (
    <div className="min-h-screen bg-app-bg flex flex-col">
      <Navbar />
      {esFullWidth ? (
        // Sin restricción de ancho — la página maneja su propio layout
        <main className="flex-1 w-full">
          <Outlet />
        </main>
      ) : (
        // Layout normal con max-width para las demás páginas
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <Outlet />
        </main>
      )}
      <ToastContainer />
    </div>
  );
}
