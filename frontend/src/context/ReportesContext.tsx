// ============================================================
// ReportesContext — guarda los reportes del usuario en localStorage
// Se genera un reporte cuando el cliente hace click en
// "Reportar cobro no reflejado" desde la página de Ayuda / FAQ
// ============================================================
import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';

export type EstadoReporte = 'Pendiente' | 'En revisión' | 'Resuelto' | 'Cerrado';

export interface Reporte {
  id:          string;
  titulo:      string;       // ej: "Cobro no reflejado"
  descripcion: string;
  fecha:       string;       // ISO string
  estado:      EstadoReporte;
  referencia:  string;       // ej: "REP-20250118-0001"
}

interface ReportesCtx {
  reportes: Reporte[];
  agregarReporte: (titulo: string, descripcion: string) => Reporte;
  limpiarReportes: () => void;
}

const ReportesContext = createContext<ReportesCtx | null>(null);

const LS_KEY = 'cp_reportes';

function generarRef(index: number) {
  const fecha = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `REP-${fecha}-${String(index).padStart(4, '0')}`;
}

export function ReportesProvider({ children }: { children: ReactNode }) {
  const [reportes, setReportes] = useState<Reporte[]>(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  });

  // Persistir en localStorage cada vez que cambian
  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(reportes));
  }, [reportes]);

  const agregarReporte = useCallback((titulo: string, descripcion: string): Reporte => {
    const nuevo: Reporte = {
      id:          crypto.randomUUID(),
      titulo,
      descripcion,
      fecha:       new Date().toISOString(),
      estado:      'Pendiente',
      referencia:  generarRef(reportes.length + 1),
    };
    setReportes(prev => [nuevo, ...prev]);
    return nuevo;
  }, [reportes.length]);

  const limpiarReportes = useCallback(() => {
    setReportes([]);
    localStorage.removeItem(LS_KEY);
  }, []);

  return (
    <ReportesContext.Provider value={{ reportes, agregarReporte, limpiarReportes }}>
      {children}
    </ReportesContext.Provider>
  );
}

export function useReportes() {
  const ctx = useContext(ReportesContext);
  if (!ctx) throw new Error('useReportes debe usarse dentro de <ReportesProvider>');
  return ctx;
}
