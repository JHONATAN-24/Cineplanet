// ============================================================
// Seed de datos de Boletería / Taquilla
// Prototipo académico — datos completamente simulados
// ============================================================
import type {
  PeliculaBoleteria, Sala, Funcion, Tarifa,
  Promocion, SocioLealtad, CompraWeb, TurnoCaja,
  MovimientoCaja, Venta, DetalleVenta, Pago, Comprobante,
  BloqueoButaca,
} from '../types/boleteria';

// ── PRNG determinista ──────────────────────────────────────────
function mulberry32(seed: number) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261127);
const rint = (a: number, b: number) => Math.floor(rnd() * (b - a + 1)) + a;
const pick = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];

// ── Películas ──────────────────────────────────────────────────
export const PELICULAS_BOLETERIA: PeliculaBoleteria[] = [
  {
    id: 'pel-001', titulo: 'Horizonte Oscuro', duracionMin: 128,
    clasificacion: '+14', sinopsis: 'Un piloto de combate descubre una conspiración global al borde del colapso.',
    formatos: ['2D','3D'], idioma: 'Español', genero: 'Acción / Suspenso', activo: true,
  },
  {
    id: 'pel-002', titulo: 'El Último Portal', duracionMin: 115,
    clasificacion: 'PG', sinopsis: 'Un grupo de exploradores halla un portal interdimensional en los Andes peruanos.',
    formatos: ['2D','3D','IMAX'], idioma: 'Subtitulada', genero: 'Aventura / Ciencia ficción', activo: true,
  },
  {
    id: 'pel-003', titulo: 'Dragones del Sur', duracionMin: 102,
    clasificacion: 'ATP', sinopsis: 'Una niña descubre que su abuelo cuida a los últimos dragones de Sudamérica.',
    formatos: ['2D','3D'], idioma: 'Español', genero: 'Animación / Familia', activo: true,
  },
  {
    id: 'pel-004', titulo: 'Tormenta Digital', duracionMin: 118,
    clasificacion: '+14', sinopsis: 'Un hacker se convierte en el único capaz de detener un ciberataque mundial.',
    formatos: ['2D'], idioma: 'Subtitulada', genero: 'Thriller / Tecnología', activo: true,
  },
  {
    id: 'pel-005', titulo: 'Amor en Pausa', duracionMin: 95,
    clasificacion: 'PG', sinopsis: 'Dos personas se conocen en una app de citas y descubren que ya se cruzaron antes.',
    formatos: ['2D'], idioma: 'Español', genero: 'Comedia romántica', activo: true,
  },
  {
    id: 'pel-006', titulo: 'Proyecto Génesis', duracionMin: 142,
    clasificacion: '+18', sinopsis: 'Un científico crea vida artificial y pierde el control sobre su propia creación.',
    formatos: ['2D','IMAX'], idioma: 'Subtitulada', genero: 'Ciencia ficción / Drama', activo: true,
  },
];

// ── Sedes destino (sede-001 = San Miguel; añadimos 2 más) ──────
const SEDES_BOL = ['sede-001', 'sede-002', 'sede-003'];

