// ============================================================
// Servicio de Promociones, Cupones y Lealtad
// ============================================================
import type { Promocion, SocioLealtad } from '../../types/boleteria';
import { BKEYS, leerLS, bActualizarItem } from '../storageBoleteria';
import { delay } from '../../utils/delay';

export interface ResultadoPromo {
  valido: boolean;
  promocion?: Promocion;
  mensaje: string;
  descuento: number;
  tipo: 'porcentaje' | 'monto_fijo' | 'puntos' | null;
}

export async function validarCodigo(codigo: string, subtotal: number): Promise<ResultadoPromo> {
  await delay(300, 600);
  const promos = leerLS<Promocion[]>(BKEYS.promociones) ?? [];
  const p = promos.find(pr => pr.codigo.toUpperCase() === codigo.toUpperCase());

  if (!p) return { valido: false, mensaje: 'Código no encontrado.', descuento: 0, tipo: null };
  if (!p.activo) return { valido: false, mensaje: 'El código está inactivo o vencido.', descuento: 0, tipo: null };
  if (new Date(p.vigenciaHasta) < new Date()) return { valido: false, mensaje: 'Código vencido.', descuento: 0, tipo: null };
  if (p.usosActuales >= p.usosMax) return { valido: false, mensaje: 'El código alcanzó el límite de usos.', descuento: 0, tipo: null };

  const descuento = p.tipo === 'porcentaje' ? +(subtotal * p.valor / 100).toFixed(2) : p.valor;
  return { valido: true, promocion: p, mensaje: `✓ ${p.descripcion}`, descuento, tipo: p.tipo };
}

export function consumirPromo(promoId: string): void {
  const promos = leerLS<Promocion[]>(BKEYS.promociones) ?? [];
  const p = promos.find(pr => pr.id === promoId);
  if (!p) return;
  bActualizarItem<Promocion>(BKEYS.promociones, { ...p, usosActuales: p.usosActuales + 1 });
}

export async function buscarSocio(dni: string): Promise<SocioLealtad | null> {
  await delay(300, 500);
  const socios = leerLS<SocioLealtad[]>(BKEYS.socios) ?? [];
  return socios.find(s => s.dni === dni) ?? null;
}

export async function canjearPuntos(
  socioId: string, puntos: number
): Promise<{ descuento: number; puntosRestantes: number }> {
  await delay(300, 500);
  const socios = leerLS<SocioLealtad[]>(BKEYS.socios) ?? [];
  const s = socios.find(x => x.id === socioId);
  if (!s) throw new Error('Socio no encontrado.');
  if (s.puntosDisponibles < puntos) throw new Error('Saldo de puntos insuficiente.');
  const descuento = +(puntos * s.valorPunto).toFixed(2);
  bActualizarItem<SocioLealtad>(BKEYS.socios, { ...s, puntosDisponibles: s.puntosDisponibles - puntos });
  return { descuento, puntosRestantes: s.puntosDisponibles - puntos };
}
