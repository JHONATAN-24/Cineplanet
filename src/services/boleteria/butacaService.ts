// ============================================================
// Bloqueo temporal de butacas (5 min por defecto)
// ============================================================
import type { BloqueoButaca } from '../../types/boleteria';
import { BKEYS, leerLS, escribirLS } from '../storageBoleteria';

const DURACION_BLOQUEO_MS = 5 * 60 * 1000; // 5 minutos

function getBloqueos(): BloqueoButaca[] {
  return leerLS<BloqueoButaca[]>(BKEYS.bloqueos) ?? [];
}
function saveBloqueos(b: BloqueoButaca[]): void {
  escribirLS(BKEYS.bloqueos, b);
}

/** Limpia bloqueos expirados */
export function limpiarBloqueoExpirados(): void {
  const ahora = new Date().toISOString();
  const activos = getBloqueos().filter(b => b.expira > ahora);
  saveBloqueos(activos);
}

/** Verifica si una butaca está bloqueada por otra sesión */
export function estaBloqueda(funcionId: string, butacaId: string, miSesionId: string): boolean {
  limpiarBloqueoExpirados();
  const ahora = new Date().toISOString();
  return getBloqueos().some(
    b => b.funcionId === funcionId && b.butacaId === butacaId
      && b.sesionId !== miSesionId && b.expira > ahora
  );
}

/** Bloquea butacas para una sesión */
export function bloquearButacas(funcionId: string, butacas: string[], sesionId: string): void {
  limpiarBloqueoExpirados();
  const expira = new Date(Date.now() + DURACION_BLOQUEO_MS).toISOString();
  const existentes = getBloqueos().filter(
    b => !(b.funcionId === funcionId && b.sesionId === sesionId)
  );
  const nuevos: BloqueoButaca[] = butacas.map(butacaId => ({
    funcionId, butacaId, sesionId, expira,
  }));
  saveBloqueos([...existentes, ...nuevos]);
}

/** Libera todos los bloqueos de una sesión para una función */
export function liberarBloqueosDeSesion(funcionId: string, sesionId: string): void {
  const restantes = getBloqueos().filter(
    b => !(b.funcionId === funcionId && b.sesionId === sesionId)
  );
  saveBloqueos(restantes);
}

/** Obtiene el tiempo restante en segundos de los bloqueos de una sesión */
export function tiempoRestanteBloqueo(funcionId: string, sesionId: string): number {
  const ahora = Date.now();
  const mine = getBloqueos().filter(
    b => b.funcionId === funcionId && b.sesionId === sesionId && b.expira > new Date().toISOString()
  );
  if (!mine.length) return 0;
  const minExpira = Math.min(...mine.map(b => new Date(b.expira).getTime()));
  return Math.max(0, Math.round((minExpira - ahora) / 1000));
}
