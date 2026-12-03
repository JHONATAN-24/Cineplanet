// ============================================================
// Middleware de validación con Zod
// ============================================================
import { Request, Response, NextFunction } from 'express';
import { z, ZodError } from 'zod';
import { AppError } from './errorHandler';

/**
 * Middleware genérico para validar request con Zod
 * @param schema - Schema de Zod para validar
 * @param source - Ubicación de los datos: 'body' | 'query' | 'params'
 */
export const validate = (
  schema: z.ZodSchema<any>,
  source: 'body' | 'query' | 'params' = 'body'
) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = req[source];
      const validated = await schema.parseAsync(data);
      
      // Reemplazar los datos originales con los validados (ya transformados)
      req[source] = validated;
      
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        // Formatear errores de Zod de forma amigable
        const errores = error.errors.map((err) => ({
          campo: err.path.join('.'),
          mensaje: err.message,
        }));

        res.status(400).json({
          ok: false,
          error: 'Errores de validación',
          detalles: errores,
        });
        return;
      }

      // Error inesperado
      next(error);
    }
  };
};

/**
 * Middleware para validar múltiples fuentes a la vez
 */
export const validateMultiple = (schemas: {
  body?: z.ZodSchema<any>;
  query?: z.ZodSchema<any>;
  params?: z.ZodSchema<any>;
}) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const errors: Array<{ campo: string; mensaje: string }> = [];

      // Validar body
      if (schemas.body) {
        try {
          req.body = await schemas.body.parseAsync(req.body);
        } catch (error) {
          if (error instanceof ZodError) {
            error.errors.forEach((err) => {
              errors.push({
                campo: `body.${err.path.join('.')}`,
                mensaje: err.message,
              });
            });
          }
        }
      }

      // Validar query
      if (schemas.query) {
        try {
          req.query = await schemas.query.parseAsync(req.query);
        } catch (error) {
          if (error instanceof ZodError) {
            error.errors.forEach((err) => {
              errors.push({
                campo: `query.${err.path.join('.')}`,
                mensaje: err.message,
              });
            });
          }
        }
      }

      // Validar params
      if (schemas.params) {
        try {
          req.params = await schemas.params.parseAsync(req.params);
        } catch (error) {
          if (error instanceof ZodError) {
            error.errors.forEach((err) => {
              errors.push({
                campo: `params.${err.path.join('.')}`,
                mensaje: err.message,
              });
            });
          }
        }
      }

      // Si hay errores, devolverlos
      if (errors.length > 0) {
        res.status(400).json({
          ok: false,
          error: 'Errores de validación',
          detalles: errors,
        });
        return;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};
