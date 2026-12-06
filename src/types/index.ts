// ============================================================
// Tipos e interfaces del dominio — Cineplanet ServiceDesk
// ============================================================

// ── Roles ─────────────────────────────────────────────────────
export type Rol = 'cliente' | 'responsable_sede' | 'administrador' | 'empleado';

// ── Usuario ───────────────────────────────────────────────────
export interface Usuario {
  id: string;
  nombre: string;
  correo: string;
  passwordHash: string;
  rol: Rol;
  activo: boolean;
  fechaCreacion: string; // ISO 8601
  telefono?: string;
  sedeId?: string;       // obligatorio para responsable_sede
  avatar?: string;
}

// ── Sede ──────────────────────────────────────────────────────
export interface Sede {
  id: string;
  nombre: string;              // nombre comercial del cine
  departamento: string;
  ciudad: string;
  direccionReferencial: string;
  correoResponsable: string;
  activo: boolean;
}

// ── Proveedor (Cineplex S.A.) ─────────────────────────────────
export interface DatosProveedor {
  razonSocial: string;         // "Cineplex S.A."
  nombreComercial: string;     // "Cineplanet"
  ruc: string;                 // "POR CONFIRMAR"
  domicilio: string;           // "POR CONFIRMAR"
}

// ── Función de trabajador (enum) ──────────────────────────────
export type FuncionTrabajador =
  | 'Limpieza'
  | 'Cajero/a'
  | 'Portero/a'
  | 'Dependiente de confitería'
  | 'Colaborador multifuncional';

// ── Trabajador ────────────────────────────────────────────────
export interface Trabajador {
  id: string;
  sedeId: string;
  nombreCompleto: string;
  dni: string;
  funcion: FuncionTrabajador;
  turno: 'Mañana' | 'Tarde' | 'Noche' | 'Rotativo';
  activo: boolean;
}

// ── Motivo de reclamo ─────────────────────────────────────────
export interface MotivoReclamo {
  id: string;
  descripcion: string;
}

// ── Estado del reclamo ────────────────────────────────────────
export type EstadoReclamo =
  | 'Registrado'
  | 'En atención'
  | 'Respondido'
  | 'Cerrado';

export type ResultadoReclamo = 'Resuelto' | 'No resuelto' | 'Pendiente';

// ── Evidencia adjunta ─────────────────────────────────────────
export interface EvidenciaAdjunta {
  nombre: string;
  tipo: string;        // MIME type
  tamanoBytes: number;
  vistaPrevia?: string; // base64 o URL object
}

// ── Consumidor en el reclamo ──────────────────────────────────
export interface ConsumidorReclamo {
  nombreCompleto: string;
  tipoDocumento: 'DNI' | 'CE';
  numeroDocumento: string;
  correo: string;
  telefono: string;
  direccion?: string;
  esRepresentanteDesMenor?: boolean;
}

// ── Respuesta formal ─────────────────────────────────────────
export interface RespuestaReclamo {
  id: string;
  reclamoId: string;
  texto: string;
  resultado: 'Resuelto' | 'No resuelto';
  accionesTomadas: string;
  fecha: string;
  usuarioId: string;
  usuarioNombre: string;
}

// ── Entrada del historial del reclamo ─────────────────────────
export interface HistorialReclamo {
  id: string;
  reclamoId: string;
  estadoAnterior?: EstadoReclamo;
  estadoNuevo: EstadoReclamo;
  fecha: string;
  usuarioId: string;
  usuarioNombre: string;
  comentario?: string;
  esNotaInterna?: boolean;
}

// ── Reclamo / Queja (Libro de Reclamaciones) ──────────────────
export interface Reclamo {
  id: string;                      // LR-YYYY-000001
  tipo: 'Reclamo' | 'Queja';
  bienContratado: 'Producto' | 'Servicio';
  montoReclamado?: number;         // S/, solo para reclamos
  motivoId: string;
  detalle: string;
  pedidoConsumidor: string;
  sedeId: string;                  // "virtual" para compra virtual
  esCompraVirtual: boolean;
  consumidor: ConsumidorReclamo;
  consentimientoDatos: boolean;
  evidencia?: EvidenciaAdjunta;
  estado: EstadoReclamo;
  resultado: ResultadoReclamo;
  respuesta?: RespuestaReclamo;
  historial: HistorialReclamo[];
  fechaRegistro: string;           // ISO 8601
  fechaLimite: string;             // calculada al registrar
  ticketId?: string;               // vínculo a Incidencia de cobro no reflejado
  fechaRespuesta?: string;
  respondidoDentroDePlazo?: boolean;
  clienteId?: string;              // id del usuario logueado que lo registró
}

// ── Verificación de salud del formulario ─────────────────────
export type EstadoVerificacion = 'ok' | 'error' | 'pendiente';

export interface VerificacionFormulario {
  id: string;
  fecha: string;
  estado: EstadoVerificacion;
  mensaje: string;
  duracionMs?: number;
}

