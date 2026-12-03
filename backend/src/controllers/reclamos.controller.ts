import { Response } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export const obtenerMotivos = async (req: AuthRequest, res: Response) => {
  const { data, error } = await supabaseAdmin
    .from('motivos_reclamo')
    .select('*')
    .order('descripcion');

  if (error) throw new AppError(500, 'Error al obtener motivos');

  res.json({ ok: true, data });
};

export const listarReclamos = async (req: AuthRequest, res: Response) => {
  const { estado, tipo, sedeId, busqueda, page = '1' } = req.query;
  const user = req.user!;
  const limit = 10;
  const offset = (Number(page) - 1) * limit;

  let query = supabaseAdmin
    .from('reclamos')
    .select(`
      *,
      motivo:motivos_reclamo(nombre),
      sede:sedes(nombre),
      respuesta:respuestas_reclamo(*)
    `, { count: 'exact' });

  // Filtros por rol
  if (user.rol === 'responsable_sede') {
    query = query.eq('sede_id', user.sedeId);
  } else if (user.rol === 'cliente') {
    query = query.eq('consumidor_correo', user.email);
  }

  // Filtros opcionales
  if (estado) query = query.eq('estado', estado);
  if (tipo) query = query.eq('tipo', tipo);
  if (sedeId) query = query.eq('sede_id', sedeId);
  if (busqueda) {
    query = query.or(`correlativo.ilike.%${busqueda}%,consumidor_nombre.ilike.%${busqueda}%,consumidor_correo.ilike.%${busqueda}%`);
  }

  query = query
    .order('fecha_registro', { ascending: false })
    .range(offset, offset + limit - 1);

  const { data, error, count } = await query;

  if (error) throw new AppError(500, 'Error al listar reclamos');

  res.json({
    ok: true,
    data,
    pagination: {
      page: Number(page),
      limit,
      total: count || 0,
      totalPages: Math.ceil((count || 0) / limit)
    }
  });
};

export const listarReclamosMios = async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const { page = '1' } = req.query;
  const limit = 10;
  const offset = (Number(page) - 1) * limit;

  const { data, error, count } = await supabaseAdmin
    .from('reclamos')
    .select(`
      *,
      motivo:motivos_reclamo(nombre),
      sede:sedes(nombre),
      respuesta:respuestas_reclamo(*)
    `, { count: 'exact' })
    .eq('consumidor_correo', user.email)
    .order('fecha_registro', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw new AppError(500, 'Error al listar reclamos');

  res.json({
    ok: true,
    data,
    pagination: {
      page: Number(page),
      limit,
      total: count || 0,
      totalPages: Math.ceil((count || 0) / limit)
    }
  });
};

export const obtenerReclamo = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const user = req.user!;

  const { data: reclamo, error } = await supabaseAdmin
    .from('reclamos')
    .select(`
      *,
      motivo:motivos_reclamo(nombre),
      sede:sedes(nombre, direccion),
      respuesta:respuestas_reclamo(*),
      historial:historial_estados_reclamo(
        *,
        usuario:usuarios(nombre)
      )
    `)
    .eq('id', id)
    .single();

  if (error) throw new AppError(404, 'Reclamo no encontrado');

  // Verificar permisos
  if (user.rol === 'cliente' && reclamo.consumidor_correo !== user.email) {
    throw new AppError(403, 'No tienes permiso para ver este reclamo');
  }
  if (user.rol === 'responsable_sede' && reclamo.sede_id !== user.sedeId) {
    throw new AppError(403, 'No tienes permiso para ver este reclamo');
  }

  res.json({ ok: true, data: reclamo });
};

