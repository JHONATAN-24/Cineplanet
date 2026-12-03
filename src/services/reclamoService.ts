// ============================================================
// Servicio de Libro de Reclamaciones
// ============================================================
import type {
  Reclamo, EstadoReclamo, FiltrosReclamo,
  HistorialReclamo, RespuestaReclamo, ConfigPlazos,
} from '../types';
import {
  KEYS, leerLS, escribirLS,
  actualizarItemEnLS, agregarItemEnLS,
} from './storageService';
import { delay } from '../utils/delay';

// ── Configuración de plazos ───────────────────────────────────
// POR VERIFICAR en la norma vigente — valor provisional: 15 días hábiles
const DEFAULT_CONFIG: ConfigPlazos = {
  diasHabilesRespuesta: 15,   // ⚠ POR VERIFICAR
  diasHabilesAlertaPrevia: 3,
};

/** Calcula fecha límite añadiendo días hábiles (aprox.) */
export function calcularFechaLimite(desde: string): string {
  const cfg = obtenerConfigPlazos();
  const ms = cfg.diasHabilesRespuesta * 24 * 3600000 * (7 / 5);
  return new Date(new Date(desde).getTime() + ms).toISOString();
}

export function obtenerConfigPlazos(): ConfigPlazos {
  return leerLS<ConfigPlazos>(KEYS.configPlazos) ?? DEFAULT_CONFIG;
}

export async function guardarConfigPlazos(cfg: ConfigPlazos): Promise<void> {
  await delay(200, 400);
  escribirLS(KEYS.configPlazos, cfg);
}

// ── Contrador correlativo ─────────────────────────────────────
function siguienteCorrelativo(): string {
  const year = new Date().getFullYear();
  const actual = leerLS<number>(KEYS.contadorReclamos) ?? 30;
  const siguiente = actual + 1;
  escribirLS(KEYS.contadorReclamos, siguiente);
  return `LR-${year}-${String(siguiente).padStart(6, '0')}`;
}

// ── Consultas ─────────────────────────────────────────────────
export async function listarReclamos(): Promise<Reclamo[]> {
  await delay(300, 500);
  return leerLS<Reclamo[]>(KEYS.reclamos) ?? [];
}

export async function obtenerReclamo(id: string): Promise<Reclamo | null> {
  await delay(200, 400);
  const all = leerLS<Reclamo[]>(KEYS.reclamos) ?? [];
  return all.find((r) => r.id === id) ?? null;
}

export async function listarReclamosFiltrados(
  filtros: FiltrosReclamo
): Promise<{ items: Reclamo[]; total: number }> {
  await delay(300, 600);
  let all = leerLS<Reclamo[]>(KEYS.reclamos) ?? [];

  if (filtros.estado)   all = all.filter((r) => r.estado === filtros.estado);
  if (filtros.tipo)     all = all.filter((r) => r.tipo === filtros.tipo);
  if (filtros.motivoId) all = all.filter((r) => r.motivoId === filtros.motivoId);
  if (filtros.sedeId)   all = all.filter((r) => r.sedeId === filtros.sedeId);
  if (filtros.fechaDesde) all = all.filter((r) => r.fechaRegistro >= filtros.fechaDesde!);
  if (filtros.fechaHasta) all = all.filter((r) => r.fechaRegistro <= filtros.fechaHasta! + 'T23:59:59Z');
  if (filtros.busqueda) {
    const q = filtros.busqueda.toLowerCase();
    all = all.filter(
      (r) =>
        r.id.toLowerCase().includes(q) ||
        r.consumidor.nombreCompleto.toLowerCase().includes(q) ||
        r.consumidor.numeroDocumento.includes(q)
    );
  }

  all.sort((a, b) => b.fechaRegistro.localeCompare(a.fechaRegistro));
  const total = all.length;
  const inicio = (filtros.pagina - 1) * filtros.porPagina;
  return { items: all.slice(inicio, inicio + filtros.porPagina), total };
}

export async function listarReclamosPorCliente(correo: string, clienteId?: string): Promise<Reclamo[]> {
  await delay(300, 500);
  const all = leerLS<Reclamo[]>(KEYS.reclamos) ?? [];
  return all
    .filter((r) =>
      (clienteId && r.clienteId === clienteId) ||
      r.consumidor.correo.toLowerCase() === correo.toLowerCase()
    )
    .sort((a, b) => b.fechaRegistro.localeCompare(a.fechaRegistro));
}

