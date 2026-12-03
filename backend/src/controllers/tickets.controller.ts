// ============================================================
// Controlador de Tickets (Cobros no reflejados)
// ============================================================
import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { supabaseAdmin } from '../config/supabase';
import { AppError } from '../middleware/errorHandler';

// ── Listar tickets (con filtros) ─────────────────────────────
export const listarTickets = async (req: AuthRequest, res: Response): Promise<void> => {
  const { estado, prioridad, pasarela, busqueda, pagina = 1, porPagina = 10 } = req.query;
  const user = req.user!;

  let query = supabaseAdmin.from('tickets').select('*, conciliaciones(*)', { count: 'exact' });

  // Filtros por rol
  if (user.rol === 'cliente') {
    query = query.eq('cliente_id', user.id);
  }

  // Filtros opcionales
  if (estado) query = query.eq('estado', estado);
  if (prioridad) query = query.eq('prioridad', prioridad);
  if (pasarela) query = query.eq('pasarela', pasarela);
  if (busqueda) {
    query = query.or(`correlativo.ilike.%${busqueda}%,cliente_nombre.ilike.%${busqueda}%,cliente_correo.ilike.%${busqueda}%`);
  }

  // Paginación
  const inicio = (Number(pagina) - 1) * Number(porPagina);
  query = query.range(inicio, inicio + Number(porPagina) - 1).order('fecha_creacion', { ascending: false });

  const { data, error, count } = await query;

  if (error) {
    throw new AppError(500, 'Error al obtener tickets');
  }

  res.json({
    ok: true,
    data: { items: data || [], total: count || 0 },
  });
};

// ── Obtener un ticket por ID ──────────────────────────────────
export const obtenerTicket = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const user = req.user!;

  const { data: ticket, error } = await supabaseAdmin
    .from('tickets')
    .select(`
      *,
      conciliaciones(*),
      historial_estados_ticket(*),
      logs_auditoria_ticket(*),
      encuestas_satisfaccion(*)
    `)
    .eq('id', id)
    .single();

  if (error || !ticket) {
    throw new AppError(404, 'Ticket no encontrado');
  }

  // Verificar permisos (cliente solo ve sus tickets)
  if (user.rol === 'cliente' && ticket.cliente_id !== user.id) {
    throw new AppError(403, 'No tienes permisos para ver este ticket');
  }

  res.json({ ok: true, data: ticket });
};

// ── Crear nuevo ticket ────────────────────────────────────────
export const crearTicket = async (req: AuthRequest, res: Response): Promise<void> => {
  const user = req.user!;
  const {
    transaccion,
    descripcion,
    prioridad = 'Media',
  } = req.body;

  if (!transaccion || !descripcion) {
    throw new AppError(400, 'Faltan datos obligatorios');
  }

  // Generar correlativo
  const { data: correlativoData } = await supabaseAdmin.rpc('generar_correlativo_ticket');
  const correlativo = correlativoData || `TKT-${Date.now()}`;

  // Obtener datos del usuario
  const { data: usuario } = await supabaseAdmin
    .from('usuarios')
    .select('nombre, correo, telefono')
    .eq('id', user.id)
    .single();

  if (!usuario) {
    throw new AppError(404, 'Usuario no encontrado');
  }

  // Insertar ticket
  const { data: ticket, error } = await supabaseAdmin
    .from('tickets')
    .insert({
      correlativo,
      cliente_id: user.id,
      cliente_nombre: usuario.nombre,
      cliente_dni: transaccion.dni || '00000000',
      cliente_correo: usuario.correo,
      cliente_telefono: usuario.telefono,
      transaccion_id: transaccion.id || `trx-${Date.now()}`,
      num_operacion: transaccion.numerOperacion,
      pasarela: transaccion.pasarela,
      monto: transaccion.monto,
      ultimos_4_digitos: transaccion.ultimosCuatroDigitos,
      fecha_transaccion: transaccion.fechaTransaccion,
      cine: transaccion.cine,
      pelicula: transaccion.pelicula,
      fecha_funcion: transaccion.fechaFuncion,
      tipo_producto: transaccion.tipoProducto,
      descripcion,
      estado: 'Registrado',
      prioridad,
      sla_objetivo: 15,
      sla_vencido: false,
    })
    .select()
    .single();

  if (error || !ticket) {
    throw new AppError(500, 'Error al crear el ticket');
  }

  // Insertar historial inicial
  await supabaseAdmin.from('historial_estados_ticket').insert({
    ticket_id: ticket.id,
    estado_nuevo: 'Registrado',
    usuario_id: user.id,
    usuario_nombre: usuario.nombre,
    comentario: 'Ticket registrado desde el portal de autoservicio.',
  });

  // Insertar log de auditoría
  await supabaseAdmin.from('logs_auditoria_ticket').insert({
    ticket_id: ticket.id,
    usuario_id: user.id,
    usuario_nombre: usuario.nombre,
    accion: 'Creación de ticket',
    detalle: `Ticket creado por el cliente. Monto: S/ ${transaccion.monto}.`,
    estado_nuevo: 'Registrado',
  });

  res.status(201).json({ ok: true, data: ticket });
};

