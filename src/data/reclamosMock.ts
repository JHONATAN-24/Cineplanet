// ============================================================
// Seed de 30 reclamos/quejas distribuidos en las 8 sedes
// ============================================================
import type {
  Reclamo, MotivoReclamo, EstadoReclamo, ResultadoReclamo,
  HistorialReclamo, RespuestaReclamo,
} from '../types';
import { SEDES_CATALOGO } from './sedesCatalogo';

// ── Catálogo de motivos ───────────────────────────────────────
export const MOTIVOS_RECLAMO: MotivoReclamo[] = [
  { id: 'mot-01', descripcion: 'Cobro sin entrega de entrada' },
  { id: 'mot-02', descripcion: 'Cobro duplicado' },
  { id: 'mot-03', descripcion: 'Demora en reembolso' },
  { id: 'mot-04', descripcion: 'Mala atención al cliente' },
  { id: 'mot-05', descripcion: 'Producto en mal estado' },
  { id: 'mot-06', descripcion: 'Problema con la sala o proyección' },
  { id: 'mot-07', descripcion: 'Publicidad engañosa' },
  { id: 'mot-08', descripcion: 'Problema con la compra virtual' },
  { id: 'mot-09', descripcion: 'Otros' },
];

// PRNG determinista
function mulberry32(seed: number) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(55443322);
const rint = (a: number, b: number) => Math.floor(rnd() * (b - a + 1)) + a;
const pick = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];

const NOMBRES_C = ['Juan','María','Carlos','Ana','Luis','Rosa','Pedro','Carmen','Diego','Lucía'];
const APELLIDOS_C = ['Pérez','García','Quispe','López','Ramírez','Torres','Flores','Ccari','Cruz','Ramos'];
const DETALLES = [
  'Realicé la compra en la web y se descontó el monto de mi tarjeta pero no recibí las entradas.',
  'Al llegar al cine me informaron que no constaba mi compra pese a haber pagado.',
  'El combo que ordené llegó con productos faltantes y no me lo repusieron.',
  'La sala de proyección tuvo problemas de audio durante toda la película y no recibí respuesta del personal.',
  'El personal de caja me trató con falta de respeto y no resolvió mi problema.',
  'Se cobró el doble del precio publicado en la página web.',
  'No se aplicó el descuento de la promoción vigente al momento de la compra.',
  'El pedido del combo fue diferente a lo que se muestra en el menú.',
];
const PEDIDOS = [
  'Solicito la devolución del importe cobrado a mi tarjeta.',
  'Solicito la emisión de las entradas o el reembolso correspondiente.',
  'Solicito la reposición del producto faltante o el reembolso.',
  'Solicito disculpas formales y medidas correctivas.',
  'Solicito la devolución de la diferencia cobrada en exceso.',
];

// ── Días hábiles → ms (aprox) ─────────────────────────────────
// 15 días hábiles × 8 h × 3600 s × 1000 ms ≈ 15 × 86400000 * 5/7
const PLAZO_MS = 15 * 86400000 * (5 / 7);

function genCorrelativo(n: number, year = 2026): string {
  return `LR-${year}-${String(n).padStart(6, '0')}`;
}

function genFechaAtras(diasMax: number): string {
  const ms = rint(0, diasMax) * 86400000 + rint(0, 23) * 3600000;
  return new Date(Date.now() - ms).toISOString();
}

function genHistorial(id: string, estado: EstadoReclamo, fechaBase: string): HistorialReclamo[] {
  const h: HistorialReclamo[] = [{
    id: `hist-${id}-1`,
    reclamoId: id,
    estadoNuevo: 'Registrado',
    fecha: fechaBase,
    usuarioId: 'sistema',
    usuarioNombre: 'Sistema',
    comentario: 'Reclamo registrado desde el portal.',
  }];
  if (['En atención','Respondido','Cerrado'].includes(estado)) {
    h.push({
      id: `hist-${id}-2`, reclamoId: id,
      estadoAnterior: 'Registrado', estadoNuevo: 'En atención',
      fecha: new Date(new Date(fechaBase).getTime() + rint(60, 1440) * 60000).toISOString(),
      usuarioId: 'usr-sede', usuarioNombre: 'Responsable de sede',
      comentario: 'Caso asignado al responsable de la sede para revisión.',
    });
  }
  if (['Respondido','Cerrado'].includes(estado)) {
    h.push({
      id: `hist-${id}-3`, reclamoId: id,
      estadoAnterior: 'En atención', estadoNuevo: 'Respondido',
      fecha: new Date(new Date(fechaBase).getTime() + rint(1440, 7200) * 60000).toISOString(),
      usuarioId: 'usr-sede', usuarioNombre: 'Responsable de sede',
      comentario: 'Respuesta formal emitida y enviada al consumidor.',
    });
  }
  if (estado === 'Cerrado') {
    h.push({
      id: `hist-${id}-4`, reclamoId: id,
      estadoAnterior: 'Respondido', estadoNuevo: 'Cerrado',
      fecha: new Date(new Date(fechaBase).getTime() + rint(7200, 14400) * 60000).toISOString(),
      usuarioId: 'usr-sede', usuarioNombre: 'Responsable de sede',
      comentario: 'Reclamo cerrado tras confirmación del consumidor.',
    });
  }
  return h;
}