export async function listarReclamosPorSede(sedeId: string): Promise<Reclamo[]> {
  await delay(300, 500);
  const all = leerLS<Reclamo[]>(KEYS.reclamos) ?? [];
  return all
    .filter((r) => r.sedeId === sedeId)
    .sort((a, b) => b.fechaRegistro.localeCompare(a.fechaRegistro));
}

// ── Creación ──────────────────────────────────────────────────
export async function crearReclamo(
  parcial: Omit<Reclamo, 'id' | 'fechaRegistro' | 'fechaLimite' | 'estado' | 'resultado' | 'historial' | 'respondidoDentroDePlazo'>
): Promise<Reclamo> {
  await delay(400, 700);
  const ahora = new Date().toISOString();
  const id = siguienteCorrelativo();
  const historial: HistorialReclamo[] = [
    {
      id: `hist-${id}-1`,
      reclamoId: id,
      estadoNuevo: 'Registrado',
      fecha: ahora,
      usuarioId: parcial.consumidor.correo,
      usuarioNombre: parcial.consumidor.nombreCompleto,
      comentario: 'Reclamo registrado desde el portal de autoservicio.',
    },
  ];
  const reclamo: Reclamo = {
    ...parcial,
    id,
    fechaRegistro: ahora,
    fechaLimite: calcularFechaLimite(ahora),
    estado: 'Registrado',
    resultado: 'Pendiente',
    historial,
  };
  agregarItemEnLS<Reclamo>(KEYS.reclamos, reclamo);
  return reclamo;
}

// ── Actualización de estado ───────────────────────────────────
export async function cambiarEstadoReclamo(
  reclamoId: string,
  nuevoEstado: EstadoReclamo,
  usuarioId: string,
  usuarioNombre: string,
  comentario?: string,
  esNotaInterna = false
): Promise<Reclamo> {
  await delay(300, 500);
  const all = leerLS<Reclamo[]>(KEYS.reclamos) ?? [];
  const reclamo = all.find((r) => r.id === reclamoId);
  if (!reclamo) throw new Error(`Reclamo ${reclamoId} no encontrado.`);

  const ahora = new Date().toISOString();
  const entrada: HistorialReclamo = {
    id: `hist-${reclamoId}-${reclamo.historial.length + 1}`,
    reclamoId,
    estadoAnterior: reclamo.estado,
    estadoNuevo: nuevoEstado,
    fecha: ahora,
    usuarioId,
    usuarioNombre,
    comentario,
    esNotaInterna,
  };

  const actualizado: Reclamo = {
    ...reclamo,
    estado: nuevoEstado,
    historial: [...reclamo.historial, entrada],
  };
  actualizarItemEnLS<Reclamo>(KEYS.reclamos, actualizado);
  return actualizado;
}

// ── Respuesta formal ──────────────────────────────────────────
export async function registrarRespuesta(
  reclamoId: string,
  datos: { texto: string; resultado: 'Resuelto' | 'No resuelto'; accionesTomadas: string },
  usuarioId: string,
  usuarioNombre: string
): Promise<Reclamo> {
  await delay(400, 600);
  const all = leerLS<Reclamo[]>(KEYS.reclamos) ?? [];
  const reclamo = all.find((r) => r.id === reclamoId);
  if (!reclamo) throw new Error(`Reclamo ${reclamoId} no encontrado.`);

  const ahora = new Date().toISOString();
  const dentroDePlazo = new Date(ahora) < new Date(reclamo.fechaLimite);

  const respuesta: RespuestaReclamo = {
    id: `resp-${reclamoId}`,
    reclamoId,
    ...datos,
    fecha: ahora,
    usuarioId,
    usuarioNombre,
  };

  const entradaHistorial: HistorialReclamo = {
    id: `hist-${reclamoId}-${reclamo.historial.length + 1}`,
    reclamoId,
    estadoAnterior: reclamo.estado,
    estadoNuevo: 'Respondido',
    fecha: ahora,
    usuarioId,
    usuarioNombre,
    comentario: `Respuesta formal registrada. Resultado: ${datos.resultado}.`,
  };

  const actualizado: Reclamo = {
    ...reclamo,
    estado: 'Respondido',
    resultado: datos.resultado,
    respuesta,
    fechaRespuesta: ahora,
    respondidoDentroDePlazo: dentroDePlazo,
    historial: [...reclamo.historial, entradaHistorial],
  };
  actualizarItemEnLS<Reclamo>(KEYS.reclamos, actualizado);
  return actualizado;
}

