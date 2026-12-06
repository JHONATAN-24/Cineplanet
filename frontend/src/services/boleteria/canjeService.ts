// ============================================================
// Servicio de Canje de Compras Web
// ============================================================
import type { CompraWeb } from '../../types/boleteria';
import { BKEYS, leerLS, bActualizarItem } from '../storageBoleteria';
import { delay } from '../../utils/delay';

export type ResultadoCanje = {
  valido: boolean;
  compra?: CompraWeb;
  mensaje: string;
  color: 'ok' | 'error' | 'warn';
};

export async function validarCodigoWeb(codigo: string, sedeId: string): Promise<ResultadoCanje> {
  await delay(400, 700);
  const compras = leerLS<CompraWeb[]>(BKEYS.comprasWeb) ?? [];
  const c = compras.find(x => x.codigo.toUpperCase() === codigo.toUpperCase());

  if (!c) return { valido: false, mensaje: 'Código no encontrado. Verifica el código e intenta nuevamente.', color: 'error' };
  if (c.sedeId !== sedeId) return { valido: false, compra: c, mensaje: 'Esta compra corresponde a otra sede. No puede canjearse aquí.', color: 'error' };
  if (c.estado === 'Canjeada') return { valido: false, compra: c, mensaje: 'Este código ya fue canjeado. Fecha: ' + new Date(c.fechaCanje ?? '').toLocaleString('es-PE'), color: 'warn' };
  if (c.estado === 'Anulada') return { valido: false, compra: c, mensaje: 'Esta compra fue anulada y no puede canjearse.', color: 'error' };

  // Verificar que la función no haya pasado
  const { leerLS: ls2 } = await import('../storageBoleteria');
  const { BKEYS: BK } = await import('../storageBoleteria');
  const funciones = ls2(BK.funciones) as { id: string; fechaHora: string }[] ?? [];
  const fun = funciones.find(f => f.id === c.funcionId);
  if (fun && new Date(fun.fechaHora) < new Date()) {
    return { valido: false, compra: c, mensaje: 'La función ya pasó. No es posible canjear este código.', color: 'warn' };
  }

  return { valido: true, compra: c, mensaje: '✓ Código válido. Listo para canjear.', color: 'ok' };
}

export async function ejecutarCanje(
  compraId: string, empleadoId: string
): Promise<CompraWeb> {
  await delay(300, 500);
  const compras = leerLS<CompraWeb[]>(BKEYS.comprasWeb) ?? [];
  const c = compras.find(x => x.id === compraId);
  if (!c) throw new Error('Compra no encontrada.');
  if (c.estado !== 'Pendiente') throw new Error(`La compra ya está en estado "${c.estado}".`);

  const actualizada: CompraWeb = {
    ...c,
    estado: 'Canjeada',
    fechaCanje: new Date().toISOString(),
    empleadoCanje: empleadoId,
  };
  bActualizarItem<CompraWeb>(BKEYS.comprasWeb, actualizada);
  return actualizada;
}

export async function listarCanjesTurno(empleadoId: string): Promise<CompraWeb[]> {
  await delay(200, 300);
  const compras = leerLS<CompraWeb[]>(BKEYS.comprasWeb) ?? [];
  return compras.filter(c => c.estado === 'Canjeada' && c.empleadoCanje === empleadoId);
}
