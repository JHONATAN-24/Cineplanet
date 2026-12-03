// ============================================================
// Claves y helpers de localStorage para Boletería
// Prefijo "boleteria_" — separado del sistema principal
// ============================================================
import { leerLS, escribirLS } from './storageService';

export const BKEYS = {
  peliculas:    'boleteria_peliculas',
  salas:        'boleteria_salas',
  funciones:    'boleteria_funciones',
  tarifas:      'boleteria_tarifas',
  promociones:  'boleteria_promociones',
  socios:       'boleteria_socios',
  comprasWeb:   'boleteria_compras_web',
  turnos:       'boleteria_turnos',
  movimientos:  'boleteria_movimientos',
  ventas:       'boleteria_ventas',
  anulaciones:  'boleteria_anulaciones',
  bloqueos:     'boleteria_bloqueos',
  contadorComp: 'boleteria_contador_comp',
  seeded:       'boleteria_seeded',
} as const;

export { leerLS, escribirLS };

/** Actualizar un ítem de un array por id */
export function bActualizarItem<T extends { id: string }>(key: string, item: T): T[] {
  const arr = leerLS<T[]>(key) ?? [];
  const updated = arr.map((a) => (a.id === item.id ? item : a));
  escribirLS(key, updated);
  return updated;
}

/** Agregar un ítem a un array */
export function bAgregarItem<T extends { id: string }>(key: string, item: T): T[] {
  const arr = leerLS<T[]>(key) ?? [];
  const updated = [...arr, item];
  escribirLS(key, updated);
  return updated;
}
