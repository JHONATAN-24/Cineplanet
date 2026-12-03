// ============================================================
// Schemas de validación con Zod
// ============================================================
import { z } from 'zod';

// ══════════════════════════════════════════════════════════════
// REGLAS DE VALIDACIÓN COMUNES
// ══════════════════════════════════════════════════════════════

const dniPeruano = z.string()
  .length(8, 'El DNI debe tener exactamente 8 dígitos')
  .regex(/^\d{8}$/, 'El DNI solo debe contener números');

const telefonoPeruano = z.string()
  .length(9, 'El teléfono debe tener 9 dígitos')
  .regex(/^9\d{8}$/, 'El teléfono debe empezar con 9');

const correoElectronico = z.string()
  .email('Correo electrónico inválido')
  .toLowerCase();

const montoPositivo = z.number()
  .positive('El monto debe ser mayor a 0')
  .max(99999, 'El monto no puede exceder 99,999')
  .or(z.string().transform(val => parseFloat(val)));

const passwordSeguro = z.string()
  .min(6, 'La contraseña debe tener al menos 6 caracteres')
  .max(50, 'La contraseña no puede exceder 50 caracteres');

// ══════════════════════════════════════════════════════════════
// AUTH SCHEMAS
// ══════════════════════════════════════════════════════════════

export const loginSchema = z.object({
  correo: correoElectronico,
  password: z.string().min(1, 'La contraseña es requerida'),
});

export const registroSchema = z.object({
  nombre: z.string()
    .min(3, 'El nombre debe tener al menos 3 caracteres')
    .max(100, 'El nombre no puede exceder 100 caracteres')
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/, 'El nombre solo debe contener letras'),
  correo: correoElectronico,
  password: passwordSeguro,
  telefono: telefonoPeruano.optional(),
});

// ══════════════════════════════════════════════════════════════
// TICKET SCHEMAS
// ══════════════════════════════════════════════════════════════

export const crearTicketSchema = z.object({
  transaccion: z.object({
    numerOperacion: z.string()
      .min(6, 'El número de operación debe tener al menos 6 caracteres')
      .max(20, 'El número de operación no puede exceder 20 caracteres'),
    pasarela: z.enum(['Niubiz', 'Izipay'], {
      errorMap: () => ({ message: 'Pasarela inválida' }),
    }),
    monto: montoPositivo,
    ultimosCuatroDigitos: z.string()
      .length(4, 'Deben ser exactamente 4 dígitos')
      .regex(/^\d{4}$/, 'Solo números permitidos'),
    fechaTransaccion: z.string().datetime('Fecha de transacción inválida'),
    cine: z.string().min(1, 'El cine es requerido').max(100),
    pelicula: z.string().min(1, 'La película es requerida').max(200),
    fechaFuncion: z.string().datetime('Fecha de función inválida'),
    tipoProducto: z.enum(['Entradas', 'Combos', 'Ambos']),
    dni: dniPeruano.optional(),
  }),
  descripcion: z.string()
    .min(20, 'La descripción debe tener al menos 20 caracteres')
    .max(1000, 'La descripción no puede exceder 1000 caracteres'),
  prioridad: z.enum(['Baja', 'Media', 'Alta', 'Crítica']).default('Media'),
});

export const cambiarEstadoTicketSchema = z.object({
  estado: z.enum(['Registrado', 'En Validación', 'Conciliado', 'Reembolsado', 'Cerrado', 'Escalado']),
  comentario: z.string().max(500, 'El comentario no puede exceder 500 caracteres').optional(),
});

export const encuestaCsatSchema = z.object({
  calificacion: z.number()
    .int('La calificación debe ser un número entero')
    .min(1, 'La calificación mínima es 1')
    .max(5, 'La calificación máxima es 5'),
  comentario: z.string().max(500, 'El comentario no puede exceder 500 caracteres').optional(),
});

// ══════════════════════════════════════════════════════════════
// RECLAMO SCHEMAS
// ══════════════════════════════════════════════════════════════

export const crearReclamoSchema = z.object({
  tipo: z.enum(['Reclamo', 'Queja']),
  bien_contratado: z.enum(['Producto', 'Servicio']),
  monto_reclamado: montoPositivo.optional(),
  motivo_id: z.string().uuid('ID de motivo inválido'),
  detalle: z.string()
    .min(50, 'El detalle debe tener al menos 50 caracteres')
    .max(2000, 'El detalle no puede exceder 2000 caracteres'),
  pedido_consumidor: z.string()
    .min(20, 'El pedido debe tener al menos 20 caracteres')
    .max(1000, 'El pedido no puede exceder 1000 caracteres'),
  sede_id: z.string().uuid('ID de sede inválido'),
  es_compra_virtual: z.boolean().default(false),
  
  // Datos del consumidor
  consumidor_nombre: z.string()
    .min(3, 'El nombre debe tener al menos 3 caracteres')
    .max(100, 'El nombre no puede exceder 100 caracteres')
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/, 'El nombre solo debe contener letras'),
  consumidor_tipo_doc: z.enum(['DNI', 'CE']).default('DNI'),
  consumidor_num_doc: z.string().refine(
    (val) => {
      // DNI peruano: 8 dígitos o CE: 9 caracteres alfanuméricos
      return /^\d{8}$/.test(val) || /^[A-Z0-9]{9}$/.test(val);
    },
    { message: 'Documento inválido (DNI: 8 dígitos, CE: 9 caracteres)' }
  ),
  consumidor_telefono: telefonoPeruano,
  consumidor_direccion: z.string().max(200, 'La dirección no puede exceder 200 caracteres').optional(),
  es_representante_menor: z.boolean().default(false),
  
  // Evidencia (opcional)
  evidencia_url: z.string().url('URL de evidencia inválida').optional(),
  evidencia_nombre: z.string().max(255).optional(),
  evidencia_tipo: z.string().max(50).optional(),
  evidencia_tamano: z.number().int().positive().max(10485760, 'El archivo no puede exceder 10MB').optional(),
  
  consentimiento_datos: z.boolean().refine(val => val === true, {
    message: 'Debes aceptar el consentimiento de datos personales',
  }),
});

