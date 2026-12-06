import { Response } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export const listarPeliculas = async (req: AuthRequest, res: Response) => {
  const { data, error } = await supabaseAdmin
    .from('peliculas_boleteria')
    .select('*')
    .eq('activo', true)
    .order('titulo');

  if (error) throw new AppError(500, 'Error al listar películas');

  res.json({ ok: true, data });
};

export const listarFunciones = async (req: AuthRequest, res: Response) => {
  const { sedeId, peliculaId, fecha } = req.query;
  const user = req.user!;

  let query = supabaseAdmin
    .from('funciones')
    .select(`
      *,
      sala:salas(id, nombre, capacidad),
      pelicula:peliculas_boleteria(id, titulo, duracion, clasificacion, formato)
    `);

  if (user.rol === 'empleado' || user.rol === 'responsable_sede') {
    query = query.eq('sede_id', user.sedeId);
  } else if (sedeId) {
    query = query.eq('sede_id', sedeId);
  }

  if (peliculaId) query = query.eq('pelicula_id', peliculaId);
  if (fecha) {
    const fechaInicio = new Date(fecha as string);
    const fechaFin = new Date(fechaInicio);
    fechaFin.setDate(fechaFin.getDate() + 1);
    query = query
      .gte('fecha_hora', fechaInicio.toISOString())
      .lt('fecha_hora', fechaFin.toISOString());
  }

  query = query.order('fecha_hora');

  const { data, error } = await query;

  if (error) throw new AppError(500, 'Error al listar funciones');

  res.json({ ok: true, data });
};

export const obtenerFuncion = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const { data: funcion, error } = await supabaseAdmin
    .from('funciones')
    .select(`
      *,
      sala:salas(id, nombre, capacidad, butacas_por_fila, filas),
      pelicula:peliculas_boleteria(id, titulo, duracion, clasificacion, formato, sinopsis)
    `)
    .eq('id', id)
    .single();

  if (error) throw new AppError(404, 'Función no encontrada');

  res.json({ ok: true, data: funcion });
};

export const listarSalas = async (req: AuthRequest, res: Response) => {
  const user = req.user!;

  if (!user.sedeId) {
    throw new AppError(400, 'Usuario sin sede asignada');
  }

  // Columna correcta: activa (no activo)
  const { data, error } = await supabaseAdmin
    .from('salas')
    .select('*')
    .eq('sede_id', user.sedeId)
    .eq('activa', true)
    .order('nombre');

  if (error) throw new AppError(500, 'Error al listar salas');

  res.json({ ok: true, data });
};

export const obtenerTarifas = async (req: AuthRequest, res: Response) => {
  const user = req.user!;

  if (!user.sedeId) {
    throw new AppError(400, 'Usuario sin sede asignada');
  }

  const { data, error } = await supabaseAdmin
    .from('tarifas')
    .select('*')
    .eq('sede_id', user.sedeId)
    .eq('activo', true)
    .order('tipo');

  if (error) throw new AppError(500, 'Error al obtener tarifas');

  res.json({ ok: true, data });
};

export const verificarPromocion = async (req: AuthRequest, res: Response) => {
  const { codigo } = req.body;

  if (!codigo) throw new AppError(400, 'Código requerido');

  const { data: promocion, error } = await supabaseAdmin
    .from('promociones')
    .select('*')
    .eq('codigo', codigo)
    .eq('activa', true)
    .single();

  if (error || !promocion) {
    res.json({ ok: true, data: { valida: false, mensaje: 'Promoción no encontrada' } });
    return;
  }

  // Verificar vigencia — columna correcta: vigencia_hasta
  const ahora = new Date();
  const fin = new Date(promocion.vigencia_hasta);

  if (ahora > fin) {
    res.json({ ok: true, data: { valida: false, mensaje: 'Promoción fuera de vigencia' } });
    return;
  }

  // Verificar usos — columnas correctas: usos_max / usos_actuales
  if (promocion.usos_max !== null && promocion.usos_actuales >= promocion.usos_max) {
    res.json({ ok: true, data: { valida: false, mensaje: 'Promoción agotada' } });
    return;
  }

  res.json({ ok: true, data: { valida: true, promocion } });
};

