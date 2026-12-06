// ============================================================
// Middleware de autenticación JWT
// ============================================================
import { Request, Response, NextFunction } from 'express';
import { supabaseAdmin } from '../config/supabase';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    nombre?: string;
    rol: string;
    sedeId?: string;
  };
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'No se proporcionó token de autenticación' });
      return;
    }

    const token = authHeader.substring(7);

    // Verificar token con Supabase
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);

    if (error || !user) {
      res.status(401).json({ error: 'Token inválido o expirado' });
      return;
    }

    // Obtener datos completos del usuario
    const { data: usuario, error: userError } = await supabaseAdmin
      .from('usuarios')
      .select('id, nombre, correo, rol, sede_id, activo')
      .eq('id', user.id)
      .single();

    if (userError || !usuario) {
      res.status(401).json({ error: 'Usuario no encontrado' });
      return;
    }

    if (!usuario.activo) {
      res.status(403).json({ error: 'Usuario desactivado' });
      return;
    }

    // Adjuntar usuario al request
    req.user = {
      id: usuario.id,
      email: usuario.correo,
      nombre: usuario.nombre,
      rol: usuario.rol,
      sedeId: usuario.sede_id || undefined,
    };

    next();
  } catch (error) {
    console.error('Error en autenticación:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
};

// Middleware para verificar rol específico
export const requireRole = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'No autenticado' });
      return;
    }

    if (!roles.includes(req.user.rol)) {
      res.status(403).json({ error: 'No tienes permisos para esta acción' });
      return;
    }

    next();
  };
};