// ── Vincular a ticket de incidencia ──────────────────────────
export async function vincularTicket(reclamoId: string, ticketId: string): Promise<Reclamo> {
  await delay(200, 400);
  const all = leerLS<Reclamo[]>(KEYS.reclamos) ?? [];
  const reclamo = all.find((r) => r.id === reclamoId);
  if (!reclamo) throw new Error(`Reclamo ${reclamoId} no encontrado.`);
  const actualizado = { ...reclamo, ticketId };
  actualizarItemEnLS<Reclamo>(KEYS.reclamos, actualizado);
  return actualizado;
}

// ── KPIs de reclamos ─────────────────────────────────────────
export async function obtenerKpisReclamos() {
  await delay(200, 400);
  const all = leerLS<Reclamo[]>(KEYS.reclamos) ?? [];
  const ahora = new Date();

  const total = all.length;
  const porVencer = all.filter(
    (r) => !['Respondido','Cerrado'].includes(r.estado) &&
      new Date(r.fechaLimite) > ahora &&
      (new Date(r.fechaLimite).getTime() - ahora.getTime()) < 3 * 86400000
  ).length;

  const respondidos = all.filter((r) => ['Respondido','Cerrado'].includes(r.estado));
  const dentroPlazo = respondidos.filter((r) => r.respondidoDentroDePlazo === true).length;
  const pctEnPlazo = respondidos.length > 0 ? (dentroPlazo / respondidos.length) * 100 : 100;

  const resueltos = respondidos.filter((r) => r.resultado === 'Resuelto').length;
  const pctSolucionados = respondidos.length > 0 ? (resueltos / respondidos.length) * 100 : 0;

  // Tiempo promedio de respuesta en horas
  const conFechaRespuesta = respondidos.filter((r) => r.fechaRespuesta);
  const promedioHoras =
    conFechaRespuesta.length > 0
      ? conFechaRespuesta.reduce((s, r) => {
          const h =
            (new Date(r.fechaRespuesta!).getTime() - new Date(r.fechaRegistro).getTime()) /
            3600000;
          return s + h;
        }, 0) / conFechaRespuesta.length
      : 0;

  return {
    total,
    porVencer,
    pctEnPlazo: +pctEnPlazo.toFixed(1),
    pctSolucionados: +pctSolucionados.toFixed(1),
    promedioHoras: +promedioHoras.toFixed(1),
  };
}

// ── Distribución por sede ─────────────────────────────────────
export async function distribucionPorSede(): Promise<
  { sedeId: string; nombre: string; total: number; resueltos: number; pctEnPlazo: number }[]
> {
  await delay(200, 400);
  const all = leerLS<Reclamo[]>(KEYS.reclamos) ?? [];
  const sedes = leerLS<import('../types').Sede[]>(KEYS.sedes) ?? [];
  return sedes.map((s) => {
    const del = all.filter((r) => r.sedeId === s.id);
    const respondidos = del.filter((r) => ['Respondido','Cerrado'].includes(r.estado));
    const enPlazo = respondidos.filter((r) => r.respondidoDentroDePlazo).length;
    const resueltos = del.filter((r) => r.resultado === 'Resuelto').length;
    return {
      sedeId: s.id,
      nombre: s.nombre,
      total: del.length,
      resueltos,
      pctEnPlazo: respondidos.length > 0 ? +(enPlazo / respondidos.length * 100).toFixed(1) : 100,
    };
  });
}

// ── Motivos más frecuentes ────────────────────────────────────
export async function motivosFrecuentes(): Promise<{ motivoId: string; descripcion: string; total: number }[]> {
  await delay(200, 400);
  const all = leerLS<Reclamo[]>(KEYS.reclamos) ?? [];
  const { MOTIVOS_RECLAMO } = await import('../data/reclamosMock');
  const counts: Record<string, number> = {};
  all.forEach((r) => { counts[r.motivoId] = (counts[r.motivoId] ?? 0) + 1; });
  return Object.entries(counts)
    .map(([id, total]) => ({
      motivoId: id,
      descripcion: MOTIVOS_RECLAMO.find((m) => m.id === id)?.descripcion ?? id,
      total,
    }))
    .sort((a, b) => b.total - a.total);
}
