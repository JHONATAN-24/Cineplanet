// ============================================================
// Servicio de Caja / Turno
// ============================================================
import type { TurnoCaja, MovimientoCaja, MetodoPago } from '../../types/boleteria';
import { BKEYS, leerLS, escribirLS, bActualizarItem, bAgregarItem } from '../storageBoleteria';
import { delay } from '../../utils/delay';

function getTurnos(): TurnoCaja[] { return leerLS<TurnoCaja[]>(BKEYS.turnos) ?? []; }
function getMov(): MovimientoCaja[] { return leerLS<MovimientoCaja[]>(BKEYS.movimientos) ?? []; }

/** Turno abierto del empleado en esta sede */
export async function obtenerTurnoActivo(empleadoId: string, sedeId: string): Promise<TurnoCaja | null> {
  await delay(100, 200);
  return getTurnos().find(t => t.empleadoId === empleadoId && t.sedeId === sedeId && t.estado === 'abierto') ?? null;
}

export async function obtenerHistorialTurnos(empleadoId: string): Promise<TurnoCaja[]> {
  await delay(200, 300);
  return getTurnos().filter(t => t.empleadoId === empleadoId).sort((a, b) => b.fechaApertura.localeCompare(a.fechaApertura));
}

export async function abrirCaja(
  empleadoId: string, empleadoNombre: string, sedeId: string, fondoInicial: number
): Promise<TurnoCaja> {
  await delay(300, 500);
  const id = `turno-${Date.now()}`;
  const turno: TurnoCaja = {
    id, sedeId, empleadoId, empleadoNombre, fondoInicial,
    fechaApertura: new Date().toISOString(),
    estado: 'abierto',
    numeroBoletoInicial: `B001-${String((leerLS<number>(BKEYS.contadorComp) ?? 0) + 1).padStart(6, '0')}`,
  };
  bAgregarItem<TurnoCaja>(BKEYS.turnos, turno);
  bAgregarItem<MovimientoCaja>(BKEYS.movimientos, {
    id: `mov-${Date.now()}`, turnoId: id, tipo: 'apertura',
    monto: fondoInicial, motivo: 'Apertura de caja',
    fecha: turno.fechaApertura, empleadoId,
  });
  return turno;
}

export async function cerrarCaja(
  turnoId: string, efectivoContado: number, observacion: string
): Promise<TurnoCaja> {
  await delay(400, 600);
  const turnos = getTurnos();
  const turno = turnos.find(t => t.id === turnoId);
  if (!turno) throw new Error('Turno no encontrado.');

  const movs = getMov().filter(m => m.turnoId === turnoId);
  const ventasEfec = movs.filter(m => m.tipo === 'venta' && m.metodoPago === 'efectivo').reduce((s, m) => s + m.monto, 0);
  const devEfec = movs.filter(m => m.tipo === 'devolucion' && m.metodoPago === 'efectivo').reduce((s, m) => s + m.monto, 0);
  const ingresos = movs.filter(m => m.tipo === 'ingreso').reduce((s, m) => s + m.monto, 0);
  const retiros  = movs.filter(m => m.tipo === 'retiro').reduce((s, m) => s + m.monto, 0);
  const efectivoEsperado = turno.fondoInicial + ventasEfec - devEfec + ingresos - retiros;
  const diferencia = efectivoContado - efectivoEsperado;

  const contComp = leerLS<number>(BKEYS.contadorComp) ?? 0;
  const actualizado: TurnoCaja = {
    ...turno,
    fechaCierre: new Date().toISOString(),
    efectivoContado,
    efectivoEsperado,
    diferencia,
    observacionCierre: observacion,
    estado: 'cerrado',
    numeroBoletoCierre: `B001-${String(contComp).padStart(6, '0')}`,
  };
  bActualizarItem<TurnoCaja>(BKEYS.turnos, actualizado);
  return actualizado;
}

export async function registrarMovimiento(
  turnoId: string, empleadoId: string,
  tipo: 'ingreso' | 'retiro', monto: number, motivo: string
): Promise<MovimientoCaja> {
  await delay(200, 400);
  const mov: MovimientoCaja = {
    id: `mov-${Date.now()}`, turnoId, tipo, monto, motivo,
    fecha: new Date().toISOString(), empleadoId,
  };
  bAgregarItem<MovimientoCaja>(BKEYS.movimientos, mov);
  return mov;
}

export async function obtenerMovimientos(turnoId: string): Promise<MovimientoCaja[]> {
  await delay(100, 200);
  return getMov().filter(m => m.turnoId === turnoId).sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/** Resumen de ventas por método de pago para el reporte */
export function resumenVentasTurno(turnoId: string): {
  totalEfectivo: number; totalTarjeta: number; totalBilletera: number; totalGeneral: number;
  cantidadBoletos: number; cantidadAnulaciones: number;
} {
  const movs = getMov().filter(m => m.turnoId === turnoId && m.tipo === 'venta');
  return {
    totalEfectivo:    movs.filter(m => m.metodoPago === 'efectivo').reduce((s, m) => s + m.monto, 0),
    totalTarjeta:     movs.filter(m => m.metodoPago === 'tarjeta').reduce((s, m) => s + m.monto, 0),
    totalBilletera:   movs.filter(m => m.metodoPago === 'billetera').reduce((s, m) => s + m.monto, 0),
    totalGeneral:     movs.reduce((s, m) => s + m.monto, 0),
    cantidadBoletos:  movs.length,
    cantidadAnulaciones: getMov().filter(m => m.turnoId === turnoId && m.tipo === 'devolucion').length,
  };
}