export const crearVenta = async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const { funcion_id, butacas, pagos, cliente_documento, cliente_nombre, promocion_id } = req.body;

  // Obtener turno activo
  const { data: turno, error: turnoError } = await supabaseAdmin
    .from('turnos_caja')
    .select('id')
    .eq('empleado_id', user.id)
    .eq('estado', 'abierto')
    .single();

  if (turnoError || !turno) {
    throw new AppError(400, 'No tienes un turno de caja abierto');
  }

  // Obtener función y verificar disponibilidad
  const { data: funcion, error: funcionError } = await supabaseAdmin
    .from('funciones')
    .select('*, sala:salas(capacidad)')
    .eq('id', funcion_id)
    .single();

  if (funcionError || !funcion) throw new AppError(404, 'Función no encontrada');

  const butacasOcupadas: string[] = funcion.butacas_ocupadas || [];
  const butacasSolicitadas: string[] = butacas.map((b: any) => b.numero);

  const conflicto = butacasSolicitadas.some((b) => butacasOcupadas.includes(b));
  if (conflicto) {
    throw new AppError(400, 'Una o más butacas ya están ocupadas');
  }

  // Calcular totales
  const subtotal: number = butacas.reduce((sum: number, b: any) => sum + Number(b.precio), 0);
  let descuento = 0;

  // Columnas correctas de promociones: tipo, valor
  if (promocion_id) {
    const { data: promo } = await supabaseAdmin
      .from('promociones')
      .select('tipo, valor')
      .eq('id', promocion_id)
      .single();

    if (promo) {
      if (promo.tipo === 'porcentaje') {
        descuento = subtotal * (promo.valor / 100);
      } else {
        // monto_fijo
        descuento = promo.valor;
      }
    }
  }

  const total = subtotal - descuento;

  // Crear venta — tabla correcta: ventas
  const { data: venta, error: ventaError } = await supabaseAdmin
    .from('ventas')
    .insert({
      turno_id: turno.id,
      sede_id: user.sedeId,
      empleado_id: user.id,
      funcion_id,
      subtotal,
      descuento,
      total,
      estado: 'completada',
    })
    .select()
    .single();

  if (ventaError) throw new AppError(500, 'Error al crear venta');

  // Insertar detalles en tabla separada: detalles_venta
  const detallesInsert = butacas.map((b: any) => ({
    venta_id: venta.id,
    butaca_id: b.numero, // se guarda como texto hasta vincular con tabla butacas
    tipo_entrada: b.tipo_entrada,
    precio: b.precio,
  }));

  const { error: detallesError } = await supabaseAdmin
    .from('detalles_venta')
    .insert(detallesInsert);

  if (detallesError) throw new AppError(500, 'Error al guardar detalles de venta');

  // Marcar butacas como ocupadas en la función
  const nuevasButacasOcupadas = [...butacasOcupadas, ...butacasSolicitadas];
  await supabaseAdmin
    .from('funciones')
    .update({ butacas_ocupadas: nuevasButacasOcupadas })
    .eq('id', funcion_id);

  // Registrar movimientos de caja — columnas correctas: tipo, monto, metodo_pago, venta_id
  for (const pago of pagos) {
    await supabaseAdmin
      .from('movimientos_caja')
      .insert({
        turno_id: turno.id,
        tipo: 'venta',
        monto: pago.monto,
        metodo_pago: pago.metodo,
        venta_id: venta.id,
      });
  }

  // Incrementar uso de promoción si aplica
  if (promocion_id) {
    await supabaseAdmin.rpc('incrementar_uso_promocion', { promo_id: promocion_id });
  }

  res.status(201).json({ ok: true, data: { venta, detalles: detallesInsert } });
};

export const listarVentasTurno = async (req: AuthRequest, res: Response) => {
  const user = req.user!;

  const { data: turno, error: turnoError } = await supabaseAdmin
    .from('turnos_caja')
    .select('id')
    .eq('empleado_id', user.id)
    .eq('estado', 'abierto')
    .single();

  if (turnoError || !turno) {
    throw new AppError(400, 'No tienes un turno de caja abierto');
  }

  // Tabla correcta: ventas
  const { data, error } = await supabaseAdmin
    .from('ventas')
    .select(`
      *,
      detalles:detalles_venta(*),
      funcion:funciones(
        fecha_hora,
        sala:salas(nombre),
        pelicula:peliculas_boleteria(titulo)
      )
    `)
    .eq('turno_id', turno.id)
    .order('created_at', { ascending: false });

  if (error) throw new AppError(500, 'Error al listar ventas');

  res.json({ ok: true, data });
};