// ── Salas (3–5 por sede) ───────────────────────────────────────
export const SALAS: Sala[] = [
  // Sede 001 — San Miguel
  { id: 'sala-001-1', sedeId: 'sede-001', nombre: 'Sala 1', formatos: ['2D'], filas: ['A','B','C','D','E','F','G','H'], columnas: 12, pasillos: [4,9], butacasAccesibilidad: ['A1','A2'], capacidad: 96 },
  { id: 'sala-001-2', sedeId: 'sede-001', nombre: 'Sala 2', formatos: ['2D','3D'], filas: ['A','B','C','D','E','F','G','H','I'], columnas: 14, pasillos: [5,10], butacasAccesibilidad: ['A1','A2'], capacidad: 126 },
  { id: 'sala-001-3', sedeId: 'sede-001', nombre: 'IMAX', formatos: ['IMAX','2D','3D'], filas: ['A','B','C','D','E','F','G','H','I','J'], columnas: 14, pasillos: [5,10], butacasAccesibilidad: ['A1','A2','A3'], capacidad: 140 },
  // Sede 002 — Primavera
  { id: 'sala-002-1', sedeId: 'sede-002', nombre: 'Sala 1', formatos: ['2D'], filas: ['A','B','C','D','E','F','G'], columnas: 10, pasillos: [4], butacasAccesibilidad: ['A1'], capacidad: 70 },
  { id: 'sala-002-2', sedeId: 'sede-002', nombre: 'Sala 2', formatos: ['2D','3D'], filas: ['A','B','C','D','E','F','G','H'], columnas: 12, pasillos: [4,9], butacasAccesibilidad: ['A1','A2'], capacidad: 96 },
  { id: 'sala-002-3', sedeId: 'sede-002', nombre: 'Sala VIP', formatos: ['2D','3D'], filas: ['A','B','C','D','E'], columnas: 10, pasillos: [4], butacasAccesibilidad: ['A1'], capacidad: 50 },
  // Sede 003 — Callao
  { id: 'sala-003-1', sedeId: 'sede-003', nombre: 'Sala 1', formatos: ['2D'], filas: ['A','B','C','D','E','F','G','H'], columnas: 12, pasillos: [4,9], butacasAccesibilidad: ['A1','A2'], capacidad: 96 },
  { id: 'sala-003-2', sedeId: 'sede-003', nombre: 'Sala 2 — 3D', formatos: ['3D'], filas: ['A','B','C','D','E','F','G','H','I'], columnas: 12, pasillos: [4,9], butacasAccesibilidad: ['A1','A2'], capacidad: 108 },
  { id: 'sala-003-3', sedeId: 'sede-003', nombre: 'Sala 3', formatos: ['2D'], filas: ['A','B','C','D','E','F'], columnas: 10, pasillos: [4], butacasAccesibilidad: ['A1'], capacidad: 60 },
  { id: 'sala-003-4', sedeId: 'sede-003', nombre: 'Sala 4 — IMAX', formatos: ['IMAX','3D'], filas: ['A','B','C','D','E','F','G','H','I','J'], columnas: 14, pasillos: [5,10], butacasAccesibilidad: ['A1','A2','A3'], capacidad: 140 },
];

// ── Genera butacas ocupadas aleatoriamente (20–45%) ────────────
function butacasOcupadasPara(sala: Sala): string[] {
  const todas: string[] = [];
  for (const fila of sala.filas) {
    for (let c = 1; c <= sala.columnas; c++) {
      if (!sala.pasillos.includes(c)) todas.push(`${fila}${c}`);
    }
  }
  const pct = 0.2 + rnd() * 0.25;
  return todas.filter(() => rnd() < pct);
}

// ── Funciones (hoy + próximos 3 días) ─────────────────────────
function generarFunciones(): Funcion[] {
  const funciones: Funcion[] = [];
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const horarios = ['14:00', '16:30', '19:00', '21:30'];
  let counter = 1;

  SEDES_BOL.forEach(sedeId => {
    const salas = SALAS.filter(s => s.sedeId === sedeId);
    for (let d = 0; d < 4; d++) {
      const fecha = new Date(hoy.getTime() + d * 86400000);
      const fechaStr = fecha.toISOString().slice(0, 10);
      salas.forEach(sala => {
        const hrsDisp = d === 0 ? horarios.slice(1) : horarios; // hoy solo tarde/noche
        hrsDisp.forEach(hora => {
          const pelicula = pick(PELICULAS_BOLETERIA.filter(p => p.formatos.some(f => sala.formatos.includes(f))));
          const formato = pick(sala.formatos.filter(f => pelicula.formatos.includes(f)));
          funciones.push({
            id: `fun-${String(counter).padStart(4, '0')}`,
            sedeId,
            salaId: sala.id,
            peliculaId: pelicula.id,
            formato,
            idioma: rnd() < 0.6 ? 'Español' : 'Subtitulada',
            fechaHora: `${fechaStr}T${hora}:00.000Z`,
            butacasOcupadas: d === 0 || rnd() < 0.5 ? butacasOcupadasPara(sala) : [],
            activa: true,
          });
          counter++;
        });
      });
    }
  });
  return funciones;
}

export const FUNCIONES: Funcion[] = generarFunciones();

// ── Tarifas ────────────────────────────────────────────────────
export const TARIFAS: Tarifa[] = SEDES_BOL.flatMap((sedeId, si) => {
  // Precios base ligeramente distintos por sede
  const base = { '2D': [22, 14, 14], '3D': [27, 18, 18], 'IMAX': [35, 24, 24] };
  const offset = si * 1; // +S/ por sede
  return (['General', 'Niño', 'Adulto mayor'] as const).flatMap((tipo, ti) =>
    (['2D', '3D', 'IMAX'] as const).map((fmt, fi) => ({
      id: `tar-${sedeId}-${tipo.replace(' ', '')}-${fmt}`,
      sedeId,
      tipoEntrada: tipo,
      formato: fmt,
      precio: base[fmt][ti] + offset + fi,
    }))
  );
});

