import type { PeliculaBoleteria, Sala, Funcion, Tarifa } from '../../types/boleteria';
import { BKEYS, leerLS } from '../storageBoleteria';
import { delay } from '../../utils/delay';

export async function listarPeliculas(sedeId: string): Promise<PeliculaBoleteria[]> {
  await delay(200, 400);
  const funciones = leerLS<Funcion[]>(BKEYS.funciones) ?? [];
  const pelIds = new Set(funciones.filter(f => f.sedeId === sedeId && f.activa).map(f => f.peliculaId));
  const todas = leerLS<PeliculaBoleteria[]>(BKEYS.peliculas) ?? [];
  return todas.filter(p => pelIds.has(p.id) && p.activo);
}

export async function obtenerPelicula(id: string): Promise<PeliculaBoleteria | null> {
  await delay(100, 200);
  const todas = leerLS<PeliculaBoleteria[]>(BKEYS.peliculas) ?? [];
  return todas.find(p => p.id === id) ?? null;
}

export async function listarSalas(sedeId: string): Promise<Sala[]> {
  await delay(100, 200);
  const todas = leerLS<Sala[]>(BKEYS.salas) ?? [];
  return todas.filter(s => s.sedeId === sedeId);
}

export async function listarFuncionesPorSede(sedeId: string, solo_hoy = false): Promise<Funcion[]> {
  await delay(200, 400);
  const todas = leerLS<Funcion[]>(BKEYS.funciones) ?? [];
  let filtradas = todas.filter(f => f.sedeId === sedeId && f.activa);
  if (solo_hoy) {
    const hoy = new Date().toISOString().slice(0, 10);
    filtradas = filtradas.filter(f => f.fechaHora.startsWith(hoy));
  }
  return filtradas.sort((a, b) => a.fechaHora.localeCompare(b.fechaHora));
}

export async function obtenerFuncion(id: string): Promise<Funcion | null> {
  await delay(100, 200);
  const todas = leerLS<Funcion[]>(BKEYS.funciones) ?? [];
  return todas.find(f => f.id === id) ?? null;
}

export async function listarTarifas(sedeId: string): Promise<Tarifa[]> {
  await delay(100, 200);
  const todas = leerLS<Tarifa[]>(BKEYS.tarifas) ?? [];
  return todas.filter(t => t.sedeId === sedeId);
}

/** Sincroniza las butacas ocupadas desde localStorage (simula socket) */
export function obtenerButacasOcupadasSync(funcionId: string): string[] {
  const todas = leerLS<Funcion[]>(BKEYS.funciones) ?? [];
  return todas.find(f => f.id === funcionId)?.butacasOcupadas ?? [];
}

/** Marca butacas como ocupadas definitivamente */
export function marcarButacasOcupadas(funcionId: string, butacas: string[]): void {
  const todas = leerLS<Funcion[]>(BKEYS.funciones) ?? [];
  const actualizado = todas.map(f =>
    f.id === funcionId
      ? { ...f, butacasOcupadas: [...new Set([...f.butacasOcupadas, ...butacas])] }
      : f
  );
  localStorage.setItem(BKEYS.funciones, JSON.stringify(actualizado));
  // Notificar a otras pestañas
  try { new BroadcastChannel('boleteria_funciones').postMessage({ tipo: 'actualizar', funcionId }); } catch { /* noop */ }
}

/** Libera butacas (anulación) */
export function liberarButacas(funcionId: string, butacas: string[]): void {
  const todas = leerLS<Funcion[]>(BKEYS.funciones) ?? [];
  const actualizado = todas.map(f =>
    f.id === funcionId
      ? { ...f, butacasOcupadas: f.butacasOcupadas.filter(b => !butacas.includes(b)) }
      : f
  );
  localStorage.setItem(BKEYS.funciones, JSON.stringify(actualizado));
  try { new BroadcastChannel('boleteria_funciones').postMessage({ tipo: 'actualizar', funcionId }); } catch { /* noop */ }
}
