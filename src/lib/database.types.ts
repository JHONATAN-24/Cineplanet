// ============================================================
// Tipos generados del schema de Supabase
// ============================================================
// En producción usa: npx supabase gen types typescript --project-id fnhmrfchpbfiwzahvjog > src/lib/database.types.ts

export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export interface Database {
  public: {
    Tables: {
      usuarios: {
        Row: {
          id: string;
          auth_user_id: string | null;
          nombre: string;
          correo: string;
          rol: 'cliente' | 'responsable_sede' | 'administrador' | 'empleado';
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
          funcion: 'Limpieza' | 'Cajero/a' | 'Portero/a' | 'Dependiente de confitería' | 'Colaborador multifuncional';
          turno: 'Mañana' | 'Tarde' | 'Noche' | 'Rotativo';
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
          pasarela: 'Niubiz' | 'Izipay';
          monto: number;
          ultimos_4_digitos: string;
          fecha_transaccion: string;
          cine: string;
          pelicula: string;
          fecha_funcion: string;
          tipo_producto: 'Entradas' | 'Combos' | 'Ambos';
          descripcion: string;
          estado: 'Registrado' | 'En Validación' | 'Conciliado' | 'Reembolsado' | 'Cerrado' | 'Escalado';
          prioridad: 'Baja' | 'Media' | 'Alta' | 'Crítica';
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
      reclamos: {
        Row: {
          id: string;
          correlativo: string;
          tipo: 'Reclamo' | 'Queja';
          bien_contratado: 'Producto' | 'Servicio';
          monto_reclamado: number | null;
          motivo_id: string;
          detalle: string;
          pedido_consumidor: string;
          sede_id: string;
          es_compra_virtual: boolean;
          consumidor_nombre: string;
          consumidor_tipo_doc: 'DNI' | 'CE';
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
          estado: 'Registrado' | 'En atención' | 'Respondido' | 'Cerrado';
          resultado: 'Resuelto' | 'No resuelto' | 'Pendiente';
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
          estado: 'activa' | 'anulada' | 'canje_web';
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
          formato: '2D' | '3D' | 'IMAX';
          idioma: 'Español' | 'Subtitulada';
          fecha_hora: string;
          butacas_ocupadas: string[];
          activa: boolean;
          fecha_creacion: string;
        };
        Insert: Omit<Database['public']['Tables']['funciones']['Row'], 'id' | 'fecha_creacion'>;
        Update: Partial<Database['public']['Tables']['funciones']['Insert']>;
      };
      articulos_faq: {
        Row: {
          id: string;
          titulo: string;
          contenido: string;
          categoria: 'Pagos' | 'Entradas/QR' | 'Reembolsos' | 'Combos';
          tags: string[];
          vistas: number;
          util: number;
          activo: boolean;
          fecha_creacion: string;
        };
        Insert: Omit<Database['public']['Tables']['articulos_faq']['Row'], 'id' | 'fecha_creacion'>;
        Update: Partial<Database['public']['Tables']['articulos_faq']['Insert']>;
      };
    };
    Functions: {
      generar_correlativo_reclamo: {
        Args: Record<string, never>;
        Returns: string;
      };
      generar_correlativo_ticket: {
        Args: Record<string, never>;
        Returns: string;
      };
    };
  };
}
