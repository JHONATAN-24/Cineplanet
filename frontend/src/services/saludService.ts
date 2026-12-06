// ============================================================
// Servicio de salud del formulario de reclamos (RF-20 / RNF-06)
// Verifica periódicamente que el formulario carga correctamente.
// ============================================================
import type { VerificacionFormulario, EstadoVerificacion } from '../types';
import { KEYS, leerLS, escribirLS } from './storageService';

const MAX_HISTORIAL = 20;

export function obtenerHistorialVerificaciones(): VerificacionFormulario[] {
  return leerLS<VerificacionFormulario[]>(KEYS.verificaciones) ?? [];
}

/** Registra una verificación en el historial */
function registrar(estado: EstadoVerificacion, mensaje: string, duracionMs?: number): VerificacionFormulario {
  const entrada: VerificacionFormulario = {
    id: `ver-${Date.now()}`,
    fecha: new Date().toISOString(),
    estado,
    mensaje,
    duracionMs,
  };
  const historial = obtenerHistorialVerificaciones();
  const actualizado = [entrada, ...historial].slice(0, MAX_HISTORIAL);
  escribirLS(KEYS.verificaciones, actualizado);
  return entrada;
}

/** Simula la verificación automática del formulario */
export async function verificarFormulario(forzarError = false): Promise<VerificacionFormulario> {
  const inicio = Date.now();
  await new Promise<void>((resolve) => setTimeout(resolve, 300 + Math.random() * 400));

  if (forzarError) {
    return registrar(
      'error',
      'El formulario no respondió en el tiempo esperado (simulación de caída).',
      Date.now() - inicio
    );
  }

  // Simula una caída aleatoria muy infrecuente (2 %)
  if (Math.random() < 0.02) {
    return registrar(
      'error',
      'Error inesperado al cargar el formulario de reclamos.',
      Date.now() - inicio
    );
  }

  return registrar(
    'ok',
    'El formulario de reclamos carga correctamente.',
    Date.now() - inicio
  );
}
