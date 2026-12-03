// ============================================================
// Ruta protegida por rol
// ============================================================
import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import type { Rol } from '../types';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/ui/Spinner';

interface Props {
  children: ReactNode;
  roles?: Rol[];
}

export default function RutaProtegida({ children, roles }: Props) {
  const { sesion, cargando, rol } = useAuth();
  const location = useLocation();

  if (cargando) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-app-bg">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!sesion) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && rol && !roles.includes(rol)) {
    // Redirigir a la ruta propia del rol real
    if (rol === 'cliente')          return <Navigate to="/cliente"  replace />;
    if (rol === 'responsable_sede') return <Navigate to="/sede"     replace />;
    if (rol === 'administrador')    return <Navigate to="/admin"    replace />;
    if (rol === 'empleado')         return <Navigate to="/empleado" replace />;
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
