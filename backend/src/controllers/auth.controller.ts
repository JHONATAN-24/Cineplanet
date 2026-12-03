// ============================================================
// Controlador de autenticación
// ============================================================
import { Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { AppError } from '../middleware/errorHandler';

export const login = async (req: Request, res: Response): Promise<void> => {
  const { correo, password } = req.body;

  if (!correo || !password) {
    throw new AppError(400, 'Correo y contraseña son obligatorios');
  }

  // Autenticar con Supabase Auth
  const { data: authData, error: authError } = await supabaseAdmin.auth.signInWithPassword({
    email: correo.toLowerCase(),
    password,
  });

  if (authError || !authData.user || !authData.session) {
    throw new AppError(401, 'Correo o contraseña incorrectos');
  }

  // Obtener datos completos del usuario
  const { data: usuario, error: userError } = await supabaseAdmin
    .from('usuarios')
    .select('*')
    .eq('correo', correo.toLowerCase())
    .single();

  if (userError || !usuario) {
    throw new AppError(404, 'Usuario no encontrado en la base de datos');
  }

  if (!usuario.activo) {
    throw new AppError(403, 'Tu cuenta está inactiva. Contacta al administrador.');
  }

  // Actualizar auth_user_id si no está vinculado
  if (!usuario.auth_user_id) {
    await supabaseAdmin
      .from('usuarios')
      .update({ auth_user_id: authData.user.id })
      .eq('id', usuario.id);
  }

  res.json({
    ok: true,
    data: {
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        correo: usuario.correo,
        rol: usuario.rol,
        activo: usuario.activo,
        sedeId: usuario.sede_id,
        telefono: usuario.telefono,
        avatar: usuario.avatar,
        fechaCreacion: usuario.fecha_creacion,
      },
      token: authData.session.access_token,
      expiracion: new Date(authData.session.expires_at! * 1000).toISOString(),
    },
  });
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  res.json({ ok: true, message: 'Sesión cerrada exitosamente' });
};

export const registrarCliente = async (req: Request, res: Response): Promise<void> => {
  const { nombre, correo, password, telefono } = req.body;

  if (!nombre || !correo || !password) {
    throw new AppError(400, 'Nombre, correo y contraseña son obligatorios');
  }

  // Crear usuario en Supabase Auth
  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email: correo.toLowerCase(),
    password,
    email_confirm: true,
  });

  if (authError || !authData.user) {
    throw new AppError(400, authError?.message || 'No se pudo crear la cuenta');
  }

  // Insertar en tabla usuarios
  const { data: usuario, error: insertError } = await supabaseAdmin
    .from('usuarios')
    .insert({
      auth_user_id: authData.user.id,
      nombre,
      correo: correo.toLowerCase(),
      rol: 'cliente',
      activo: true,
      telefono: telefono || null,
    })
    .select()
    .single();

  if (insertError || !usuario) {
    throw new AppError(500, 'Error al crear el perfil del usuario');
  }

  res.status(201).json({
    ok: true,
    data: {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol,
    },
  });
};

export const obtenerSesion = async (req: Request, res: Response): Promise<void> => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError(401, 'No se proporcionó token');
  }

  const token = authHeader.substring(7);

  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);

  if (error || !user) {
    throw new AppError(401, 'Token inválido o expirado');
  }

  const { data: usuario, error: userError } = await supabaseAdmin
    .from('usuarios')
    .select('*')
    .eq('auth_user_id', user.id)
    .single();

  if (userError || !usuario || !usuario.activo) {
    throw new AppError(404, 'Usuario no encontrado o inactivo');
  }

  res.json({
    ok: true,
    data: {
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        correo: usuario.correo,
        rol: usuario.rol,
        activo: usuario.activo,
        sedeId: usuario.sede_id,
        telefono: usuario.telefono,
        avatar: usuario.avatar,
        fechaCreacion: usuario.fecha_creacion,
      },
      token,
      expiracion: new Date(user.created_at).toISOString(),
    },
  });
};