// ── Configuración de plazos ───────────────────────────────────
export interface ConfigPlazos {
  // POR VERIFICAR en la norma vigente — valor provisional
  diasHabilesRespuesta: number;    // default: 15
  diasHabilesAlertaPrevia: number; // default: 3
}

// ══════════════════════════════════════════════════════════════
// Tipos existentes mantenidos (tickets de cobros no reflejados)
// ══════════════════════════════════════════════════════════════

export type EstadoIncidencia =
  | 'Registrado'
  | 'En Validación'
  | 'Conciliado'
  | 'Reembolsado'
  | 'Cerrado'
  | 'Escalado';

export type Prioridad = 'Baja' | 'Media' | 'Alta' | 'Crítica';
export type Pasarela = 'Niubiz' | 'Izipay';
export type TipoProducto = 'Entradas' | 'Combos' | 'Ambos';

export type ResultadoConciliacion =
  | 'Conciliado'
  | 'Reembolso'
  | 'Revisión Manual'
  | 'Pendiente';

export interface Transaccion {
  id: string;
  numerOperacion: string;
  pasarela: Pasarela;
  monto: number;
  ultimosCuatroDigitos: string;
  fechaTransaccion: string;
  cine: string;
  pelicula: string;
  fechaFuncion: string;
  tipoProducto: TipoProducto;
}

export interface Conciliacion {
  id: string;
  ticketId: string;
  fechaInicio: string;
  fechaFin?: string;
  resultado: ResultadoConciliacion;
  codigoQR?: string;
  mensajeResultado: string;
  intentos: number;
  duracionMs?: number;
}

export interface HistorialEstado {
  id: string;
  ticketId: string;
  estadoAnterior?: EstadoIncidencia;
  estadoNuevo: EstadoIncidencia;
  fecha: string;
  usuarioId: string;
  usuarioNombre: string;
  comentario?: string;
}

export interface LogAuditoria {
  id: string;
  ticketId: string;
  usuarioId: string;
  usuarioNombre: string;
  accion: string;
  detalle?: string;
  estadoAnterior?: EstadoIncidencia;
  estadoNuevo?: EstadoIncidencia;
  fecha: string;
}

export interface EncuestaSatisfaccion {
  id: string;
  ticketId: string;
  usuarioId: string;
  calificacion: 1 | 2 | 3 | 4 | 5;
  comentario?: string;
  fecha: string;
}

export interface Incidencia {
  id: string;
  clienteId: string;
  clienteNombre: string;
  clienteDni: string;
  clienteCorreo: string;
  clienteTelefono: string;
  transaccion: Transaccion;
  descripcion: string;
  estado: EstadoIncidencia;
  prioridad: Prioridad;
  asignadoA?: string;
  asignadoNombre?: string;
  fechaCreacion: string;
  fechaActualizacion: string;
  fechaCierre?: string;
  slaObjetivo: number;
  tiempoResolucion?: number;
  slaVencido: boolean;
  conciliacion?: Conciliacion;
  historial: HistorialEstado[];
  logsAuditoria: LogAuditoria[];
  notasInternas?: string;
  encuesta?: EncuestaSatisfaccion;
  escaladoA?: string;
  nivelEscalado?: 1 | 2;
}

export type CategoriaFAQ = 'Pagos' | 'Entradas/QR' | 'Reembolsos' | 'Combos';

export interface ArticuloFAQ {
  id: string;
  titulo: string;
  contenido: string;
  categoria: CategoriaFAQ;
  tags: string[];
  vistas: number;
  util: number;
}

// Motor (mantenido internamente, sin UI de config)
export interface ReglasMotor {
  activo: boolean;
  umbralReembolsoAutomatico: number;
  timeoutSegundos: number;
  probabilidadConciliacion: number;
  probabilidadReembolso: number;
}

export interface KpiData {
  mttrPromedio: number;
  disponibilidad: number;
  csat: number;
  conciliacionAutomatica: number;
  deflexionAutoservicio: number;
  // Nuevos KPIs de reclamos
  totalReclamos: number;
  reclamosPorVencer: number;
  pctRespondidosEnPlazo: number;
  pctSolucionados: number;
  tiempoPromedioRespuestaHoras: number;
}

export interface DataPoint {
  fecha: string;
  valor: number;
  etiqueta?: string;
}

export interface ApiResponse<T> {
  data: T;
  ok: boolean;
  mensaje?: string;
}

export interface LoginCredenciales {
  correo: string;
  password: string;
}

export interface SesionActiva {
  usuario: Usuario;
  token: string;
  expiracion: string;
}

export interface FiltrosBandeja {
  estado?: EstadoIncidencia | '';
  prioridad?: Prioridad | '';
  pasarela?: Pasarela | '';
  busqueda?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  pagina: number;
  porPagina: number;
}

export interface FiltrosReclamo {
  estado?: EstadoReclamo | '';
  tipo?: 'Reclamo' | 'Queja' | '';
  motivoId?: string;
  sedeId?: string;
  busqueda?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  pagina: number;
  porPagina: number;
}
