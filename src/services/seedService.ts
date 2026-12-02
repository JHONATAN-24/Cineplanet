// ============================================================
// Servicio de inicialización del seed en localStorage
// Versión 3: roles cliente | responsable_sede | administrador
// ============================================================
import { KEYS, leerLS, escribirLS } from './storageService';
import { USUARIOS_SEED, TICKETS_SEED, FAQS_SEED, REGLAS_SEED } from '../data/mockData';
import { SEDES_CATALOGO, TRABAJADORES_SEED } from '../data/sedesCatalogo';
import { RECLAMOS_SEED } from '../data/reclamosMock';
import type { Usuario } from '../types';

// Incrementar al cambiar la estructura de datos o los roles del seed
const SEED_VERSION = '3';

/**
 * Inicializa el seed al arrancar la app.
 * Fuerza recarga automática si:
 *   - La versión almacenada es distinta a la actual
 *   - Los usuarios en localStorage tienen roles del esquema anterior
 *     (ej.: 'operador' o 'admin' en lugar de 'responsable_sede'/'administrador')
 */
export function inicializarSeed(): void {
  const versionGuardada = leerLS<string>('cp_seed_version');

  // Detectar roles del esquema anterior
  const usuariosLS = leerLS<Usuario[]>(KEYS.usuarios) ?? [];
  const tieneRolesViejos = usuariosLS.some(
    (u) => (u.rol as string) === 'operador' || (u.rol as string) === 'admin'
  );

  if (versionGuardada === SEED_VERSION && !tieneRolesViejos) return;

  _cargarSeed();
  escribirLS('cp_seed_version', SEED_VERSION);
  console.info(`[Seed] Datos demo inicializados (v${SEED_VERSION}).`);
}

/** Restablece todos los datos demo — acción manual del administrador */
export function restablecerDemoData(): void {
  _cargarSeed();
  escribirLS('cp_seed_version', SEED_VERSION);
  console.info('[Seed] Datos demo restablecidos.');
}

function _cargarSeed(): void {
  escribirLS(KEYS.usuarios,         USUARIOS_SEED);
  escribirLS(KEYS.tickets,          TICKETS_SEED);
  escribirLS(KEYS.faqs,             FAQS_SEED);
  escribirLS(KEYS.reglas,           REGLAS_SEED);
  escribirLS(KEYS.sedes,            SEDES_CATALOGO);
  escribirLS(KEYS.trabajadores,     TRABAJADORES_SEED);
  escribirLS(KEYS.reclamos,         RECLAMOS_SEED);
  escribirLS(KEYS.contadorReclamos, 30);
  escribirLS(KEYS.seeded,           true);
}
