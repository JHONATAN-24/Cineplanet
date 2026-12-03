// ============================================================
// Servicio de Anulaciones y Cambios (requiere PIN de supervisor)
// ============================================================
import type { AnulacionCambio, MotivoAnulacion, MetodoPago, Venta, Comprobante } from '../../types/boleteria';
import { BKEYS, leerLS, bActualizarItem, bAgregarItem } from '../storageBoleteria';
import { SUPERVISOR_SEDE } from '../../data/boleteriaSeed';
import { liberarButacas } from './peliculaService';
import { delay } from '../../utils/delay';

export function validarPinSupervisor(sedeId: string, pin: string): boolean {
  // Si hay un PIN específico para la sede, usarlo; si no, comparar con el PIN demo universal
  const pinEsperado = SUPERVISOR_SEDE[sedeId];
  if (pinEsperado !== undefined) return pinEsperado === pin;
  // Fallback: cualquier sede no registrada acepta el PIN demo '1234'
  return pin === '1234';
}

export async function anularVenta(params: {
  ventaId: string;
  turnoId: string;
  sedeId: string;
  empleadoId: string;
  empleadoNombre: string;
  supervisorPin: string;
  motivo: MotivoAnulacion;
  observacion: string;
  metodoPagoDevolucion: MetodoPago;
}): Promise<AnulacionCambio> {
  await delay(400, 700);

  if (!validarPinSupervisor(params.sedeId, params.supervisorPin)) {
    throw new Error('PIN de supervisor incorrecto. Operación no autorizada.');
  }

  const ventas = leerLS<Venta[]>(BKEYS.ventas) ?? [];
  const venta = ventas.find(v => v.id === params.ventaId);
  if (!venta) throw new Error('Venta no encontrada.');
  if (venta.estado === 'anulada') throw new Error('Esta venta ya fue anulada.');

  // Marcar venta como anulada
  bActualizarItem<Venta>(BKEYS.ventas, { ...venta, estado: 'anulada' });

  // Liberar butacas
  liberarButacas(venta.funcionId, venta.detalles.map(d => d.butacaId));

  // Comprobante de anulación
  const { leerLS: ls, escribirLS: ws } = await import('../storageBoleteria');
  const contComp = ls<number>(BKEYS.contadorComp) ?? 0;
  ws(BKEYS.contadorComp, contComp + 1);
  const comprobante: Comprobante = {
    id: `comp-anul-${params.ventaId}`,
    serie: 'B001',
    correlativo: contComp + 1,
    ventaId: params.ventaId,
    fecha: new Date().toISOString(),
    tipo: 'nota_anulacion',
  };

  // Registrar movimiento de devolución en caja
  bAgregarItem(BKEYS.movimientos, {
    id: `mov-dev-${Date.now()}`,
    turnoId: params.turnoId,
    tipo: 'devolucion' as const,
    monto: venta.total,
    metodoPago: params.metodoPagoDevolucion,
    ventaId: params.ventaId,
    motivo: params.motivo,
    fecha: new Date().toISOString(),
    empleadoId: params.empleadoId,
  });

  const anulacion: AnulacionCambio = {
    id: `anu-${Date.now()}`,
    ventaId: params.ventaId,
    turnoId: params.turnoId,
    empleadoId: params.empleadoId,
    empleadoNombre: params.empleadoNombre,
    supervisorPin: '****',  // No guardar en claro
    motivo: params.motivo,
    observacion: params.observacion,
    tipo: 'anulacion',
    montoDevuelto: venta.total,
    metodoPago: params.metodoPagoDevolucion,
    fecha: new Date().toISOString(),
    comprobante,
  };

  bAgregarItem<AnulacionCambio>(BKEYS.anulaciones, anulacion);
  return anulacion;
}

export async function listarAnulaciones(turnoId: string): Promise<AnulacionCambio[]> {
  await delay(200, 300);
  const all = leerLS<AnulacionCambio[]>(BKEYS.anulaciones) ?? [];
  return all.filter(a => a.turnoId === turnoId);
}
