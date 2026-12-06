// ============================================================
// Layout del Empleado (Boletería / Taquilla)
// Mismo patrón que AdminLayout y SedeLayout — 100% aditivo
// ============================================================
import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../../components/layout/Sidebar';
import Topbar from '../../components/layout/Topbar';
import ToastContainer from '../../components/ui/ToastContainer';
import { LayoutProvider, useLayout } from '../../context/LayoutContext';

const TITULOS: Record<string, { titulo: string; sub: string }> = {
  '/empleado/cartelera':    { titulo: 'Cartelera y horarios',    sub: 'Películas y funciones de hoy' },
  '/empleado/pos':          { titulo: 'Punto de venta',          sub: 'Nueva venta de entradas' },
  '/empleado/canje':        { titulo: 'Canje de compras web',    sub: 'Validar y canjear códigos' },
  '/empleado/devoluciones': { titulo: 'Cambios y devoluciones',  sub: 'Anulaciones con PIN de supervisor' },
  '/empleado/caja':         { titulo: 'Caja',                    sub: 'Apertura, movimientos y cierre' },
  '/empleado/ventas':       { titulo: 'Mis ventas del turno',    sub: 'Resumen de operaciones' },
  '/empleado/perfil':       { titulo: 'Mi perfil',               sub: 'Datos de tu cuenta' },
  '/empleado':              { titulo: 'Inicio — Taquilla',       sub: 'Resumen del turno' },
};

function EmpleadoInner() {
  const [colapsado, setColapsado] = useState(false);
  const { abrirDrawer } = useLayout();
  const location = useLocation();

  const match = Object.entries(TITULOS)
    .sort((a, b) => b[0].length - a[0].length)
    .find(([k]) => location.pathname.startsWith(k));
  const { titulo, sub } = match?.[1] ?? { titulo: 'Taquilla', sub: '' };

  return (
    <div className="min-h-screen bg-app-bg flex">
      <Sidebar colapsado={colapsado} onToggleColapso={() => setColapsado(v => !v)} />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar titulo={titulo} subtitulo={sub} onAbrirMenu={abrirDrawer} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <Outlet />
        </main>
        {/* Aviso prototipo académico */}
        <footer className="text-center py-2 text-[10px] text-app-muted border-t border-app-border bg-white">
          Prototipo con fines académicos. Datos simulados.
        </footer>
      </div>
      <ToastContainer />
    </div>
  );
}

export default function EmpleadoLayout() {
  return (
    <LayoutProvider>
      <EmpleadoInner />
    </LayoutProvider>
  );
}
