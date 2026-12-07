import { Response } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export const listarPeliculas = async (req: AuthRequest, res: Response) => {
  const { estado, genero } = req.query;

  let query = supabaseAdmin
    .from('peliculas_boleteria')
    .select('id, codigo, titulo, descripcion, genero, clasificacion, duracion, director, actores, formatos, idioma, subtitulos, estado')
    .order('codigo');

  // Por defecto solo las que están en cartelera o próximamente
  if (estado) {
    query = query.eq('estado', estado);
  } else {
    query = query.in('estado', ['En cartelera', 'Próximamente']);
  }

  if (genero) query = query.ilike('genero', `%${genero}%`);

  const { data, error } = await query;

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
      sala:salas(id, numero, aforo, tipo),
      pelicula:peliculas_boleteria(id, titulo, duracion, clasificacion, formatos)
    `)
    .neq('estado', 'cancelada');

  if (user.rol === 'empleado' || user.rol === 'responsable_sede') {
    query = query.eq('sede_id', user.sedeId);
  } else if (sedeId) {
    query = query.eq('sede_id', sedeId);
  }

  if (peliculaId) query = query.eq('pelicula_id', peliculaId);
  if (fecha) {
    query = query.eq('fecha_inicio', fecha as string);
  }

  query = query.order('fecha_hora_inicio');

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
      sala:salas(id, numero, aforo, tipo, filas, columnas),
      pelicula:peliculas_boleteria(id, titulo, duracion, clasificacion, formatos, descripcion, director, actores)
    `)
    .eq('id', id)
    .single();

  if (error) throw new AppError(404, 'Función no encontrada');

  // Traer butacas de esta función (tabla nueva)
  const { data: butacas } = await supabaseAdmin
    .from('butacas')
    .select('id, fila, numero, codigo, estado')
    .eq('funcion_id', id)
    .order('fila')
    .order('numero');

  res.json({ ok: true, data: { ...funcion, butacas: butacas || [] } });
};

export const listarSalas = async (req: AuthRequest, res: Response) => {
  const user = req.user!;

  if (!user.sedeId) {
    throw new AppError(400, 'Usuario sin sede asignada');
  }

  // Columnas actualizadas: numero, aforo, tipo (según clase Sala del amigo)
  const { data, error } = await supabaseAdmin
    .from('salas')
    .select('id, numero, aforo, tipo, filas, columnas, activa')
    .eq('sede_id', user.sedeId)
    .eq('activa', true)
    .order('numero');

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

  if (turnoError || !turno) throw new AppError(400, 'No tienes un turno de caja abierto');

  // Verificar butacas en la tabla butacas (nueva estructura)
  const butacaIds: string[] = butacas.map((b: any) => b.butaca_id);

  const { data: butacasDB, error: butacasError } = await supabaseAdmin
    .from('butacas')
    .select('id, fila, numero, codigo, estado')
    .in('id', butacaIds)
    .eq('funcion_id', funcion_id);

  if (butacasError || !butacasDB || butacasDB.length !== butacaIds.length) {
    throw new AppError(400, 'Una o más butacas no encontradas para esta función');
  }

  const ocupadas = butacasDB.filter((b: any) => b.estado !== 'disponible');
  if (ocupadas.length > 0) {
    const codigos = ocupadas.map((b: any) => b.codigo).join(', ');
    throw new AppError(400, `Butacas no disponibles: ${codigos}`);
  }

  // Calcular totales
  const subtotal: number = butacas.reduce((sum: number, b: any) => sum + Number(b.precio), 0);
  let descuento = 0;

  if (promocion_id) {
    const { data: promo } = await supabaseAdmin
      .from('promociones')
      .select('tipo, valor')
      .eq('id', promocion_id)
      .single();

    if (promo) {
      descuento = promo.tipo === 'porcentaje'
        ? subtotal * (promo.valor / 100)
        : promo.valor;
    }
  }

  const total = subtotal - descuento;

  // Crear venta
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
      dni_cliente: cliente_documento || null,
      nombre_cliente: cliente_nombre || null,
      pagos,
    })
    .select()
    .single();

  if (ventaError) throw new AppError(500, 'Error al crear venta');

  // Crear entradas (una por butaca, reemplaza detalles_venta)
  const entradasInsert = butacas.map((b: any, i: number) => ({
    venta_id: venta.id,
    butaca_id: b.butaca_id,
    tipo_entrada: b.tipo_entrada,
    precio: b.precio,
    numero_boleto: `${venta.id.substring(0, 8).toUpperCase()}-${String(i + 1).padStart(2, '0')}`,
    codigo_qr: `QR-${venta.id}-${b.butaca_id}`,
  }));

  const { error: entradasError } = await supabaseAdmin
    .from('entradas')
    .insert(entradasInsert);

  if (entradasError) throw new AppError(500, 'Error al registrar entradas');

  // Marcar butacas como ocupadas
  await supabaseAdmin
    .from('butacas')
    .update({ estado: 'ocupada' })
    .in('id', butacaIds);

  // Registrar movimientos de caja
  for (const pago of pagos) {
    await supabaseAdmin
      .from('movimientos_caja')
      .insert({
        turno_id: turno.id,
        tipo: 'venta',
        monto: pago.monto,
        metodo_pago: pago.metodo,
        venta_id: venta.id,
        empleado_id: user.id,
      });
  }

  if (promocion_id) {
    await supabaseAdmin.rpc('incrementar_uso_promocion', { promo_id: promocion_id });
  }

  res.status(201).json({ ok: true, data: { venta, entradas: entradasInsert } });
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

  // Tabla correcta: ventas con entradas
  const { data, error } = await supabaseAdmin
    .from('ventas')
    .select(`
      *,
      entradas:entradas(
        id, tipo_entrada, precio, numero_boleto, codigo_qr, canjeada,
        butaca:butacas(fila, numero, codigo)
      ),
      funcion:funciones(
        fecha_inicio, hora_inicio,
        sala:salas(numero, tipo),
        pelicula:peliculas_boleteria(titulo)
      )
    `)
    .eq('turno_id', turno.id)
    .order('fecha', { ascending: false });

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
