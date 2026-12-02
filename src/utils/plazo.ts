// ============================================================
// Utilidades de plazo para el Libro de Reclamaciones
// ============================================================
import type { EstadoReclamo } from '../types';
import { obtenerConfigPlazos } from '../services/reclamoService';

export type SemaforoPlazo = 'ok' | 'proximo' | 'vencido';

export interface InfoPlazo {
  semaforo: SemaforoPlazo;
  color: string;
  diasRestantes: number;
  texto: string;
}

/** Calcula el semáforo de plazo para un reclamo */
export function calcularPlazo(
  fechaLimite: string,
  estado: EstadoReclamo
): InfoPlazo {
  const cfg   = obtenerConfigPlazos();
  const ahora = Date.now();
  const limite = new Date(fechaLimite).getTime();
  const diff   = limite - ahora;
  const dias   = diff / 86400000;

  // Si ya fue respondido/cerrado el semáforo es verde
  if (estado === 'Respondido' || estado === 'Cerrado') {
    return { semaforo: 'ok', color: '#30A67D', diasRestantes: Math.max(0, dias), texto: 'Respondido' };
  }

  if (diff <= 0) {
    return {
      semaforo: 'vencido',
      color: '#CB2054',
      diasRestantes: 0,
      texto: `Plazo vencido hace ${Math.abs(Math.round(dias))} día${Math.abs(Math.round(dias)) !== 1 ? 's' : ''}`,
    };
  }
  if (dias <= cfg.diasHabilesAlertaPrevia) {
    return {
      semaforo: 'proximo',
      color: '#DE9430',
      diasRestantes: Math.ceil(dias),
      texto: `Vence en ${Math.ceil(dias)} día${Math.ceil(dias) !== 1 ? 's' : ''}`,
    };
  }
  return {
    semaforo: 'ok',
    color: '#30A67D',
    diasRestantes: Math.ceil(dias),
    texto: `${Math.ceil(dias)} días restantes`,
  };
}
