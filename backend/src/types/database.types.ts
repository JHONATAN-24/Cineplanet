// ============================================================
// Tipos de la base de datos Supabase
// Generado manualmente — en producción usar:
// npx supabase gen types typescript --project-id fnhmrfchpbfiwzahvjog
// ============================================================

export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export type Rol = 'cliente' | 'responsable_sede' | 'administrador' | 'empleado';
export type EstadoIncidencia = 'Registrado' | 'En Validación' | 'Conciliado' | 'Reembolsado' | 'Cerrado' | 'Escalado';
export type PrioridadTicket = 'Baja' | 'Media' | 'Alta' | 'Crítica';
export type PasarelaPago = 'Niubiz' | 'Izipay';
export type TipoProducto = 'Entradas' | 'Combos' | 'Ambos';
export type ResultadoConciliacion = 'Conciliado' | 'Reembolso' | 'Revisión Manual' | 'Pendiente';
export type TipoReclamo = 'Reclamo' | 'Queja';
export type BienContratado = 'Producto' | 'Servicio';
export type EstadoReclamo = 'Registrado' | 'En atención' | 'Respondido' | 'Cerrado';
export type ResultadoReclamo = 'Resuelto' | 'No resuelto' | 'Pendiente';
export type TipoDocumento = 'DNI' | 'CE';
export type FormatoFuncion = '2D' | '3D' | 'IMAX';
export type TipoEntrada = 'General' | 'Niño' | 'Adulto mayor';
export type MetodoPago = 'efectivo' | 'tarjeta' | 'billetera';
export type EstadoVenta = 'activa' | 'anulada' | 'canje_web';
export type EstadoCompraWeb = 'Pendiente' | 'Canjeada' | 'Anulada';
export type EstadoTurno = 'abierto' | 'cerrado';
export type TipoMovimiento = 'venta' | 'devolucion' | 'ingreso' | 'retiro' | 'apertura' | 'cierre';
export type MotivoAnulacion = 'inconveniente_tecnico' | 'error_de_venta' | 'funcion_cancelada' | 'solicitud_cliente' | 'otro';

export interface Database {
  public: {
    Tables: {
      usuarios: {
        Row: {
          id: string;
          auth_user_id: string | null;
          nombre: string;
          correo: string;
          rol: Rol;
          activo: boolean;
          sede_id: string | null;
          telefono: string | null;
          avatar: string | null;
          fecha_creacion: string;
          fecha_actualizacion: string;
        };
        Insert: Omit<Database['public']['Tables']['usuarios']['Row'], 'fecha_creacion' | 'fecha_actualizacion'>;
        Update: Partial<Database['public']['Tables']['usuarios']['Insert']>;
      };
      sedes: {
        Row: {
          id: string;
          nombre: string;
          departamento: string;
          ciudad: string;
          direccion_referencial: string | null;
          correo_responsable: string | null;
          activo: boolean;
          fecha_creacion: string;
        };
        Insert: Omit<Database['public']['Tables']['sedes']['Row'], 'id' | 'fecha_creacion'>;
        Update: Partial<Database['public']['Tables']['sedes']['Insert']>;
      };
      trabajadores: {
        Row: {
          id: string;
          sede_id: string;
          nombre_completo: string;
          dni: string;
          funcion: string;
          turno: string;
          activo: boolean;
          fecha_creacion: string;
        };
        Insert: Omit<Database['public']['Tables']['trabajadores']['Row'], 'id' | 'fecha_creacion'>;
        Update: Partial<Database['public']['Tables']['trabajadores']['Insert']>;
      };
      tickets: {
        Row: {
          id: string;
          correlativo: string;
          cliente_id: string;
          cliente_nombre: string;
          cliente_dni: string;
          cliente_correo: string;
          cliente_telefono: string | null;
          transaccion_id: string;
          num_operacion: string;
          pasarela: PasarelaPago;
          monto: number;
          ultimos_4_digitos: string;
          fecha_transaccion: string;
          cine: string;
          pelicula: string;
          fecha_funcion: string;
          tipo_producto: TipoProducto;
          descripcion: string;
          estado: EstadoIncidencia;
          prioridad: PrioridadTicket;
          asignado_a: string | null;
          asignado_nombre: string | null;
          fecha_creacion: string;
          fecha_actualizacion: string;
          fecha_cierre: string | null;
          sla_objetivo: number;
          tiempo_resolucion: number | null;
          sla_vencido: boolean;
          notas_internas: string | null;
          escalado_a: string | null;
          nivel_escalado: number | null;
        };
        Insert: Omit<Database['public']['Tables']['tickets']['Row'], 'id' | 'fecha_creacion' | 'fecha_actualizacion'>;
        Update: Partial<Database['public']['Tables']['tickets']['Insert']>;
      };
      conciliaciones: {
        Row: {
          id: string;
          ticket_id: string;
          fecha_inicio: string;
          fecha_fin: string | null;
          resultado: ResultadoConciliacion;
          codigo_qr: string | null;
          mensaje_resultado: string | null;
          intentos: number;
          duracion_ms: number | null;
        };
        Insert: Omit<Database['public']['Tables']['conciliaciones']['Row'], 'id'>;
        Update: Partial<Database['public']['Tables']['conciliaciones']['Insert']>;
      };
      reclamos: {
        Row: {
          id: string;
          correlativo: string;
          tipo: TipoReclamo;
          bien_contratado: BienContratado;
          monto_reclamado: number | null;
          motivo_id: string;
          detalle: string;
          pedido_consumidor: string;
          sede_id: string;
          es_compra_virtual: boolean;
          consumidor_nombre: string;
          consumidor_tipo_doc: TipoDocumento;
          consumidor_num_doc: string;
          consumidor_correo: string;
          consumidor_telefono: string;
          consumidor_direccion: string | null;
          es_representante_menor: boolean;
          consentimiento_datos: boolean;
          evidencia_url: string | null;
          evidencia_nombre: string | null;
          evidencia_tipo: string | null;
          evidencia_tamano: number | null;
          estado: EstadoReclamo;
          resultado: ResultadoReclamo;
          fecha_registro: string;
          fecha_limite: string;
          fecha_respuesta: string | null;
          respondido_dentro_plazo: boolean | null;
          ticket_id: string | null;
        };
        Insert: Omit<Database['public']['Tables']['reclamos']['Row'], 'id' | 'fecha_registro'>;
        Update: Partial<Database['public']['Tables']['reclamos']['Insert']>;
      };
      ventas: {
        Row: {
          id: string;
          turno_id: string;
          sede_id: string;
          empleado_id: string;
          funcion_id: string;
          subtotal: number;
          descuento: number;
          total: number;
          igv_referencial: number | null;
          promocion_aplicada: string | null;
          dni_cliente: string | null;
          nombre_cliente: string | null;
          correo_cliente: string | null;
          estado: EstadoVenta;
          fecha: string;
          compra_web_id: string | null;
        };
        Insert: Omit<Database['public']['Tables']['ventas']['Row'], 'id' | 'fecha'>;
        Update: Partial<Database['public']['Tables']['ventas']['Insert']>;
      };
      funciones: {
        Row: {
          id: string;
          sede_id: string;
          sala_id: string;
          pelicula_id: string;
          formato: FormatoFuncion;
          idioma: string;
          fecha_hora: string;
          butacas_ocupadas: string[];
          activa: boolean;
          fecha_creacion: string;
        };
        Insert: Omit<Database['public']['Tables']['funciones']['Row'], 'id' | 'fecha_creacion'>;
        Update: Partial<Database['public']['Tables']['funciones']['Insert']>;
      };
    };
  };
}
