// Contexto de sede activa para el panel del responsable
// Permite cambiar la sede visualizada sin cambiar la sede asignada al usuario
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { listarSedes } from '../services/sedeService';
import type { Sede } from '../types';

interface SedeContextValue {
  sedes:          Sede[];
  sedeActivaId:   string;
  sedeActiva:     Sede | null;
  cambiarSede:    (id: string) => void;
  cargandoSedes:  boolean;
}

const SedeContext = createContext<SedeContextValue | null>(null);

export function SedeProvider({ children }: { children: ReactNode }) {
  const { usuario } = useAuth();
  const [sedes,         setSedes]         = useState<Sede[]>([]);
  // Inicializar con la sede del usuario inmediatamente — no esperar a listarSedes()
  const [sedeActivaId,  setSedeActivaId]  = useState<string>(usuario?.sedeId ?? '');
  const [cargandoSedes, setCargandoSedes] = useState(true);

  useEffect(() => {
    listarSedes().then((s) => {
      setSedes(s);
      // Solo sobreescribir si aún está vacío (usuario cargó después)
      setSedeActivaId((prev) => prev || usuario?.sedeId || s[0]?.id || '');
      setCargandoSedes(false);
    });
  }, [usuario]);

  const sedeActiva = sedes.find((s) => s.id === sedeActivaId) ?? null;

  return (
    <SedeContext.Provider value={{ sedes, sedeActivaId, sedeActiva, cambiarSede: setSedeActivaId, cargandoSedes }}>
      {children}
    </SedeContext.Provider>
  );
}

export function useSede() {
  const ctx = useContext(SedeContext);
  if (!ctx) throw new Error('useSede debe usarse dentro de SedeProvider');
  return ctx;
}