export const responderReclamoSchema = z.object({
  texto: z.string()
    .min(50, 'La respuesta debe tener al menos 50 caracteres')
    .max(2000, 'La respuesta no puede exceder 2000 caracteres'),
  resultado: z.enum(['Resuelto', 'No resuelto']),
  acciones_tomadas: z.string()
    .min(20, 'Las acciones tomadas deben tener al menos 20 caracteres')
    .max(1000, 'Las acciones no pueden exceder 1000 caracteres'),
});

// ══════════════════════════════════════════════════════════════
// USUARIO SCHEMAS
// ══════════════════════════════════════════════════════════════

export const crearUsuarioSedeSchema = z.object({
  nombre: z.string()
    .min(3, 'El nombre debe tener al menos 3 caracteres')
    .max(100, 'El nombre no puede exceder 100 caracteres'),
  correo: correoElectronico,
  password: passwordSeguro,
  rol: z.enum(['cliente', 'responsable_sede', 'administrador', 'empleado']),
  sede_id: z.string().uuid('ID de sede inválido').optional(),
  telefono: telefonoPeruano.optional(),
}).refine(
  (data) => {
    // Si el rol es responsable_sede o empleado, sede_id es obligatorio
    if (['responsable_sede', 'empleado'].includes(data.rol)) {
      return !!data.sede_id;
    }
    return true;
  },
  {
    message: 'La sede es requerida para responsables de sede y empleados',
    path: ['sede_id'],
  }
);

// ══════════════════════════════════════════════════════════════
// BOLETERÍA SCHEMAS
// ══════════════════════════════════════════════════════════════

export const crearVentaSchema = z.object({
  funcion_id: z.string().uuid('ID de función inválido'),
  butacas: z.array(
    z.object({
      numero: z.string().regex(/^[A-Z]\d{1,2}$/, 'Formato de butaca inválido (ej: A1, B12)'),
      tipo_entrada: z.enum(['General', 'Niño', 'Adulto mayor']),
      precio: montoPositivo,
    })
  ).min(1, 'Debes seleccionar al menos una butaca').max(10, 'Máximo 10 butacas por venta'),
  pagos: z.array(
    z.object({
      metodo: z.enum(['efectivo', 'tarjeta', 'billetera']),
      monto: montoPositivo,
      monto_recibido: montoPositivo.optional(),
      vuelto: z.number().nonnegative().optional(),
      tipo_tarjeta: z.enum(['debito', 'credito']).optional(),
      ultimos_4: z.string().length(4).regex(/^\d{4}$/).optional(),
      num_operacion: z.string().max(50).optional(),
      tipo_wallet: z.enum(['Yape', 'Plin']).optional(),
      codigo_operacion: z.string().max(50).optional(),
    })
  ).min(1, 'Debes especificar al menos un método de pago'),
  cliente_documento: dniPeruano.optional(),
  cliente_nombre: z.string().max(100).optional(),
  promocion_id: z.string().uuid().optional(),
}).refine(
  (data) => {
    // Validar que el total de pagos sea >= al total de butacas
    const totalPagos = data.pagos.reduce((sum, p) => sum + Number(p.monto), 0);
    const totalButacas = data.butacas.reduce((sum, b) => sum + Number(b.precio), 0);
    return totalPagos >= totalButacas;
  },
  {
    message: 'El total de pagos debe cubrir el monto de la venta',
    path: ['pagos'],
  }
);

export const anularVentaSchema = z.object({
  motivo: z.string()
    .min(10, 'El motivo debe tener al menos 10 caracteres')
    .max(500, 'El motivo no puede exceder 500 caracteres'),
  pin_supervisor: z.string()
    .length(4, 'El PIN debe tener 4 dígitos')
    .regex(/^\d{4}$/, 'El PIN solo debe contener números'),
});

export const abrirCajaSchema = z.object({
  fondo_inicial: montoPositivo,
  observacion: z.string().max(500).optional(),
});

export const cerrarCajaSchema = z.object({
  efectivo_contado: z.number().nonnegative('El efectivo contado no puede ser negativo'),
  observacion: z.string().max(500).optional(),
});

// ══════════════════════════════════════════════════════════════
// HELPERS DE VALIDACIÓN
// ══════════════════════════════════════════════════════════════

export type LoginInput = z.infer<typeof loginSchema>;
export type RegistroInput = z.infer<typeof registroSchema>;
export type CrearTicketInput = z.infer<typeof crearTicketSchema>;
export type CambiarEstadoTicketInput = z.infer<typeof cambiarEstadoTicketSchema>;
export type EncuestaCsatInput = z.infer<typeof encuestaCsatSchema>;
export type CrearReclamoInput = z.infer<typeof crearReclamoSchema>;
export type ResponderReclamoInput = z.infer<typeof responderReclamoSchema>;
export type CrearUsuarioSedeInput = z.infer<typeof crearUsuarioSedeSchema>;
export type CrearVentaInput = z.infer<typeof crearVentaSchema>;
export type AnularVentaInput = z.infer<typeof anularVentaSchema>;
export type AbrirCajaInput = z.infer<typeof abrirCajaSchema>;
export type CerrarCajaInput = z.infer<typeof cerrarCajaSchema>;