function genReclamo(n: number): Reclamo {
  const sede = pick(SEDES_CATALOGO);
  const motivo = pick(MOTIVOS_RECLAMO);
  const tipo: Reclamo['tipo'] = rnd() < 0.7 ? 'Reclamo' : 'Queja';
  const diasAtras = rint(1, 60);
  const fechaRegistro = genFechaAtras(diasAtras);
  const fechaLimite = new Date(new Date(fechaRegistro).getTime() + PLAZO_MS).toISOString();

  const r = rnd();
  let estado: EstadoReclamo;
  let resultado: ResultadoReclamo = 'Pendiente';
  let respuesta: RespuestaReclamo | undefined;

  if (diasAtras > 20) {
    if (r < 0.4) { estado = 'Cerrado'; resultado = 'Resuelto'; }
    else if (r < 0.65) { estado = 'Cerrado'; resultado = 'No resuelto'; }
    else if (r < 0.85) { estado = 'Respondido'; resultado = 'Resuelto'; }
    else { estado = 'En atención'; }
  } else if (diasAtras > 5) {
    if (r < 0.3) { estado = 'Respondido'; resultado = 'Resuelto'; }
    else if (r < 0.6) { estado = 'En atención'; }
    else { estado = 'Registrado'; }
  } else {
    estado = r < 0.5 ? 'Registrado' : 'En atención';
  }

  if (['Respondido','Cerrado'].includes(estado)) {
    const fechaResp = new Date(new Date(fechaRegistro).getTime() + rint(1440, 7200) * 60000).toISOString();
    const dentroDePlazo = new Date(fechaResp) < new Date(fechaLimite);
    respuesta = {
      id: `resp-${n}`,
      reclamoId: genCorrelativo(n),
      texto: `Estimado/a consumidor/a, hemos revisado su ${tipo.toLowerCase()} y procedemos a informarle las acciones tomadas para la atención de su caso.`,
      resultado: resultado === 'Resuelto' ? 'Resuelto' : 'No resuelto',
      accionesTomadas: resultado === 'Resuelto'
        ? 'Se procesó el reembolso/compensación correspondiente.'
        : 'Se revisó el caso; lamentamos no poder atender la solicitud en esta oportunidad.',
      fecha: fechaResp,
      usuarioId: 'usr-sede',
      usuarioNombre: 'Responsable de sede',
    };
    if (dentroDePlazo === undefined) { /* noop */ }
  }

  const id = genCorrelativo(n);
  return {
    id,
    tipo,
    bienContratado: rnd() < 0.7 ? 'Servicio' : 'Producto',
    montoReclamado: tipo === 'Reclamo' ? +(rint(20, 300) + rnd() * 0.9).toFixed(2) : undefined,
    motivoId: motivo.id,
    detalle: pick(DETALLES),
    pedidoConsumidor: pick(PEDIDOS),
    sedeId: sede.id,
    esCompraVirtual: rnd() < 0.25,
    consumidor: {
      nombreCompleto: `${pick(NOMBRES_C)} ${pick(APELLIDOS_C)} ${pick(APELLIDOS_C)}`,
      tipoDocumento: 'DNI',
      numeroDocumento: String(rint(10000000, 99999999)),
      correo: `consumidor${n}@correo.com`,
      telefono: `9${rint(10000000, 99999999)}`,
    },
    consentimientoDatos: true,
    estado,
    resultado,
    respuesta,
    historial: genHistorial(id, estado, fechaRegistro),
    fechaRegistro,
    fechaLimite,
    respondidoDentroDePlazo: respuesta
      ? new Date(respuesta.fecha) < new Date(fechaLimite)
      : undefined,
  };
}

export const RECLAMOS_SEED: Reclamo[] = Array.from({ length: 30 }, (_, i) => genReclamo(i + 1));

// Contador global para nuevos reclamos creados en sesión
export let CONTADOR_RECLAMOS = 30;
export function siguienteCorrelativo(year = 2026): string {
  CONTADOR_RECLAMOS += 1;
  return `LR-${year}-${String(CONTADOR_RECLAMOS).padStart(6, '0')}`;
}
