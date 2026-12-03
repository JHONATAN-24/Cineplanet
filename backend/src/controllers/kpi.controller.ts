import { Response } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export const obtenerKpis = async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const sedeId = user.rol === 'responsable_sede' ? user.sedeId : null;

  // MTTR Promedio (en horas)
  let mttrQuery = supabaseAdmin
    .from('tickets')
    .select('tiempo_resolucion')
    .eq('estado', 'Cerrado')
    .not('tiempo_resolucion', 'is', null);

  if (sedeId) mttrQuery = mttrQuery.eq('sede_id', sedeId);

  const { data: ticketsCerrados } = await mttrQuery;
  const mttrPromedio = ticketsCerrados && ticketsCerrados.length > 0
    ? ticketsCerrados.reduce((sum, t) => sum + (t.tiempo_resolucion || 0), 0) / ticketsCerrados.length
    : 0;

  // CSAT (escala 1-5 convertida a 0-100)
  let csatQuery = supabaseAdmin
    .from('encuestas_satisfaccion')
    .select('calificacion');

  if (sedeId) {
    const { data: ticketsIds } = await supabaseAdmin
      .from('tickets')
      .select('id')
      .eq('sede_id', sedeId);
    
    const ids = ticketsIds?.map(t => t.id) || [];
    if (ids.length > 0) {
      csatQuery = csatQuery.in('ticket_id', ids);
    }
  }

  const { data: encuestas } = await csatQuery;
  const csat = encuestas && encuestas.length > 0
    ? (encuestas.reduce((sum, e) => sum + e.calificacion, 0) / encuestas.length) * 20
    : 0;

  // Conciliación Automática
  let conciliacionQuery = supabaseAdmin
    .from('tickets')
    .select('conciliado_automaticamente');

  if (sedeId) conciliacionQuery = conciliacionQuery.eq('sede_id', sedeId);

  const { data: ticketsConciliacion } = await conciliacionQuery;
  const totalTickets = ticketsConciliacion?.length || 0;
  const conciliadosAuto = ticketsConciliacion?.filter(t => t.conciliado_automaticamente).length || 0;
  const conciliacionAutomatica = totalTickets > 0 ? (conciliadosAuto / totalTickets) * 100 : 0;

  // Total Reclamos
  let reclamosQuery = supabaseAdmin
    .from('reclamos')
    .select('id', { count: 'exact', head: true });

  if (sedeId) reclamosQuery = reclamosQuery.eq('sede_id', sedeId);

  const { count: totalReclamos } = await reclamosQuery;

  // Reclamos por vencer (menos de 3 días para fecha_limite)
  const tresDias = new Date();
  tresDias.setDate(tresDias.getDate() + 3);

  let reclamosPorVencerQuery = supabaseAdmin
    .from('reclamos')
    .select('id', { count: 'exact', head: true })
    .lt('fecha_limite', tresDias.toISOString())
    .neq('estado', 'Cerrado');

  if (sedeId) reclamosPorVencerQuery = reclamosPorVencerQuery.eq('sede_id', sedeId);

  const { count: reclamosPorVencer } = await reclamosPorVencerQuery;

  // Porcentaje respondidos en plazo
  let reclamosRespondidosQuery = supabaseAdmin
    .from('reclamos')
    .select('respondido_dentro_plazo')
    .not('respondido_dentro_plazo', 'is', null);

  if (sedeId) reclamosRespondidosQuery = reclamosRespondidosQuery.eq('sede_id', sedeId);

  const { data: reclamosRespondidos } = await reclamosRespondidosQuery;
  const totalRespondidos = reclamosRespondidos?.length || 0;
  const respondidosEnPlazo = reclamosRespondidos?.filter(r => r.respondido_dentro_plazo).length || 0;
  const pctRespondidosEnPlazo = totalRespondidos > 0 ? (respondidosEnPlazo / totalRespondidos) * 100 : 0;

  // Porcentaje solucionados
  let reclamosSolucionadosQuery = supabaseAdmin
    .from('reclamos')
    .select('estado', { count: 'exact' });

  if (sedeId) reclamosSolucionadosQuery = reclamosSolucionadosQuery.eq('sede_id', sedeId);

  const { data: reclamosEstados } = await reclamosSolucionadosQuery;
  const totalReclamosEstados = reclamosEstados?.length || 0;
  const solucionados = reclamosEstados?.filter(r => r.estado === 'Cerrado' || r.estado === 'Resuelto').length || 0;
  const pctSolucionados = totalReclamosEstados > 0 ? (solucionados / totalReclamosEstados) * 100 : 0;

  // Tiempo promedio respuesta en horas
  let reclamosTiempoQuery = supabaseAdmin
    .from('reclamos')
    .select('fecha_registro, fecha_respuesta')
    .not('fecha_respuesta', 'is', null);

  if (sedeId) reclamosTiempoQuery = reclamosTiempoQuery.eq('sede_id', sedeId);

  const { data: reclamosTiempo } = await reclamosTiempoQuery;
  let tiempoPromedioRespuestaHoras = 0;
  if (reclamosTiempo && reclamosTiempo.length > 0) {
    const tiempoTotal = reclamosTiempo.reduce((sum, r) => {
      const registro = new Date(r.fecha_registro);
      const respuesta = new Date(r.fecha_respuesta);
      const horas = (respuesta.getTime() - registro.getTime()) / (1000 * 60 * 60);
      return sum + horas;
    }, 0);
    tiempoPromedioRespuestaHoras = tiempoTotal / reclamosTiempo.length;
  }

  res.json({
    ok: true,
    data: {
      mttrPromedio: Number(mttrPromedio.toFixed(2)),
      csat: Number(csat.toFixed(2)),
      conciliacionAutomatica: Number(conciliacionAutomatica.toFixed(2)),
      totalReclamos: totalReclamos || 0,
      reclamosPorVencer: reclamosPorVencer || 0,
      pctRespondidosEnPlazo: Number(pctRespondidosEnPlazo.toFixed(2)),
      pctSolucionados: Number(pctSolucionados.toFixed(2)),
      tiempoPromedioRespuestaHoras: Number(tiempoPromedioRespuestaHoras.toFixed(2))
    }
  });
};