export const crearReclamo = async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const {
    tipo,
    bien_contratado,
    monto_reclamado,
    motivo_id,
    detalle,
    pedido_consumidor,
    sede_id,
    es_compra_virtual,
    consumidor_nombre,
    consumidor_tipo_doc,
    consumidor_num_doc,
    consumidor_telefono,
    consumidor_direccion,
    es_representante_menor,
    consentimiento_datos,
    evidencia_url,
    evidencia_nombre,
    evidencia_tipo,
    evidencia_tamano
  } = req.body;

  // Validaciones
  if (!tipo || !motivo_id || !sede_id || !detalle || !consumidor_nombre) {
    throw new AppError(400, 'Faltan campos requeridos');
  }

  // Generar correlativo
  const { data: correlativoData, error: correlativoError } = await supabaseAdmin
    .rpc('generar_correlativo_reclamo');

  if (correlativoError) throw new AppError(500, 'Error al generar correlativo');

  // Calcular fecha límite
  const { data: fechaLimiteData, error: fechaLimiteError } = await supabaseAdmin
    .rpc('calcular_fecha_limite', { fecha_base: new Date().toISOString() });

  if (fechaLimiteError) throw new AppError(500, 'Error al calcular fecha límite');

  // Insertar reclamo
  const { data: reclamo, error: reclamoError } = await supabaseAdmin
    .from('reclamos')
    .insert({
      correlativo: correlativoData,
      tipo,
      bien_contratado: bien_contratado || 'Servicio',
      monto_reclamado: monto_reclamado ? parseFloat(monto_reclamado) : null,
      motivo_id,
      detalle,
      pedido_consumidor: pedido_consumidor || '',
      sede_id,
      es_compra_virtual: es_compra_virtual || false,
      consumidor_nombre,
      consumidor_tipo_doc: consumidor_tipo_doc || 'DNI',
      consumidor_num_doc: consumidor_num_doc || '',
      consumidor_correo: user.email,
      consumidor_telefono: consumidor_telefono || '',
      consumidor_direccion,
      es_representante_menor: es_representante_menor || false,
      consentimiento_datos: consentimiento_datos !== false,
      evidencia_url,
      evidencia_nombre,
      evidencia_tipo,
      evidencia_tamano,
      estado: 'Registrado',
      fecha_registro: new Date().toISOString(),
      fecha_limite: fechaLimiteData
    })
    .select()
    .single();

  if (reclamoError) throw new AppError(500, 'Error al crear reclamo');

  // Insertar historial inicial
  await supabaseAdmin
    .from('historial_estados_reclamo')
    .insert({
      reclamo_id: reclamo.id,
      estado_anterior: null,
      estado_nuevo: 'Registrado',
      usuario_id: user.id,
      usuario_nombre: user.nombre || user.email,
      comentario: 'Reclamo registrado por el cliente'
    });

  res.status(201).json({ ok: true, data: reclamo });
};

export const cambiarEstadoReclamo = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { estado, observacion } = req.body;
  const user = req.user!;

  if (!estado) throw new AppError(400, 'Estado requerido');

  // Obtener reclamo actual
  const { data: reclamoActual, error: fetchError } = await supabaseAdmin
    .from('reclamos')
    .select('*')
    .eq('id', id)
    .single();

  if (fetchError) throw new AppError(404, 'Reclamo no encontrado');

  // Verificar permisos
  if (user.rol === 'responsable_sede' && reclamoActual.sede_id !== user.sedeId) {
    throw new AppError(403, 'No tienes permiso para modificar este reclamo');
  }

  // Actualizar estado
  const { data: reclamo, error: updateError } = await supabaseAdmin
    .from('reclamos')
    .update({ estado })
    .eq('id', id)
    .select()
    .single();

  if (updateError) throw new AppError(500, 'Error al actualizar estado');

  // Insertar en historial
  await supabaseAdmin
    .from('historial_estados_reclamo')
    .insert({
      reclamo_id: id,
      estado_anterior: reclamoActual.estado,
      estado_nuevo: estado,
      usuario_id: user.id,
      usuario_nombre: user.nombre || user.email,
      comentario: observacion
    });

  res.json({ ok: true, data: reclamo });
};

export const responderReclamo = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { texto, resultado, acciones_tomadas } = req.body;
  const user = req.user!;

  // Obtener reclamo
  const { data: reclamo, error: fetchError } = await supabaseAdmin
    .from('reclamos')
    .select('*')
    .eq('id', id)
    .single();

  if (fetchError) throw new AppError(404, 'Reclamo no encontrado');

  // Verificar permisos
  if (user.rol === 'responsable_sede' && reclamo.sede_id !== user.sedeId) {
    throw new AppError(403, 'No tienes permiso para responder este reclamo');
  }

  const fechaRespuesta = new Date();
  const respondidoDentroPlazo = fechaRespuesta <= new Date(reclamo.fecha_limite);

  // Insertar respuesta
  const { data: nuevaRespuesta, error: respuestaError } = await supabaseAdmin
    .from('respuestas_reclamo')
    .insert({
      reclamo_id: id,
      texto,
      resultado,
      acciones_tomadas,
      fecha: fechaRespuesta.toISOString(),
      usuario_id: user.id,
      usuario_nombre: user.nombre || user.email,
    })
    .select()
    .single();

  if (respuestaError) throw new AppError(500, 'Error al guardar respuesta');

  // Actualizar reclamo
  const { data: reclamoActualizado, error: updateError } = await supabaseAdmin
    .from('reclamos')
    .update({
      estado: 'Respondido',
      fecha_respuesta: fechaRespuesta.toISOString(),
      respondido_dentro_plazo: respondidoDentroPlazo,
    })
    .eq('id', id)
    .select()
    .single();

  if (updateError) throw new AppError(500, 'Error al actualizar reclamo');

  // Insertar en historial
  await supabaseAdmin
    .from('historial_estados_reclamo')
    .insert({
      reclamo_id: id,
      estado_anterior: reclamo.estado,
      estado_nuevo: 'Respondido',
      usuario_id: user.id,
      usuario_nombre: user.nombre || user.email,
      comentario: 'Reclamo respondido',
    });

  res.json({ ok: true, data: { reclamo: reclamoActualizado, respuesta: nuevaRespuesta } });
};