// ── Cambiar estado del ticket ─────────────────────────────────
export const cambiarEstado = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const { estado, comentario } = req.body;
  const user = req.user!;

  if (!estado) {
    throw new AppError(400, 'El estado es obligatorio');
  }

  // Obtener ticket actual
  const { data: ticket, error: ticketError } = await supabaseAdmin
    .from('tickets')
    .select('*')
    .eq('id', id)
    .single();

  if (ticketError || !ticket) {
    throw new AppError(404, 'Ticket no encontrado');
  }

  const estadoAnterior = ticket.estado;
  const ahora = new Date().toISOString();

  // Calcular tiempo de resolución si es un estado final
  let tiempoResolucion = ticket.tiempo_resolucion;
  let fechaCierre = ticket.fecha_cierre;

  if (['Cerrado', 'Conciliado', 'Reembolsado'].includes(estado)) {
    const msCreacion = new Date(ticket.fecha_creacion).getTime();
    const msAhora = Date.now();
    tiempoResolucion = Math.round((msAhora - msCreacion) / 60000); // minutos
    fechaCierre = ahora;
  }

  // Actualizar ticket
  const { data: ticketActualizado, error: updateError } = await supabaseAdmin
    .from('tickets')
    .update({
      estado,
      tiempo_resolucion: tiempoResolucion,
      fecha_cierre: fechaCierre,
      sla_vencido: tiempoResolucion ? tiempoResolucion > ticket.sla_objetivo : ticket.sla_vencido,
    })
    .eq('id', id)
    .select()
    .single();

  if (updateError) {
    throw new AppError(500, 'Error al actualizar el ticket');
  }

  // Insertar historial
  await supabaseAdmin.from('historial_estados_ticket').insert({
    ticket_id: id,
    estado_anterior: estadoAnterior,
    estado_nuevo: estado,
    usuario_id: user.id,
    usuario_nombre: req.user?.email || 'Sistema',
    comentario,
  });

  // Insertar log
  await supabaseAdmin.from('logs_auditoria_ticket').insert({
    ticket_id: id,
    usuario_id: user.id,
    usuario_nombre: req.user?.email || 'Sistema',
    accion: 'Cambio de estado',
    detalle: comentario,
    estado_anterior: estadoAnterior,
    estado_nuevo: estado,
  });

  res.json({ ok: true, data: ticketActualizado });
};

// ── Ejecutar conciliación automática ──────────────────────────
export const ejecutarConciliacion = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;

  // Obtener ticket
  const { data: ticket, error } = await supabaseAdmin
    .from('tickets')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !ticket) {
    throw new AppError(404, 'Ticket no encontrado');
  }

  if (ticket.estado !== 'Registrado') {
    throw new AppError(400, 'El ticket ya fue procesado');
  }

  // Cambiar a "En Validación"
  await cambiarEstado(req, res);

  // Simular motor de conciliación (90% conciliado, 5% reembolso, 5% manual)
  const random = Math.random();
  const inicio = new Date().toISOString();

  await new Promise(resolve => setTimeout(resolve, 2000)); // Simula delay de pasarela

  let resultado: 'Conciliado' | 'Reembolso' | 'Revisión Manual';
  let codigoQR: string | null = null;
  let mensaje: string;

  if (random < 0.90) {
    resultado = 'Conciliado';
    codigoQR = `CP-${Date.now()}-${ticket.id.slice(-6)}`;
    mensaje = 'Cobro confirmado por la pasarela. Entrada digital emitida con código QR válido.';
  } else if (random < 0.95) {
    resultado = 'Reembolso';
    mensaje = 'No se encontró registro de emisión de entrada. Reembolso automático procesado.';
  } else {
    resultado = 'Revisión Manual';
    mensaje = 'La pasarela no retornó un resultado definitivo. Se requiere revisión manual.';
  }

  const fin = new Date().toISOString();
  const duracionMs = new Date(fin).getTime() - new Date(inicio).getTime();

  // Insertar conciliación
  await supabaseAdmin.from('conciliaciones').insert({
    ticket_id: id,
    fecha_inicio: inicio,
    fecha_fin: fin,
    resultado,
    codigo_qr: codigoQR,
    mensaje_resultado: mensaje,
    intentos: 1,
    duracion_ms: duracionMs,
  });

  // Cambiar estado del ticket según resultado
  const nuevoEstado = resultado === 'Conciliado' ? 'Conciliado' :
                      resultado === 'Reembolso' ? 'Reembolsado' : 'Escalado';

  req.body = { estado: nuevoEstado, comentario: mensaje };
  await cambiarEstado(req, res);
};

// ── Guardar encuesta CSAT ─────────────────────────────────────
export const guardarEncuesta = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const { calificacion, comentario } = req.body;
  const user = req.user!;

  if (!calificacion || calificacion < 1 || calificacion > 5) {
    throw new AppError(400, 'La calificación debe estar entre 1 y 5');
  }

  const { data, error } = await supabaseAdmin
    .from('encuestas_satisfaccion')
    .insert({
      ticket_id: id,
      usuario_id: user.id,
      calificacion,
      comentario: comentario || null,
    })
    .select()
    .single();

  if (error) {
    throw new AppError(500, 'Error al guardar la encuesta');
  }

  res.status(201).json({ ok: true, data });
};