// ── Promociones y cupones ──────────────────────────────────────
export const PROMOCIONES: Promocion[] = [
  {
    id: 'promo-001', codigo: 'LUNES15', descripcion: 'Descuento lunes 15%',
    tipo: 'porcentaje', valor: 15,
    vigenciaHasta: '2027-12-31T23:59:59Z',
    usosMax: 999, usosActuales: 42, activo: true,
    condiciones: 'Válido solo los lunes. No acumulable.',
  },
  {
    id: 'promo-002', codigo: 'CORP-DEMO', descripcion: 'Cupón corporativo — S/ 10 de descuento',
    tipo: 'monto_fijo', valor: 10,
    vigenciaHasta: '2027-06-30T23:59:59Z',
    usosMax: 100, usosActuales: 11, activo: true,
    condiciones: 'Solo personal de empresas convenio. Máx. 2 entradas.',
  },
  {
    id: 'promo-003', codigo: 'VERANO20', descripcion: 'Promo verano 20%',
    tipo: 'porcentaje', valor: 20,
    vigenciaHasta: '2027-03-31T23:59:59Z',
    usosMax: 500, usosActuales: 499, activo: true,
    condiciones: 'Solo entradas 2D.',
  },
  {
    id: 'promo-004', codigo: 'VENCIDO', descripcion: 'Cupón vencido (prueba)',
    tipo: 'monto_fijo', valor: 5,
    vigenciaHasta: '2026-01-01T00:00:00Z',
    usosMax: 50, usosActuales: 50, activo: false,
    condiciones: 'Vencido.',
  },
];

// ── Socios de lealtad ──────────────────────────────────────────
export const SOCIOS_LEALTAD: SocioLealtad[] = [
  { id: 'socio-001', dni: '71234567', nombre: 'Juan Quispe Mamani', puntosDisponibles: 350, valorPunto: 0.05 },
  { id: 'socio-002', dni: '44512398', nombre: 'María García López', puntosDisponibles: 1200, valorPunto: 0.05 },
  { id: 'socio-003', dni: '09876543', nombre: 'Carlos Torres Salas', puntosDisponibles: 80, valorPunto: 0.05 },
];

// ── Compras web de ejemplo ─────────────────────────────────────
function genCodigoWeb(n: number) { return `WEB-${String(n + 100000).slice(1)}`; }

export const COMPRAS_WEB: CompraWeb[] = (() => {
  const funs001 = FUNCIONES.filter(f => f.sedeId === 'sede-001').slice(0, 10);
  return [
    { id: 'cw-001', codigo: genCodigoWeb(1), sedeId: 'sede-001', funcionId: funs001[0]?.id ?? '', butacas: ['C3','C4'], nombreComprador: 'Rosa Mendoza', dniComprador: '71345678', correoComprador: 'rosa@correo.com', montoTotal: 44, estado: 'Pendiente', fechaCompra: new Date(Date.now() - 3600000).toISOString() },
    { id: 'cw-002', codigo: genCodigoWeb(2), sedeId: 'sede-001', funcionId: funs001[1]?.id ?? '', butacas: ['D7','D8','D9'], nombreComprador: 'Pedro Vega', dniComprador: '40123456', correoComprador: 'pedro@correo.com', montoTotal: 81, estado: 'Pendiente', fechaCompra: new Date(Date.now() - 7200000).toISOString() },
    { id: 'cw-003', codigo: genCodigoWeb(3), sedeId: 'sede-001', funcionId: funs001[0]?.id ?? '', butacas: ['E5'], nombreComprador: 'Ana Flores', dniComprador: '09345678', correoComprador: 'ana@correo.com', montoTotal: 22, estado: 'Canjeada', fechaCompra: new Date(Date.now() - 86400000).toISOString(), fechaCanje: new Date(Date.now() - 82000000).toISOString(), empleadoCanje: 'usr-004' },
    { id: 'cw-004', codigo: genCodigoWeb(4), sedeId: 'sede-001', funcionId: funs001[2]?.id ?? '', butacas: ['B2','B3'], nombreComprador: 'Luis Ramos', dniComprador: '12345678', correoComprador: 'luis@correo.com', montoTotal: 54, estado: 'Anulada', fechaCompra: new Date(Date.now() - 172800000).toISOString() },
    { id: 'cw-005', codigo: genCodigoWeb(5), sedeId: 'sede-002', funcionId: FUNCIONES.find(f => f.sedeId === 'sede-002')?.id ?? '', butacas: ['F1','F2'], nombreComprador: 'Carmen Díaz', dniComprador: '99887766', correoComprador: 'carmen@correo.com', montoTotal: 44, estado: 'Pendiente', fechaCompra: new Date(Date.now() - 1800000).toISOString() },
    { id: 'cw-006', codigo: genCodigoWeb(6), sedeId: 'sede-001', funcionId: funs001[3]?.id ?? '', butacas: ['H9','H10','H11'], nombreComprador: 'Jorge Ccari', dniComprador: '55443322', correoComprador: 'jorge@correo.com', montoTotal: 66, estado: 'Pendiente', fechaCompra: new Date(Date.now() - 900000).toISOString() },
    { id: 'cw-007', codigo: genCodigoWeb(7), sedeId: 'sede-001', funcionId: funs001[4]?.id ?? '', butacas: ['G6'], nombreComprador: 'Silvia Puma', dniComprador: '11223344', correoComprador: 'silvia@correo.com', montoTotal: 22, estado: 'Pendiente', fechaCompra: new Date(Date.now() - 500000).toISOString() },
    { id: 'cw-008', codigo: genCodigoWeb(8), sedeId: 'sede-001', funcionId: funs001[0]?.id ?? '', butacas: ['I12'], nombreComprador: 'Marco Chávez', dniComprador: '77665544', correoComprador: 'marco@correo.com', montoTotal: 22, estado: 'Pendiente', fechaCompra: new Date(Date.now() - 400000).toISOString() },
  ];
})();

