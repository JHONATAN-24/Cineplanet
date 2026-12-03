// ============================================================
// Servicio de inicialización del seed en localStorage
// Versión 4: añade rol 'empleado' + datos de boletería
// ============================================================
import { KEYS, leerLS, escribirLS } from './storageService';
import { USUARIOS_SEED, TICKETS_SEED, FAQS_SEED, REGLAS_SEED } from '../data/mockData';
import { SEDES_CATALOGO, TRABAJADORES_SEED } from '../data/sedesCatalogo';
import { RECLAMOS_SEED } from '../data/reclamosMock';
import { inicializarBoleteriaData } from './boleteria/seedBoleteriaService';
import type { Usuario } from '../types';

const SEED_VERSION = '4';

export function inicializarSeed(): void {
  const versionGuardada = leerLS<string>('cp_seed_version');

  const usuariosLS = leerLS<Usuario[]>(KEYS.usuarios) ?? [];
  const tieneRolesViejos = usuariosLS.some(
    (u) => (u.rol as string) === 'operador' || (u.rol as string) === 'admin'
  );
  // También forzar si falta el usuario empleado
  const faltaEmpleado = !usuariosLS.some(u => u.rol === 'empleado');

  if (versionGuardada === SEED_VERSION && !tieneRolesViejos && !faltaEmpleado) {
    inicializarBoleteriaData(); // idempotente
    return;
  }

  _cargarSeed();
  escribirLS('cp_seed_version', SEED_VERSION);
  console.info(`[Seed] Datos demo inicializados (v${SEED_VERSION}).`);
}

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
  inicializarBoleteriaData();
}