export const seriesMttr = async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const sedeId = user.rol === 'responsable_sede' ? user.sedeId : null;

  // Últimas 8 semanas
  const semanas = [];
  for (let i = 7; i >= 0; i--) {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() - (i * 7));
    semanas.push(fecha);
  }

  const series = await Promise.all(semanas.map(async (inicio) => {
    const fin = new Date(inicio);
    fin.setDate(fin.getDate() + 7);

    let query = supabaseAdmin
      .from('tickets')
      .select('tiempo_resolucion')
      .eq('estado', 'Cerrado')
      .gte('fecha_cierre', inicio.toISOString())
      .lt('fecha_cierre', fin.toISOString())
      .not('tiempo_resolucion', 'is', null);

    if (sedeId) query = query.eq('sede_id', sedeId);

    const { data } = await query;
    const promedio = data && data.length > 0
      ? data.reduce((sum, t) => sum + (t.tiempo_resolucion || 0), 0) / data.length
      : 0;

    return {
      semana: `${inicio.getDate()}/${inicio.getMonth() + 1}`,
      mttr: Number(promedio.toFixed(2))
    };
  }));

  res.json({ ok: true, data: series });
};

export const distribucionEstados = async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const sedeId = user.rol === 'responsable_sede' ? user.sedeId : null;

  let query = supabaseAdmin
    .from('tickets')
    .select('estado');

  if (sedeId) query = query.eq('sede_id', sedeId);

  const { data } = await query;

  const distribucion = data?.reduce((acc: any, ticket) => {
    acc[ticket.estado] = (acc[ticket.estado] || 0) + 1;
    return acc;
  }, {});

  const result = Object.entries(distribucion || {}).map(([estado, cantidad]) => ({
    estado,
    cantidad
  }));

  res.json({ ok: true, data: result });
};

export const distribucionPasarela = async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const sedeId = user.rol === 'responsable_sede' ? user.sedeId : null;

  let query = supabaseAdmin
    .from('tickets')
    .select('pasarela_pago');

  if (sedeId) query = query.eq('sede_id', sedeId);

  const { data } = await query;

  const distribucion = data?.reduce((acc: any, ticket) => {
    const pasarela = ticket.pasarela_pago || 'No especificada';
    acc[pasarela] = (acc[pasarela] || 0) + 1;
    return acc;
  }, {});

  const result = Object.entries(distribucion || {}).map(([pasarela, cantidad]) => ({
    pasarela,
    cantidad
  }));

  res.json({ ok: true, data: result });
};

export const seriesCsat = async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const sedeId = user.rol === 'responsable_sede' ? user.sedeId : null;

  // Últimos 6 meses
  const meses = [];
  for (let i = 5; i >= 0; i--) {
    const fecha = new Date();
    fecha.setMonth(fecha.getMonth() - i);
    meses.push(fecha);
  }

  const series = await Promise.all(meses.map(async (mes) => {
    const inicioMes = new Date(mes.getFullYear(), mes.getMonth(), 1);
    const finMes = new Date(mes.getFullYear(), mes.getMonth() + 1, 0);

    let ticketsQuery = supabaseAdmin
      .from('tickets')
      .select('id')
      .gte('fecha_creacion', inicioMes.toISOString())
      .lte('fecha_creacion', finMes.toISOString());

    if (sedeId) ticketsQuery = ticketsQuery.eq('sede_id', sedeId);

    const { data: tickets } = await ticketsQuery;
    const ticketIds = tickets?.map(t => t.id) || [];

    if (ticketIds.length === 0) {
      return {
        mes: `${mes.getMonth() + 1}/${mes.getFullYear()}`,
        csat: 0
      };
    }

    const { data: encuestas } = await supabaseAdmin
      .from('encuestas_satisfaccion')
      .select('calificacion')
      .in('ticket_id', ticketIds);

    const promedio = encuestas && encuestas.length > 0
      ? (encuestas.reduce((sum, e) => sum + e.calificacion, 0) / encuestas.length) * 20
      : 0;

    return {
      mes: `${mes.getMonth() + 1}/${mes.getFullYear()}`,
      csat: Number(promedio.toFixed(2))
    };
  }));

  res.json({ ok: true, data: series });
};

