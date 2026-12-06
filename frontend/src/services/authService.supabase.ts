// ============================================================
// Servicio de autenticación — SUPABASE VERSION
// ============================================================
import type { LoginCredenciales, SesionActiva, Usuario } from '../types';
import { supabase } from '../lib/supabaseClient';

/** Intento de login con Supabase Auth */
export async function loginService(credenciales: LoginCredenciales): Promise<SesionActiva> {
  try {
    // 1. Autenticar con Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: credenciales.correo.toLowerCase(),
      password: credenciales.password,
    });

    if (authError) {
      throw new Error('Correo o contraseña incorrectos.');
    }

    if (!authData.user || !authData.session) {
      throw new Error('No se pudo iniciar sesión.');
    }

    // 2. Obtener datos completos del usuario desde la tabla usuarios
    const { data: usuario, error: userError } = await supabase
      .from('usuarios')
      .select('*')
      .eq('correo', credenciales.correo.toLowerCase())
      .single();

    if (userError || !usuario) {
      throw new Error('Usuario no encontrado en la base de datos.');
    }

    if (!usuario.activo) {
      await supabase.auth.signOut();
      throw new Error('Tu cuenta está inactiva. Contacta al administrador.');
    }

    // 3. Actualizar auth_user_id si no está vinculado
    if (!usuario.auth_user_id) {
      await supabase
        .from('usuarios')
        .update({ auth_user_id: authData.user.id })
        .eq('id', usuario.id);
    }

    // 4. Construir sesión
    const sesion: SesionActiva = {
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        correo: usuario.correo,
        passwordHash: '', // No exponemos el hash
        rol: usuario.rol,
        activo: usuario.activo,
        fechaCreacion: usuario.fecha_creacion,
        telefono: usuario.telefono ?? undefined,
        sedeId: usuario.sede_id ?? undefined,
        avatar: usuario.avatar ?? undefined,
      },
      token: authData.session.access_token,
      expiracion: new Date(authData.session.expires_at! * 1000).toISOString(),
    };

    return sesion;
  } catch (error: any) {
    throw new Error(error.message ?? 'Error al iniciar sesión.');
  }
}

/** Cierra la sesión */
export async function logoutService(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) {
    console.error('Error al cerrar sesión:', error);
  }
}

/** Recupera la sesión activa desde Supabase */
export async function obtenerSesionActiva(): Promise<SesionActiva | null> {
  try {
    // 1. Verificar sesión de Supabase Auth
    const { data: { session }, error } = await supabase.auth.getSession();

    if (error || !session) {
      return null;
    }

    // 2. Obtener usuario desde la tabla usuarios
    const { data: usuario, error: userError } = await supabase
      .from('usuarios')
      .select('*')
      .eq('auth_user_id', session.user.id)
      .single();

    if (userError || !usuario || !usuario.activo) {
      await supabase.auth.signOut();
      return null;
    }

    // 3. Construir sesión
    const sesion: SesionActiva = {
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        correo: usuario.correo,
        passwordHash: '',
        rol: usuario.rol,
        activo: usuario.activo,
        fechaCreacion: usuario.fecha_creacion,
        telefono: usuario.telefono ?? undefined,
        sedeId: usuario.sede_id ?? undefined,
        avatar: usuario.avatar ?? undefined,
      },
      token: session.access_token,
      expiracion: new Date(session.expires_at! * 1000).toISOString(),
    };

    return sesion;
  } catch (error) {
    console.error('Error al obtener sesión activa:', error);
    return null;
  }
}

/** Registrar nuevo usuario (cliente) — opcional */
export async function registrarCliente(datos: {
  nombre: string;
  correo: string;
  password: string;
  telefono?: string;
}): Promise<Usuario> {
  try {
    // 1. Crear usuario en Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: datos.correo.toLowerCase(),
      password: datos.password,
    });

    if (authError || !authData.user) {
      throw new Error(authError?.message ?? 'No se pudo crear la cuenta.');
    }

    // 2. Insertar en tabla usuarios
    const { data: usuario, error: insertError } = await supabase
      .from('usuarios')
      .insert({
        auth_user_id: authData.user.id,
        nombre: datos.nombre,
        correo: datos.correo.toLowerCase(),
        rol: 'cliente',
        activo: true,
        telefono: datos.telefono ?? null,
      })
      .select()
      .single();

    if (insertError || !usuario) {
      throw new Error('Error al crear el perfil del usuario.');
    }

    return {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      passwordHash: '',
      rol: usuario.rol,
      activo: usuario.activo,
      fechaCreacion: usuario.fecha_creacion,
      telefono: usuario.telefono ?? undefined,
    };
  } catch (error: any) {
    throw new Error(error.message ?? 'Error al registrar usuario.');
  }
}
