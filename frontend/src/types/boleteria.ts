// ============================================================
// Tipos del módulo Boletería / Taquilla (POS)
// Prototipo académico — datos simulados
// ============================================================

// ── Películas ─────────────────────────────────────────────────
export type ClasificacionPelicula = 'ATP' | 'PG' | '+14' | '+18';
export type FormatoFuncion = '2D' | '3D' | 'IMAX';

export interface PeliculaBoleteria {
  id: string;
  titulo: string;
  duracionMin: number;
  clasificacion: ClasificacionPelicula;
  sinopsis: string;
  formatos: FormatoFuncion[];
  idioma: 'Español' | 'Subtitulada';
  genero: string;
  activo: boolean;
}

// ── Salas ──────────────────────────────────────────────────────
export interface Sala {
  id: string;
  sedeId: string;
  nombre: string;        // "Sala 1", "IMAX", etc.
  formatos: FormatoFuncion[];
  filas: string[];       // ['A','B',…,'J']
  columnas: number;      // 10–14
  pasillos: number[];    // índices de columna que son pasillo (1-indexed)
  butacasAccesibilidad: string[]; // ['A1','A2'] etc.
  capacidad: number;
}

// ── Butacas ────────────────────────────────────────────────────
export type EstadoButaca = 'libre' | 'ocupada' | 'bloqueada' | 'seleccionada' | 'accesibilidad';

export interface Butaca {
  id: string;        // 'A1', 'B10', etc.
  fila: string;
  columna: number;
  esPasillo: boolean;
  esAccesibilidad: boolean;
}

// ── Funciones ──────────────────────────────────────────────────
export interface Funcion {
  id: string;
  sedeId: string;
  salaId: string;
  peliculaId: string;
  formato: FormatoFuncion;
  idioma: 'Español' | 'Subtitulada';
  fechaHora: string;         // ISO 8601
  butacasOcupadas: string[]; // IDs de butacas
  activa: boolean;
}

// ── Bloqueo temporal de butacas ─────────────────────────────────
export interface BloqueoButaca {
  funcionId: string;
  butacaId: string;
  sesionId: string;          // ID del terminal/empleado
  expira: string;            // ISO 8601
}

// ── Tarifas ────────────────────────────────────────────────────
export type TipoEntrada = 'General' | 'Niño' | 'Adulto mayor';

export interface Tarifa {
  id: string;
  sedeId: string;
  tipoEntrada: TipoEntrada;
  formato: FormatoFuncion;
  precio: number;            // S/
}

// ── Promociones y cupones ───────────────────────────────────────
export type TipoPromocion = 'porcentaje' | 'monto_fijo' | 'puntos';

export interface Promocion {
  id: string;
  codigo: string;
  descripcion: string;
  tipo: TipoPromocion;
  valor: number;             // % o S/
  vigenciaHasta: string;     // ISO 8601
  usosMax: number;
  usosActuales: number;
  activo: boolean;
  condiciones?: string;
}

// ── Socio programa de lealtad ──────────────────────────────────
export interface SocioLealtad {
  id: string;
  dni: string;
  nombre: string;
  puntosDisponibles: number;
  valorPunto: number;        // S/ por punto
}

// ── Compras web (canje) ────────────────────────────────────────
export type EstadoCompraWeb = 'Pendiente' | 'Canjeada' | 'Anulada';

export interface CompraWeb {
  id: string;
  codigo: string;            // WEB-XXXXXX
  sedeId: string;
  funcionId: string;
  butacas: string[];
  nombreComprador: string;
  dniComprador: string;      // se muestra enmascarado
  correoComprador: string;
  montoTotal: number;
  estado: EstadoCompraWeb;
  fechaCompra: string;
  fechaCanje?: string;
  empleadoCanje?: string;
}

// ── Turno de caja ─────────────────────────────────────────────
export type EstadoCaja = 'cerrada' | 'abierta' | 'cerrada_hoy';

export interface TurnoCaja {
  id: string;
  sedeId: string;
  empleadoId: string;
  empleadoNombre: string;
  fondoInicial: number;
  desgloseFondo?: DesgloseDenominacion[];
  fechaApertura: string;
  fechaCierre?: string;
  efectivoContado?: number;
  efectivoEsperado?: number;
  diferencia?: number;
  observacionCierre?: string;
  estado: 'abierto' | 'cerrado';
  numeroBoletoInicial?: string;
  numeroBoletoCierre?: string;
}

export interface DesgloseDenominacion {
  denominacion: number;      // S/ 10, 20, 50, 100, 200
  cantidad: number;
}

// ── Movimientos de caja ────────────────────────────────────────
export type TipoMovimiento = 'venta' | 'devolucion' | 'ingreso' | 'retiro' | 'apertura' | 'cierre';
export type MetodoPago = 'efectivo' | 'tarjeta' | 'billetera';

export interface MovimientoCaja {
  id: string;
  turnoId: string;
  tipo: TipoMovimiento;
  monto: number;
  metodoPago?: MetodoPago;
  ventaId?: string;
  motivo?: string;
  fecha: string;
  empleadoId: string;
}

// ── Venta ──────────────────────────────────────────────────────
export type EstadoVenta = 'activa' | 'anulada' | 'canje_web';

export interface Venta {
  id: string;
  turnoId: string;
  sedeId: string;
  empleadoId: string;
  funcionId: string;
  detalles: DetalleVenta[];
  subtotal: number;
  descuento: number;
  total: number;
  igvReferencial: number;
  pagos: Pago[];
  comprobante?: Comprobante;
  promocionAplicada?: string;
  dniCliente?: string;
  nombreCliente?: string;
  correoCliente?: string;
  estado: EstadoVenta;
  fecha: string;
  compraWebId?: string;
}

export interface DetalleVenta {
  id: string;
  ventaId: string;
  butacaId: string;
  tipoEntrada: TipoEntrada;
  precio: number;
  numeroBoleto: string;      // B001-000001
  codigoQR: string;
  canjeado?: boolean;
  fechaCanje?: string;
}

// ── Pago ───────────────────────────────────────────────────────
export interface Pago {
  id: string;
  ventaId: string;
  metodo: MetodoPago;
  monto: number;
  // Efectivo
  montoRecibido?: number;
  vuelto?: number;
  // Tarjeta
  tipoTarjeta?: 'debito' | 'credito';
  ultimos4?: string;
  numOperacion?: string;
  // Billetera
  tipoWallet?: 'Yape' | 'Plin';
  codigoOperacion?: string;
  aprobado: boolean;
}

// ── Comprobante ───────────────────────────────────────────────
export interface Comprobante {
  id: string;
  serie: string;             // B001
  correlativo: number;
  ventaId: string;
  fecha: string;
  tipo: 'boleta' | 'nota_anulacion';
}

// ── Anulación / cambio ────────────────────────────────────────
export type MotivoAnulacion =
  | 'inconveniente_tecnico'
  | 'error_de_venta'
  | 'funcion_cancelada'
  | 'solicitud_cliente'
  | 'otro';

export interface AnulacionCambio {
  id: string;
  ventaId: string;
  turnoId: string;
  empleadoId: string;
  empleadoNombre: string;
  supervisorPin: string;     // se valida contra seed, no se guarda en claro
  motivo: MotivoAnulacion;
  observacion: string;
  tipo: 'anulacion' | 'cambio';
  nuevaVentaId?: string;     // si es cambio
  montoDevuelto?: number;
  montoCobrado?: number;
  metodoPago: MetodoPago;
  fecha: string;
  comprobante?: Comprobante;
}