export const volumenDiario = async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const sedeId = user.rol === 'responsable_sede' ? user.sedeId : null;

  // Últimos 14 días
  const dias = [];
  for (let i = 13; i >= 0; i--) {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() - i);
    dias.push(fecha);
  }

  const series = await Promise.all(dias.map(async (dia) => {
    const inicioDia = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate());
    const finDia = new Date(inicioDia);
    finDia.setDate(finDia.getDate() + 1);

    let query = supabaseAdmin
      .from('tickets')
      .select('id', { count: 'exact', head: true })
      .gte('fecha_creacion', inicioDia.toISOString())
      .lt('fecha_creacion', finDia.toISOString());

    if (sedeId) query = query.eq('sede_id', sedeId);

    const { count } = await query;

    return {
      fecha: `${dia.getDate()}/${dia.getMonth() + 1}`,
      cantidad: count || 0
    };
  }));

  res.json({ ok: true, data: series });
};

export const obtenerComparativo = async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const sedeId = user.rol === 'responsable_sede' ? user.sedeId : null;

  // Calcular MTTR actual
  let mttrQuery = supabaseAdmin
    .from('tickets')
    .select('tiempo_resolucion')
    .eq('estado', 'Cerrado')
    .not('tiempo_resolucion', 'is', null);

  if (sedeId) mttrQuery = mttrQuery.eq('sede_id', sedeId);

  const { data: ticketsCerrados } = await mttrQuery;
  const mttrActual = ticketsCerrados && ticketsCerrados.length > 0
    ? ticketsCerrados.reduce((sum, t) => sum + (t.tiempo_resolucion || 0), 0) / ticketsCerrados.length
    : 0;

  // CSAT actual
  let csatQuery = supabaseAdmin
    .from('encuestas_satisfaccion')
    .select('calificacion');

  if (sedeId) {
    const { data: ticketsIds } = await supabaseAdmin
      .from('tickets')
      .select('id')
      .eq('sede_id', sedeId);
    
    const ids = ticketsIds?.map(t => t.id) || [];
    if (ids.length > 0) {
      csatQuery = csatQuery.in('ticket_id', ids);
    }
  }

  const { data: encuestas } = await csatQuery;
  const csatActual = encuestas && encuestas.length > 0
    ? (encuestas.reduce((sum, e) => sum + e.calificacion, 0) / encuestas.length) * 20
    : 0;

  // Conciliación actual
  let conciliacionQuery = supabaseAdmin
    .from('tickets')
    .select('conciliado_automaticamente');

  if (sedeId) conciliacionQuery = conciliacionQuery.eq('sede_id', sedeId);

  const { data: ticketsConciliacion } = await conciliacionQuery;
  const totalTickets = ticketsConciliacion?.length || 0;
  const conciliadosAuto = ticketsConciliacion?.filter(t => t.conciliado_automaticamente).length || 0;
  const conciliacionActual = totalTickets > 0 ? (conciliadosAuto / totalTickets) * 100 : 0;

  // Deflexión (calculada como tickets resueltos sin intervención humana)
  let deflexionQuery = supabaseAdmin
    .from('tickets')
    .select('resuelto_sin_intervencion');

  if (sedeId) deflexionQuery = deflexionQuery.eq('sede_id', sedeId);

  const { data: ticketsDeflexion } = await deflexionQuery;
  const totalDeflexion = ticketsDeflexion?.length || 0;
  const resueltosSinIntervencion = ticketsDeflexion?.filter(t => t.resuelto_sin_intervencion).length || 0;
  const deflexionActual = totalDeflexion > 0 ? (resueltosSinIntervencion / totalDeflexion) * 100 : 0;

  const comparativo = [
    {
      metrica: 'MTTR',
      antes: 48,
      despues: Number(mttrActual.toFixed(2)),
      meta: 24,
      unidad: 'horas'
    },
    {
      metrica: 'CSAT',
      antes: 65,
      despues: Number(csatActual.toFixed(2)),
      meta: 85,
      unidad: '%'
    },
    {
      metrica: 'Conciliación',
      antes: 60,
      despues: Number(conciliacionActual.toFixed(2)),
      meta: 90,
      unidad: '%'
    },
    {
      metrica: 'Deflexión',
      antes: 20,
      despues: Number(deflexionActual.toFixed(2)),
      meta: 40,
      unidad: '%'
    }
  ];

  res.json({ ok: true, data: comparativo });
};
