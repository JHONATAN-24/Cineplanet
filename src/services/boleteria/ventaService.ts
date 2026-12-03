// ============================================================
// Servicio de Ventas y emisión de comprobantes
// ============================================================
import type { Venta, DetalleVenta, Pago, Comprobante, TipoEntrada, MetodoPago } from '../../types/boleteria';
import { BKEYS, leerLS, escribirLS, bAgregarItem } from '../storageBoleteria';
import { delay } from '../../utils/delay';
import { marcarButacasOcupadas } from './peliculaService';
import { liberarBloqueosDeSesion } from './butacaService';

// ── Correlativo de comprobantes ────────────────────────────────
function siguienteComprobante(): { serie: string; correlativo: number } {
  const actual = leerLS<number>(BKEYS.contadorComp) ?? 0;
  const siguiente = actual + 1;
  escribirLS(BKEYS.contadorComp, siguiente);
  return { serie: 'B001', correlativo: siguiente };
}

// ── Genera QR simulado local (SVG simple sin servicios externos) ─
export function generarQRData(texto: string): string {
  // Retorna el texto directamente; el componente QRCodeSVG lo renderiza localmente
  return texto;
}

/** Simula el procesamiento del pago con POS (5% de rechazo) */
export async function procesarPago(metodo: MetodoPago, monto: number): Promise<{ aprobado: boolean; mensaje: string }> {
  await delay(800, 1800);
  if (metodo === 'tarjeta' && Math.random() < 0.05) {
    return { aprobado: false, mensaje: 'Pago rechazado por el POS. Intente nuevamente o use otro método.' };
  }
  return { aprobado: true, mensaje: 'Pago aprobado.' };
}

export interface NuevaVentaInput {
  turnoId: string;
  sedeId: string;
  empleadoId: string;
  funcionId: string;
  sesionId: string;
  butacas: { butacaId: string; tipoEntrada: TipoEntrada; precio: number }[];
  pagos: Omit<Pago, 'id' | 'ventaId'>[];
  descuento: number;
  promocionAplicada?: string;
  dniCliente?: string;
  nombreCliente?: string;
  correoCliente?: string;
}

export async function crearVenta(input: NuevaVentaInput): Promise<Venta> {
  await delay(400, 600);
  const ventaId = `venta-${Date.now()}`;
  const { serie, correlativo } = siguienteComprobante();

  const detalles: DetalleVenta[] = input.butacas.map((b, i) => ({
    id: `dv-${ventaId}-${i}`,
    ventaId,
    butacaId: b.butacaId,
    tipoEntrada: b.tipoEntrada,
    precio: b.precio,
    numeroBoleto: `${serie}-${String(correlativo + i).padStart(6, '0')}`,
    codigoQR: `CP-${ventaId}-${b.butacaId}`,
  }));

  const subtotal = input.butacas.reduce((s, b) => s + b.precio, 0);
  const total = Math.max(0, subtotal - input.descuento);

  const pagosConId: Pago[] = input.pagos.map((p, i) => ({
    ...p, id: `pago-${ventaId}-${i}`, ventaId,
  }));

  const comprobante: Comprobante = {
    id: `comp-${ventaId}`, serie, correlativo, ventaId,
    fecha: new Date().toISOString(), tipo: 'boleta',
  };

  const venta: Venta = {
    id: ventaId,
    turnoId: input.turnoId,
    sedeId: input.sedeId,
    empleadoId: input.empleadoId,
    funcionId: input.funcionId,
    detalles,
    subtotal,
    descuento: input.descuento,
    total,
    igvReferencial: +(total * 0.18 / 1.18).toFixed(2),
    pagos: pagosConId,
    comprobante,
    promocionAplicada: input.promocionAplicada,
    dniCliente: input.dniCliente,
    nombreCliente: input.nombreCliente,
    correoCliente: input.correoCliente,
    estado: 'activa',
    fecha: new Date().toISOString(),
  };

  bAgregarItem<Venta>(BKEYS.ventas, venta);

  // Marcar butacas como ocupadas definitivamente
  marcarButacasOcupadas(input.funcionId, input.butacas.map(b => b.butacaId));
  // Liberar bloqueos temporales
  liberarBloqueosDeSesion(input.funcionId, input.sesionId);

  // Registrar movimiento en caja
  const { bAgregarItem: badd } = await import('../storageBoleteria');
  for (const p of pagosConId) {
    if (p.aprobado) {
      badd(BKEYS.movimientos, {
        id: `mov-${ventaId}-${p.id}`,
        turnoId: input.turnoId,
        tipo: 'venta' as const,
        monto: p.monto,
        metodoPago: p.metodo,
        ventaId,
        fecha: new Date().toISOString(),
        empleadoId: input.empleadoId,
      });
    }
  }

  return venta;
}

export async function listarVentasTurno(turnoId: string): Promise<Venta[]> {
  await delay(200, 400);
  const all = leerLS<Venta[]>(BKEYS.ventas) ?? [];
  return all.filter(v => v.turnoId === turnoId).sort((a, b) => b.fecha.localeCompare(a.fecha));
}

export async function obtenerVentaPorComprobante(serie: string, correlativo: number): Promise<Venta | null> {
  await delay(200, 300);
  const all = leerLS<Venta[]>(BKEYS.ventas) ?? [];
  return all.find(v => v.comprobante?.serie === serie && v.comprobante?.correlativo === correlativo) ?? null;
}
