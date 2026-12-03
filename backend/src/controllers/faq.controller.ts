import { Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { AppError } from '../middleware/errorHandler';

export const listarFaqs = async (req: Request, res: Response) => {
  const { categoria } = req.query;

  let query = supabaseAdmin
    .from('articulos_faq')
    .select('*')
    .eq('activo', true);

  if (categoria) {
    query = query.eq('categoria', categoria);
  }

  query = query.order('fecha_creacion', { ascending: false });

  const { data, error } = await query;

  if (error) throw new AppError(500, 'Error al listar FAQs');

  res.json({ ok: true, data });
};

export const obtenerFaq = async (req: Request, res: Response) => {
  const { id } = req.params;

  const { data: faq, error } = await supabaseAdmin
    .from('articulos_faq')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw new AppError(404, 'FAQ no encontrado');

  // Incrementar vistas
  await supabaseAdmin
    .from('articulos_faq')
    .update({ vistas: (faq.vistas || 0) + 1 })
    .eq('id', id);

  res.json({ ok: true, data: { ...faq, vistas: (faq.vistas || 0) + 1 } });
};

export const buscarFaqs = async (req: Request, res: Response) => {
  const { q } = req.query;

  if (!q || typeof q !== 'string') {
    throw new AppError(400, 'Parámetro de búsqueda requerido');
  }

  const searchTerm = `%${q}%`;

  const { data, error } = await supabaseAdmin
    .from('articulos_faq')
    .select('*')
    .eq('activo', true)
    .or(`titulo.ilike.${searchTerm},contenido.ilike.${searchTerm}`)
    .order('util', { ascending: false })
    .limit(20);

  if (error) throw new AppError(500, 'Error al buscar FAQs');

  res.json({ ok: true, data });
};

export const incrementarUtil = async (req: Request, res: Response) => {
  const { id } = req.params;

  const { data: faq, error } = await supabaseAdmin
    .from('articulos_faq')
    .select('util')
    .eq('id', id)
    .single();

  if (error) throw new AppError(404, 'FAQ no encontrado');

  const { data: updated, error: updateError } = await supabaseAdmin
    .from('articulos_faq')
    .update({ util: (faq.util || 0) + 1 })
    .eq('id', id)
    .select()
    .single();

  if (updateError) throw new AppError(500, 'Error al actualizar utilidad');

  res.json({ ok: true, data: updated });
};