export const anularVenta = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { motivo, pin_supervisor } = req.body;
  const user = req.user!;

  // Validar PIN (1234 para demo)
  if (pin_supervisor !== '1234') {
    throw new AppError(401, 'PIN de supervisor incorrecto');
  }

  // Obtener venta — tabla correcta: ventas
  const { data: venta, error: ventaError } = await supabaseAdmin
    .from('ventas')
    .select('*, detalles:detalles_venta(*)')
    .eq('id', id)
    .single();

  if (ventaError || !venta) throw new AppError(404, 'Venta no encontrada');

  if (venta.estado === 'anulada') {
    throw new AppError(400, 'La venta ya está anulada');
  }

  // Anular venta
  const { data: ventaAnulada, error: updateError } = await supabaseAdmin
    .from('ventas')
    .update({ estado: 'anulada' })
    .eq('id', id)
    .select()
    .single();

  if (updateError) throw new AppError(500, 'Error al anular venta');

  // Liberar butacas
  const { data: funcion } = await supabaseAdmin
    .from('funciones')
    .select('butacas_ocupadas')
    .eq('id', venta.funcion_id)
    .single();

  if (funcion) {
    const butacasVenta: string[] = (venta.detalles || []).map((d: any) => d.butaca_id);
    const butacasOcupadas: string[] = funcion.butacas_ocupadas || [];
    const nuevasButacas = butacasOcupadas.filter((b) => !butacasVenta.includes(b));

    await supabaseAdmin
      .from('funciones')
      .update({ butacas_ocupadas: nuevasButacas })
      .eq('id', venta.funcion_id);
  }

  // Registrar en tabla anulaciones (correcta)
  await supabaseAdmin
    .from('anulaciones')
    .insert({
      venta_id: id,
      empleado_id: user.id,
      motivo,
      monto: venta.total,
    });

  // Registrar movimiento de caja — tipo devolucion (enum correcto)
  await supabaseAdmin
    .from('movimientos_caja')
    .insert({
      turno_id: venta.turno_id,
      tipo: 'devolucion',
      monto: venta.total,
      metodo_pago: 'efectivo',
      venta_id: id,
      motivo,
    });

  res.json({ ok: true, data: ventaAnulada });
};

export const obtenerTurnoActivo = async (req: AuthRequest, res: Response) => {
  const user = req.user!;

  const { data: turno, error } = await supabaseAdmin
    .from('turnos_caja')
    .select('*')
    .eq('empleado_id', user.id)
    .eq('estado', 'abierto')
    .single();

  if (error) {
    res.json({ ok: true, data: null });
    return;
  }

  res.json({ ok: true, data: turno });
};

export const abrirCaja = async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const { fondo_inicial, observacion } = req.body;

  // Verificar que no haya turno abierto
  const { data: turnoExistente } = await supabaseAdmin
    .from('turnos_caja')
    .select('id')
    .eq('empleado_id', user.id)
    .eq('estado', 'abierto')
    .single();

  if (turnoExistente) {
    throw new AppError(400, 'Ya tienes un turno de caja abierto');
  }

  const { data: turno, error } = await supabaseAdmin
    .from('turnos_caja')
    .insert({
      empleado_id: user.id,
      sede_id: user.sedeId,
      fecha_apertura: new Date().toISOString(),
      fondo_inicial: Number(fondo_inicial),
      estado: 'abierto',
      observacion_apertura: observacion || null,
    })
    .select()
    .single();

  if (error) throw new AppError(500, 'Error al abrir caja');

  // Registrar movimiento apertura
  await supabaseAdmin
    .from('movimientos_caja')
    .insert({
      turno_id: turno.id,
      tipo: 'apertura',
      monto: Number(fondo_inicial),
      metodo_pago: 'efectivo',
    });

  res.status(201).json({ ok: true, data: turno });
};

