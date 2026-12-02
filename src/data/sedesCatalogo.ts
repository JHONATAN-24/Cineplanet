// ============================================================
// Catálogo de sedes de Cineplanet
// Datos de ejemplo para el prototipo, tomados de la web oficial
// de Cineplanet (www.cineplanet.com.pe).
// Fecha de consulta: noviembre de 2026
// NOTA: Direcciones marcadas como referenciales.
// ============================================================
import type { Sede, DatosProveedor, Trabajador, FuncionTrabajador } from '../types';

// ── Datos del proveedor ───────────────────────────────────────
export const DATOS_PROVEEDOR: DatosProveedor = {
  razonSocial:    'Cineplex S.A.',
  nombreComercial: 'Cineplanet',
  ruc:            'POR CONFIRMAR',   // pendiente verificación oficial
  domicilio:      'POR CONFIRMAR',   // pendiente verificación oficial
};

// ── 8 sedes reales ────────────────────────────────────────────
export const SEDES_CATALOGO: Sede[] = [
  {
    id: 'sede-001',
    nombre: 'Cineplanet San Miguel',
    departamento: 'Lima',
    ciudad: 'Lima',
    direccionReferencial: 'Centro Comercial Plaza San Miguel, San Miguel (referencial)',
    correoResponsable: 'sede@demo.com',
    activo: true,
  },
  {
    id: 'sede-002',
    nombre: 'Cineplanet Primavera',
    departamento: 'Lima',
    ciudad: 'Lima',
    direccionReferencial: 'Av. Angamos Este, Surquillo (referencial)',
    correoResponsable: 'primavera@cineplanet.com.pe',
    activo: true,
  },
  {
    id: 'sede-003',
    nombre: 'Cineplanet Callao',
    departamento: 'Callao',
    ciudad: 'Callao',
    direccionReferencial: 'Centro Comercial Real Plaza Callao, Callao (referencial)',
    correoResponsable: 'callao@cineplanet.com.pe',
    activo: true,
  },
  {
    id: 'sede-004',
    nombre: 'Cineplanet Real Plaza Arequipa',
    departamento: 'Arequipa',
    ciudad: 'Arequipa',
    direccionReferencial: 'Real Plaza Arequipa, Cayma (referencial)',
    correoResponsable: 'arequipa@cineplanet.com.pe',
    activo: true,
  },
  {
    id: 'sede-005',
    nombre: 'Cineplanet Cusco',
    departamento: 'Cusco',
    ciudad: 'Cusco',
    direccionReferencial: 'Real Plaza Cusco, Wanchaq (referencial)',
    correoResponsable: 'cusco@cineplanet.com.pe',
    activo: true,
  },
  {
    id: 'sede-006',
    nombre: 'Cineplanet Real Plaza Trujillo',
    departamento: 'La Libertad',
    ciudad: 'Trujillo',
    direccionReferencial: 'Real Plaza Trujillo, Trujillo (referencial)',
    correoResponsable: 'trujillo@cineplanet.com.pe',
    activo: true,
  },
  {
    id: 'sede-007',
    nombre: 'Cineplanet Real Plaza Piura',
    departamento: 'Piura',
    ciudad: 'Piura',
    direccionReferencial: 'Real Plaza Piura, Piura (referencial)',
    correoResponsable: 'piura@cineplanet.com.pe',
    activo: true,
  },
  {
    id: 'sede-008',
    nombre: 'Cineplanet Chiclayo',
    departamento: 'Lambayeque',
    ciudad: 'Chiclayo',
    direccionReferencial: 'Real Plaza Chiclayo, Chiclayo (referencial)',
    correoResponsable: 'chiclayo@cineplanet.com.pe',
    activo: true,
  },
];

// ── Funciones y turnos disponibles ───────────────────────────
const FUNCIONES: FuncionTrabajador[] = [
  'Limpieza',
  'Cajero/a',
  'Portero/a',
  'Dependiente de confitería',
  'Colaborador multifuncional',
];

const TURNOS: Trabajador['turno'][] = ['Mañana', 'Tarde', 'Noche', 'Rotativo'];

// PRNG determinista
function mulberry32(seed: number) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(99887766);
const pick = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];

const NOMBRES = [
  'Carlos','María','Luis','Ana','Jorge','Rosa','Pedro','Carmen',
  'Manuel','Lucia','Roberto','Patricia','Miguel','Gloria','Ricardo',
  'Silvia','Fernando','Elena','Antonio','Roxana',
];
const APELLIDOS = [
  'García','López','Martínez','Rodríguez','González','Pérez',
  'Sánchez','Ramírez','Flores','Torres','Díaz','Chávez',
  'Vega','Cruz','Ramos','Mendoza','Reyes','Quispe','Huanca','Ccari',
];

function dniAleatorio(): string {
  let d = '';
  for (let i = 0; i < 8; i++) d += Math.floor(rnd() * 10).toString();
  return d;
}

function genTrabajadores(sedeId: string, cantidad: number, inicio: number): Trabajador[] {
  return Array.from({ length: cantidad }, (_, i) => ({
    id: `trab-${sedeId}-${String(inicio + i).padStart(3, '0')}`,
    sedeId,
    nombreCompleto: `${pick(NOMBRES)} ${pick(APELLIDOS)} ${pick(APELLIDOS)}`,
    dni: dniAleatorio(),
    funcion: pick(FUNCIONES),
    turno: pick(TURNOS),
    activo: rnd() > 0.1,
  }));
}

// 8–15 trabajadores por sede
const CANTIDADES = [12, 10, 9, 11, 8, 13, 10, 15];

export const TRABAJADORES_SEED: Trabajador[] = SEDES_CATALOGO.flatMap((s, i) =>
  genTrabajadores(s.id, CANTIDADES[i], i * 20 + 1)
);
