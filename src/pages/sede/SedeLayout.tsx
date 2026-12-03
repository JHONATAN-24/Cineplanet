// Layout del Responsable de Sede — Sidebar + Topbar + Outlet
import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import Sidebar from '../../components/layout/Sidebar';
import Topbar from '../../components/layout/Topbar';
import ToastContainer from '../../components/ui/ToastContainer';
import { LayoutProvider, useLayout } from '../../context/LayoutContext';
import { SedeProvider, useSede } from '../../context/SedeContext';
import { useAuth } from '../../context/AuthContext';

const TITULOS: Record<string, { titulo: string; sub: string }> = {
  '/sede/personal':  { titulo: 'Personal',          sub: 'Trabajadores de la sede' },
  '/sede/reclamos':  { titulo: 'Reclamos y quejas', sub: 'Bandeja de la sede' },
  '/sede/perfil':    { titulo: 'Mi perfil',          sub: 'Datos de tu cuenta' },
  '/sede':           { titulo: 'Mi sede',             sub: 'Resumen general' },
};

function SedeInner() {
  const [colapsado, setColapsado] = useState(false);
  const { abrirDrawer } = useLayout();
  const { usuario } = useAuth();
  const { sedes, sedeActivaId, cambiarSede, cargandoSedes } = useSede();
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

        {/* Selector de sede — visible solo en páginas de gestión (no perfil) */}
        {!location.pathname.includes('/perfil') && !cargandoSedes && sedes.length > 1 && (
          <div className="border-b border-app-border bg-white px-4 sm:px-6 lg:px-8 py-2.5 flex items-center gap-3">
            <Building2 size={15} className="text-primary shrink-0" />
            <span className="text-xs font-semibold text-app-muted whitespace-nowrap">Sede:</span>
            <select
              value={sedeActivaId}
              onChange={(e) => cambiarSede(e.target.value)}
              className="flex-1 max-w-xs text-sm border-2 border-app-border rounded-xl px-3 py-1.5
                focus:outline-none focus:border-primary bg-white font-semibold text-app-text"
            >
              {sedes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}{s.id === usuario?.sedeId ? ' (mi sede)' : ''}
                </option>
              ))}
            </select>
          </div>
        )}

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
      <SedeProvider>
        <SedeInner />
      </SedeProvider>
    </LayoutProvider>
  );
}
