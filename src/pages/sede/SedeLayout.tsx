// Layout del Responsable de Sede — Sidebar + Topbar + Outlet
import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../../components/layout/Sidebar';
import Topbar from '../../components/layout/Topbar';
import ToastContainer from '../../components/ui/ToastContainer';
import { LayoutProvider, useLayout } from '../../context/LayoutContext';

const TITULOS: Record<string, { titulo: string; sub: string }> = {
  '/sede/personal':  { titulo: 'Personal',          sub: 'Trabajadores de tu sede' },
  '/sede/reclamos':  { titulo: 'Reclamos y quejas', sub: 'Bandeja de tu sede' },
  '/sede/perfil':    { titulo: 'Mi perfil',          sub: 'Datos de tu cuenta' },
  '/sede':           { titulo: 'Mi sede',             sub: 'Resumen general' },
};

function SedeInner() {
  const [colapsado, setColapsado] = useState(false);
  const { abrirDrawer } = useLayout();
  const location = useLocation();

  const match = Object.entries(TITULOS)
    .sort((a, b) => b[0].length - a[0].length)
    .find(([k]) => location.pathname.startsWith(k));
  const { titulo, sub } = match?.[1] ?? { titulo: 'Panel de sede', sub: '' };

  return (
    <div className="min-h-screen bg-app-bg flex">
      <Sidebar colapsado={colapsado} onToggleColapso={() => setColapsado((v) => !v)} />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar titulo={titulo} subtitulo={sub} onAbrirMenu={abrirDrawer} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
      <ToastContainer />
    </div>
  );
}

export default function SedeLayout() {
  return (
    <LayoutProvider>
      <SedeInner />
    </LayoutProvider>
  );
}
