import { Response } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export const listarSedes = async (req: AuthRequest, res: Response) => {
  const { data, error } = await supabaseAdmin
    .from('sedes')
    .select('*')
    .eq('activo', true)
    .order('nombre');

  if (error) throw new AppError(500, 'Error al listar sedes');

  res.json({ ok: true, data });
};

export const obtenerSede = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  // Consultar sede y trabajadores por separado (tabla correcta: trabajadores)
  const { data: sede, error: sedeError } = await supabaseAdmin
    .from('sedes')
    .select('*')
    .eq('id', id)
    .single();

  if (sedeError || !sede) throw new AppError(404, 'Sede no encontrada');

  const { data: trabajadores } = await supabaseAdmin
    .from('trabajadores')
    .select('id, nombre_completo, dni, funcion, turno, activo')
    .eq('sede_id', id)
    .order('nombre_completo');

  res.json({ ok: true, data: { ...sede, trabajadores: trabajadores || [] } });
};

export const obtenerMiSede = async (req: AuthRequest, res: Response) => {
  const user = req.user!;

  if (!user.sedeId) {
    throw new AppError(400, 'Usuario no tiene sede asignada');
  }

  const { data: sede, error: sedeError } = await supabaseAdmin
    .from('sedes')
    .select('*')
    .eq('id', user.sedeId)
    .single();

  if (sedeError || !sede) throw new AppError(404, 'Sede no encontrada');

  const { data: trabajadores } = await supabaseAdmin
    .from('trabajadores')
    .select('id, nombre_completo, dni, funcion, turno, activo')
    .eq('sede_id', user.sedeId)
    .order('nombre_completo');

  res.json({ ok: true, data: { ...sede, trabajadores: trabajadores || [] } });
};

export const listarTrabajadores = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const user = req.user!;

  if (user.rol === 'responsable_sede' && user.sedeId !== id) {
    throw new AppError(403, 'No tienes permiso para ver trabajadores de esta sede');
  }

  // Tabla correcta: trabajadores (no usuarios)
  const { data, error } = await supabaseAdmin
    .from('trabajadores')
    .select('id, nombre_completo, dni, funcion, turno, activo')
    .eq('sede_id', id)
    .order('nombre_completo');

  if (error) throw new AppError(500, 'Error al listar trabajadores');

  res.json({ ok: true, data });
};

export const listarUsuarios = async (req: AuthRequest, res: Response) => {
  // Columna correcta: correo (no email)
  const { data, error } = await supabaseAdmin
    .from('usuarios')
    .select(`
      id,
      nombre,
      correo,
      rol,
      activo,
      fecha_creacion,
      sede:sedes(id, nombre)
    `)
    .order('fecha_creacion', { ascending: false });

  if (error) throw new AppError(500, 'Error al listar usuarios');

  res.json({ ok: true, data });
};

export const crearUsuarioSede = async (req: AuthRequest, res: Response) => {
  const { correo, password, nombre, rol, sede_id, telefono } = req.body;

  if (rol === 'responsable_sede' || rol === 'empleado') {
    if (!sede_id) {
      throw new AppError(400, 'Sede requerida para este rol');
    }

    if (rol === 'responsable_sede') {
      const { data: responsableExistente } = await supabaseAdmin
        .from('usuarios')
        .select('id')
        .eq('sede_id', sede_id)
        .eq('rol', 'responsable_sede')
        .eq('activo', true)
        .single();

      if (responsableExistente) {
        throw new AppError(400, 'Esta sede ya tiene un responsable activo');
      }
    }
  }

  // Crear usuario en Supabase Auth
  const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email: correo,
    password,
    email_confirm: true,
    user_metadata: { nombre, rol },
  });

  if (authError) {
    throw new AppError(500, `Error al crear usuario: ${authError.message}`);
  }

  // Insertar en tabla usuarios — columna correcta: correo
  const { data: usuario, error: dbError } = await supabaseAdmin
    .from('usuarios')
    .insert({
      id: authUser.user.id,
      auth_user_id: authUser.user.id,
      correo,
      nombre,
      rol,
      sede_id: sede_id || null,
      telefono: telefono || null,
      activo: true,
    })
    .select()
    .single();

  if (dbError) {
    await supabaseAdmin.auth.admin.deleteUser(authUser.user.id);
    throw new AppError(500, 'Error al guardar usuario en la base de datos');
  }

  res.status(201).json({ ok: true, data: usuario });
};

export const toggleActivoUsuario = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const { data: usuarioActual, error: fetchError } = await supabaseAdmin
    .from('usuarios')
    .select('activo')
    .eq('id', id)
    .single();

  if (fetchError || !usuarioActual) throw new AppError(404, 'Usuario no encontrado');

  const { data: usuario, error: updateError } = await supabaseAdmin
    .from('usuarios')
    .update({ activo: !usuarioActual.activo })
    .eq('id', id)
    .select()
    .single();

  if (updateError) throw new AppError(500, 'Error al actualizar usuario');

  res.json({ ok: true, data: usuario });
};
