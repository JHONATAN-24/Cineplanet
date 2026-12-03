// ============================================================
// Seed de Boletería — carga solo la primera vez
// ============================================================
import { BKEYS, leerLS, escribirLS } from '../storageBoleteria';
import {
  PELICULAS_BOLETERIA, SALAS, FUNCIONES, TARIFAS,
  PROMOCIONES, SOCIOS_LEALTAD, COMPRAS_WEB,
  TURNO_HISTORICO, VENTAS_HISTORICAS, BLOQUEOS_INICIALES,
  CONTADOR_COMPROBANTE_INICIAL,
} from '../../data/boleteriaSeed';

const BOL_SEED_VERSION = '1';

/** Inicializa el seed de boletería solo si no existe */
export function inicializarBoleteriaData(): void {
  const v = leerLS<string>('boleteria_seed_version');
  if (v === BOL_SEED_VERSION) return;
  _cargarBoleteriaData();
  escribirLS('boleteria_seed_version', BOL_SEED_VERSION);
  console.info('[Boletería Seed] Datos demo cargados.');
}

/** Restablece SOLO los datos de taquilla (no toca el sistema principal) */
export function restablecerBoleteriaData(): void {
  _cargarBoleteriaData();
  escribirLS('boleteria_seed_version', BOL_SEED_VERSION);
  console.info('[Boletería Seed] Datos demo restablecidos.');
}

function _cargarBoleteriaData(): void {
  escribirLS(BKEYS.peliculas,    PELICULAS_BOLETERIA);
  escribirLS(BKEYS.salas,        SALAS);
  escribirLS(BKEYS.funciones,    FUNCIONES);
  escribirLS(BKEYS.tarifas,      TARIFAS);
  escribirLS(BKEYS.promociones,  PROMOCIONES);
  escribirLS(BKEYS.socios,       SOCIOS_LEALTAD);
  escribirLS(BKEYS.comprasWeb,   COMPRAS_WEB);
  escribirLS(BKEYS.turnos,       [TURNO_HISTORICO]);
  escribirLS(BKEYS.ventas,       VENTAS_HISTORICAS);
  escribirLS(BKEYS.movimientos,  []);
  escribirLS(BKEYS.anulaciones,  []);
  escribirLS(BKEYS.bloqueos,     BLOQUEOS_INICIALES);
  escribirLS(BKEYS.contadorComp, CONTADOR_COMPROBANTE_INICIAL);
  escribirLS(BKEYS.seeded,       true);
}