export const cerrarCaja = async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const { efectivo_contado, observacion } = req.body;

  const { data: turno, error: turnoError } = await supabaseAdmin
    .from('turnos_caja')
    .select('*')
    .eq('empleado_id', user.id)
    .eq('estado', 'abierto')
    .single();

  if (turnoError || !turno) {
    throw new AppError(400, 'No tienes un turno de caja abierto');
  }

  // Calcular totales del turno
  const { data: movimientos } = await supabaseAdmin
    .from('movimientos_caja')
    .select('tipo, monto')
    .eq('turno_id', turno.id);

  const totalIngresos = movimientos
    ?.filter((m) => ['venta', 'ingreso'].includes(m.tipo))
    .reduce((sum, m) => sum + m.monto, 0) || 0;

  const totalEgresos = movimientos
    ?.filter((m) => ['devolucion', 'retiro'].includes(m.tipo))
    .reduce((sum, m) => sum + m.monto, 0) || 0;

  const efectivoEsperado = turno.fondo_inicial + totalIngresos - totalEgresos;
  const diferencia = Number(efectivo_contado) - efectivoEsperado;

  const { data: turnoCerrado, error: updateError } = await supabaseAdmin
    .from('turnos_caja')
    .update({
      estado: 'cerrado',
      fecha_cierre: new Date().toISOString(),
      efectivo_contado: Number(efectivo_contado),
      diferencia,
      observacion_cierre: observacion || null,
    })
    .eq('id', turno.id)
    .select()
    .single();

  if (updateError) throw new AppError(500, 'Error al cerrar caja');

  // Registrar movimiento cierre
  await supabaseAdmin
    .from('movimientos_caja')
    .insert({
      turno_id: turno.id,
      tipo: 'cierre',
      monto: Number(efectivo_contado),
      metodo_pago: 'efectivo',
    });

  res.json({ ok: true, data: turnoCerrado });
};

export const listarMovimientos = async (req: AuthRequest, res: Response) => {
  const user = req.user!;

  const { data: turno, error: turnoError } = await supabaseAdmin
    .from('turnos_caja')
    .select('id')
    .eq('empleado_id', user.id)
    .eq('estado', 'abierto')
    .single();

  if (turnoError || !turno) {
    throw new AppError(400, 'No tienes un turno de caja abierto');
  }

  const { data, error } = await supabaseAdmin
    .from('movimientos_caja')
    .select('*')
    .eq('turno_id', turno.id)
    .order('fecha', { ascending: false });

  if (error) throw new AppError(500, 'Error al listar movimientos');

  res.json({ ok: true, data });
};

export const listarComprasWeb = async (req: AuthRequest, res: Response) => {
  const user = req.user!;

  if (!user.sedeId) {
    throw new AppError(400, 'Usuario sin sede asignada');
  }

  const { data, error } = await supabaseAdmin
    .from('compras_web')
    .select(`
      *,
      funcion:funciones(
        fecha_hora,
        sala:salas(nombre),
        pelicula:peliculas_boleteria(titulo)
      )
    `)
    .eq('sede_id', user.sedeId)
    .eq('estado', 'Pendiente')
    .order('fecha_compra', { ascending: false });

  if (error) throw new AppError(500, 'Error al listar compras web');

  res.json({ ok: true, data });
};

export const canjearCompraWeb = async (req: AuthRequest, res: Response) => {
  const { codigo } = req.params;
  const user = req.user!;

  // Columna correcta: codigo (no codigo_canje)
  const { data: compra, error: compraError } = await supabaseAdmin
    .from('compras_web')
    .select('*')
    .eq('codigo', codigo)
    .single();

  if (compraError || !compra) throw new AppError(404, 'Compra web no encontrada');

  if (compra.estado !== 'Pendiente') {
    throw new AppError(400, 'Esta compra ya fue canjeada o cancelada');
  }

  if (compra.sede_id !== user.sedeId) {
    throw new AppError(403, 'Esta compra pertenece a otra sede');
  }

  const { data: compraCanjeada, error: updateError } = await supabaseAdmin
    .from('compras_web')
    .update({
      estado: 'Canjeada',
      fecha_canje: new Date().toISOString(),
      empleado_canje: user.id,
    })
    .eq('id', compra.id)
    .select()
    .single();

  if (updateError) throw new AppError(500, 'Error al canjear compra');

  res.json({ ok: true, data: compraCanjeada });
};