// ── Turno histórico (turno anterior para contexto) ────────────
export const TURNO_HISTORICO: TurnoCaja = {
  id: 'turno-hist-001',
  sedeId: 'sede-001',
  empleadoId: 'usr-004',
  empleadoNombre: 'Empleado Demo',
  fondoInicial: 300,
  fechaApertura: new Date(Date.now() - 86400000 - 3600000 * 8).toISOString(),
  fechaCierre: new Date(Date.now() - 86400000).toISOString(),
  efectivoContado: 897,
  efectivoEsperado: 897,
  diferencia: 0,
  observacionCierre: 'Cuadre exacto.',
  estado: 'cerrado',
  numeroBoletoInicial: 'B001-000001',
  numeroBoletoCierre: 'B001-000018',
};

// Ventas históricas del turno anterior
export const VENTAS_HISTORICAS: Venta[] = (() => {
  const funs001 = FUNCIONES.filter(f => f.sedeId === 'sede-001').slice(0, 5);
  const ventas: Venta[] = [];
  let comp = 1;
  for (let i = 0; i < 8; i++) {
    const fun = pick(funs001);
    const detalle: DetalleVenta[] = [{
      id: `dv-hist-${i}-1`, ventaId: `venta-hist-${i}`,
      butacaId: `C${i + 1}`, tipoEntrada: 'General', precio: 22,
      numeroBoleto: `B001-${String(comp).padStart(6, '0')}`,
      codigoQR: `QR-hist-${i}`,
    }];
    comp++;
    const pago: Pago = { id: `pago-hist-${i}`, ventaId: `venta-hist-${i}`, metodo: pick(['efectivo', 'tarjeta'] as const), monto: 22, aprobado: true };
    const comprobante: Comprobante = { id: `comp-hist-${i}`, serie: 'B001', correlativo: i + 1, ventaId: `venta-hist-${i}`, fecha: new Date(Date.now() - 86400000 - rint(1, 7) * 3600000).toISOString(), tipo: 'boleta' };
    ventas.push({ id: `venta-hist-${i}`, turnoId: TURNO_HISTORICO.id, sedeId: 'sede-001', empleadoId: 'usr-004', funcionId: fun.id, detalles: detalle, subtotal: 22, descuento: 0, total: 22, igvReferencial: 3.36, pagos: [pago], comprobante, estado: 'activa', fecha: comprobante.fecha });
  }
  return ventas;
})();

// ── PIN del supervisor (demo) ──────────────────────────────────
// SOLO DEMO — en producción nunca se almacena en texto plano
export const SUPERVISOR_PIN_DEMO = '1234';
export const SUPERVISOR_SEDE: Record<string, string> = {
  'sede-001': '1234',
  'sede-002': '5678',
  'sede-003': '9012',
};

// ── Bloqueos vacíos al inicio ──────────────────────────────────
export const BLOQUEOS_INICIALES: BloqueoButaca[] = [];

// ── Contador de comprobantes ───────────────────────────────────
export const CONTADOR_COMPROBANTE_INICIAL = 18; // B001-000018 en el histórico
