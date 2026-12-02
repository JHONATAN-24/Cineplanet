// ============================================================
// Servicio de sedes y personal
// ============================================================
import type { Sede, Trabajador } from '../types';
import { KEYS, leerLS } from './storageService';
import { delay } from '../utils/delay';

export async function listarSedes(): Promise<Sede[]> {
  await delay(200, 400);
  return leerLS<Sede[]>(KEYS.sedes) ?? [];
}

export async function obtenerSede(id: string): Promise<Sede | null> {
  await delay(150, 300);
  const sedes = leerLS<Sede[]>(KEYS.sedes) ?? [];
  return sedes.find((s) => s.id === id) ?? null;
}

export async function buscarSedes(termino: string): Promise<Sede[]> {
  await delay(150, 300);
  const sedes = leerLS<Sede[]>(KEYS.sedes) ?? [];
  if (!termino.trim()) return sedes;
  const q = termino.toLowerCase();
  return sedes.filter(
    (s) =>
      s.nombre.toLowerCase().includes(q) ||
      s.ciudad.toLowerCase().includes(q) ||
      s.departamento.toLowerCase().includes(q)
  );
}

export async function listarTrabajadores(sedeId?: string): Promise<Trabajador[]> {
  await delay(200, 400);
  const all = leerLS<Trabajador[]>(KEYS.trabajadores) ?? [];
  return sedeId ? all.filter((t) => t.sedeId === sedeId) : all;
}

export async function agregarTrabajador(trabajador: Trabajador): Promise<Trabajador> {
  await delay(300, 500);
  const all = leerLS<Trabajador[]>(KEYS.trabajadores) ?? [];
  const actualizado = [...all, trabajador];
  localStorage.setItem(KEYS.trabajadores, JSON.stringify(actualizado));
  return trabajador;
}

export async function eliminarTrabajador(id: string): Promise<void> {
  await delay(200, 400);
  const all = leerLS<Trabajador[]>(KEYS.trabajadores) ?? [];
  localStorage.setItem(KEYS.trabajadores, JSON.stringify(all.filter((t) => t.id !== id)));
}

export async function actualizarTrabajador(trabajador: Trabajador): Promise<Trabajador> {
  await delay(200, 400);
  const all = leerLS<Trabajador[]>(KEYS.trabajadores) ?? [];
  localStorage.setItem(KEYS.trabajadores, JSON.stringify(all.map((t) => t.id === trabajador.id ? trabajador : t)));
  return trabajador;
}
