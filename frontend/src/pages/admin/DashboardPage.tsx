// ============================================================
// Dashboard Ejecutivo — Admin: KPIs tickets + KPIs reclamos + gráficos
// ============================================================
import { useEffect, useState, useCallback } from 'react';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import {
  Clock, Wifi, Star, Zap, TrendingUp, Download,
  RefreshCw, BookOpen, AlertTriangle, CheckCircle2, Timer,
} from 'lucide-react';
import {
  obtenerKpis, seriesMttrSemanal, distribucionEstados,
  distribucionPasarela, seriesCsatMensual, volumenTicketsDiario,
  obtenerComparativo, type ComparativoKpi,
} from '../../services/kpiService';
import {
  obtenerKpisReclamos, distribucionPorSede, motivosFrecuentes,
} from '../../services/reclamoService';
import { listarTickets } from '../../services/ticketService';
import { listarReclamos } from '../../services/reclamoService';
import { exportarTicketsCSV } from '../../utils/exportCsv';
import { useToast } from '../../context/ToastContext';
import { formatearDuracion } from '../../utils/format';
import Button from '../../components/ui/Button';
import KpiCard from '../../components/ui/KpiCard';
import type { KpiData, DataPoint } from '../../types';

const C = {
  primary: '#204D8A', yellow: '#FAE93F', green: '#30A67D',
  teal: '#15A9B8', orange: '#DE9430', magenta: '#B5127F',
  purple: '#7E2582', crimson: '#CB2054',
};

const TooltipCP = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-app-border rounded-xl shadow-lg p-3 text-xs max-w-[200px]">
      <p className="font-bold text-app-text mb-1 truncate">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }} className="font-semibold">
          {p.name}: {typeof p.value === 'number' ? p.value.toFixed(1) : p.value}
        </p>
      ))}
    </div>
  );
};

function ChartCard({ titulo, subtitulo, children }: { titulo: string; subtitulo: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-app-border shadow-sm p-4 sm:p-5">
      <div className="mb-3 sm:mb-4">
        <h2 className="font-bold text-app-text text-sm">{titulo}</h2>
        <p className="text-xs text-app-muted">{subtitulo}</p>
      </div>
      {children}
    </div>
  );
}

export default function DashboardPage() {
  const { mostrar } = useToast();
  const [kpis,          setKpis]          = useState<KpiData | null>(null);
  const [kpisReclamos,  setKpisReclamos]  = useState<Awaited<ReturnType<typeof obtenerKpisReclamos>> | null>(null);
  const [mttrSerie,     setMttrSerie]     = useState<DataPoint[]>([]);
  const [estadosDist,   setEstadosDist]   = useState<{ estado: string; cantidad: number; color: string }[]>([]);
  const [pasarelaDist,  setPasarelaDist]  = useState<{ pasarela: string; value: number; color: string }[]>([]);
  const [csatSerie,     setCsatSerie]     = useState<DataPoint[]>([]);
  const [volumen,       setVolumen]       = useState<DataPoint[]>([]);
  const [comparativo,   setComparativo]   = useState<ComparativoKpi[]>([]);
  const [sedeDist,      setSedeDist]      = useState<Awaited<ReturnType<typeof distribucionPorSede>>>([]);
  const [motivos,       setMotivos]       = useState<Awaited<ReturnType<typeof motivosFrecuentes>>>([]);
  const [cargando,      setCargando]      = useState(true);
  const [exportando,    setExportando]    = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const [k, kr, mttr, estados, pasarela, csat, vol, comp, sedes, mots] = await Promise.all([
        obtenerKpis(), obtenerKpisReclamos(),
        seriesMttrSemanal(), distribucionEstados(), distribucionPasarela(),
        seriesCsatMensual(), volumenTicketsDiario(), obtenerComparativo(),
        distribucionPorSede(), motivosFrecuentes(),
      ]);
      setKpis(k); setKpisReclamos(kr);
      setMttrSerie(mttr); setEstadosDist(estados); setPasarelaDist(pasarela);
      setCsatSerie(csat); setVolumen(vol); setComparativo(comp);
      setSedeDist(sedes); setMotivos(mots);
    } catch { mostrar('Error al cargar el dashboard.', 'error'); }
    finally { setCargando(false); }
  }, [mostrar]);

  useEffect(() => { cargar(); }, [cargar]);

  const handleExportar = async () => {
    setExportando(true);
    try {
      const tickets = await listarTickets();
      exportarTicketsCSV(tickets);
      mostrar('CSV de tickets exportado.', 'exito');
    } catch { mostrar('Error al exportar.', 'error'); }
    finally { setExportando(false); }
  };

  return (
    <div className="animate-fade-in space-y-4 sm:space-y-5">

      {/* Encabezado */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-app-muted text-sm">KPIs, SLA e indicadores en tiempo real</p>
        <div className="flex gap-2 flex-wrap">
          <Button variante="secondary" tamano="sm" icono={<RefreshCw size={15} />} onClick={cargar} cargando={cargando}>
            <span className="hidden sm:inline">Actualizar</span>
          </Button>
          <Button variante="primary" tamano="sm" icono={<Download size={15} />} onClick={handleExportar} cargando={exportando}>
            <span className="hidden sm:inline">Exportar CSV</span>
            <span className="sm:hidden">CSV</span>
          </Button>
        </div>
      </div>

      {/* ── KPIs Tickets (5) ─────────────────────────────── */}
      <div>
        <h2 className="text-xs font-bold text-app-muted uppercase tracking-wide mb-3">Tickets de cobros no reflejados</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
          <KpiCard titulo="MTTR" cargando={cargando}
            valor={kpis ? formatearDuracion(kpis.mttrPromedio) : '—'}
            meta="< 15 min" metaValor={15} actualValor={kpis?.mttrPromedio}
            mejorCuandoMenor icono={<Clock size={18} />} />
          <KpiCard titulo="Disponibilidad" cargando={cargando}
            valor={kpis ? `${kpis.disponibilidad}%` : '—'}
            meta="≥ 99.9%" metaValor={99.9} actualValor={kpis?.disponibilidad}
            icono={<Wifi size={18} />} />
          <KpiCard titulo="CSAT" cargando={cargando}
            valor={kpis ? `${kpis.csat.toFixed(1)}%` : '—'}
            meta="> 85%" metaValor={85} actualValor={kpis?.csat}
            icono={<Star size={18} />} />
          <KpiCard titulo="Conciliación Auto." cargando={cargando}
            valor={kpis ? `${kpis.conciliacionAutomatica.toFixed(1)}%` : '—'}
            meta="> 90%" metaValor={90} actualValor={kpis?.conciliacionAutomatica}
            icono={<Zap size={18} />} />
          <KpiCard titulo="Deflexión" cargando={cargando}
            valor={kpis ? `${kpis.deflexionAutoservicio}%` : '—'}
            meta="> 40%" metaValor={40} actualValor={kpis?.deflexionAutoservicio}
            icono={<TrendingUp size={18} />} />
        </div>
      </div>

      {/* ── KPIs Reclamos (5) ────────────────────────────── */}
      <div>
        <h2 className="text-xs font-bold text-app-muted uppercase tracking-wide mb-3">Libro de Reclamaciones</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
          <KpiCard titulo="Total reclamos" cargando={cargando}
            valor={kpisReclamos?.total ?? '—'} meta="Monitorear" icono={<BookOpen size={18} />} />
          <KpiCard titulo="Por vencer" cargando={cargando}
            valor={kpisReclamos?.porVencer ?? '—'} meta="0 en alerta"
            metaValor={0} actualValor={kpisReclamos?.porVencer}
            mejorCuandoMenor icono={<AlertTriangle size={18} />} />
          <KpiCard titulo="% En plazo" cargando={cargando}
            valor={kpisReclamos ? `${kpisReclamos.pctEnPlazo}%` : '—'}
            meta="> 90%" metaValor={90} actualValor={kpisReclamos?.pctEnPlazo}
            icono={<CheckCircle2 size={18} />} />
          <KpiCard titulo="% Solucionados" cargando={cargando}
            valor={kpisReclamos ? `${kpisReclamos.pctSolucionados}%` : '—'}
            meta="> 70%" metaValor={70} actualValor={kpisReclamos?.pctSolucionados}
            icono={<TrendingUp size={18} />} />
          <KpiCard titulo="Tiempo prom. resp." cargando={cargando}
            valor={kpisReclamos ? `${kpisReclamos.promedioHoras}h` : '—'}
            meta="< 72h" mejorCuandoMenor icono={<Timer size={18} />} />
        </div>
      </div>

      {/* ── Fila 1: MTTR + Volumen tickets ───────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <ChartCard titulo="MTTR por semana (min)" subtitulo="Tendencia de tiempo de resolución">
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={mttrSerie} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="etiqueta" tick={{ fontSize: 10, fill: '#5B6B85' }} />
              <YAxis tick={{ fontSize: 10, fill: '#5B6B85' }} unit=" m" width={40} />
              <Tooltip content={<TooltipCP />} />
              <Line type="monotone" dataKey="valor" name="MTTR (min)" stroke={C.primary} strokeWidth={2.5} dot={{ fill: C.primary, r: 3 }} activeDot={{ r: 5 }} />
              <Line type="monotone" data={mttrSerie.map((d) => ({ ...d, meta: 15 }))} dataKey="meta" name="Meta (15 min)" stroke={C.green} strokeWidth={1.5} strokeDasharray="5 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard titulo="Volumen de tickets por día" subtitulo="Últimos 14 días">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={volumen} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="etiqueta" tick={{ fontSize: 9, fill: '#5B6B85' }} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 10, fill: '#5B6B85' }} allowDecimals={false} width={30} />
              <Tooltip content={<TooltipCP />} />
              <Bar dataKey="valor" name="Tickets" fill={C.primary} radius={[5, 5, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* ── Fila 2: Estados tickets + Pasarela ───────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <ChartCard titulo="Tickets por estado" subtitulo="Distribución actual">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={estadosDist} layout="vertical" margin={{ top: 0, right: 10, left: 70, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis type="number" tick={{ fontSize: 10, fill: '#5B6B85' }} allowDecimals={false} />
              <YAxis type="category" dataKey="estado" tick={{ fontSize: 10, fill: '#5B6B85' }} width={68} />
              <Tooltip content={<TooltipCP />} />
              <Bar dataKey="cantidad" name="Tickets" radius={[0, 5, 5, 0]} maxBarSize={22}>
                {estadosDist.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard titulo="Distribución por pasarela" subtitulo="Niubiz vs Izipay">
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pasarelaDist} cx="50%" cy="50%" innerRadius={50} outerRadius={80}
                paddingAngle={3} dataKey="value" nameKey="pasarela"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                {pasarelaDist.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Pie>
              <Tooltip formatter={(v: number) => [v, 'Tickets']} />
              <Legend iconSize={10} wrapperStyle={{ fontSize: '11px' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* ── Fila 3: CSAT + Reclamos por sede ─────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <ChartCard titulo="CSAT mensual (%)" subtitulo="Satisfacción últimos 6 meses">
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={csatSerie} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="etiqueta" tick={{ fontSize: 10, fill: '#5B6B85' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#5B6B85' }} unit="%" width={38} />
              <Tooltip content={<TooltipCP />} />
              <Line type="monotone" dataKey="valor" name="CSAT (%)" stroke={C.green} strokeWidth={2.5} dot={{ fill: C.green, r: 3 }} activeDot={{ r: 5 }} />
              <Line type="monotone" data={csatSerie.map((d) => ({ ...d, meta: 85 }))} dataKey="meta" name="Meta (85%)" stroke={C.yellow} strokeWidth={1.5} strokeDasharray="5 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard titulo="Reclamos por sede" subtitulo="Total de reclamos por sucursal">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={sedeDist.filter((s) => s.total > 0)} layout="vertical"
              margin={{ top: 0, right: 10, left: 110, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis type="number" tick={{ fontSize: 10, fill: '#5B6B85' }} allowDecimals={false} />
              <YAxis type="category" dataKey="nombre" tick={{ fontSize: 9, fill: '#5B6B85' }} width={108} />
              <Tooltip content={<TooltipCP />} />
              <Bar dataKey="total" name="Reclamos" fill={C.magenta} radius={[0, 5, 5, 0]} maxBarSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* ── Fila 4: Motivos + Comparativo ────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <ChartCard titulo="Motivos frecuentes" subtitulo="Reclamos y quejas por motivo">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={motivos.slice(0, 6)} layout="vertical"
              margin={{ top: 0, right: 10, left: 150, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis type="number" tick={{ fontSize: 10, fill: '#5B6B85' }} allowDecimals={false} />
              <YAxis type="category" dataKey="descripcion" tick={{ fontSize: 9, fill: '#5B6B85' }} width={148} />
              <Tooltip content={<TooltipCP />} />
              <Bar dataKey="total" name="Total" fill={C.teal} radius={[0, 5, 5, 0]} maxBarSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard titulo="Antes vs. Después" subtitulo="Impacto del ServiceDesk">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={comparativo} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="nombre" tick={{ fontSize: 9, fill: '#5B6B85' }} />
              <YAxis tick={{ fontSize: 10, fill: '#5B6B85' }} width={35} />
              <Tooltip content={<TooltipCP />} />
              <Legend iconSize={10} wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="antes"   name="Antes"   fill={C.crimson} radius={[4,4,0,0]} maxBarSize={22} />
              <Bar dataKey="despues" name="Después" fill={C.green}   radius={[4,4,0,0]} maxBarSize={22} />
              <Bar dataKey="meta"    name="Meta"    fill={C.yellow}  radius={[4,4,0,0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* ── Tabla ranking sedes ───────────────────────────── */}
      <div className="bg-white rounded-2xl border border-app-border shadow-sm overflow-x-auto">
        <div className="px-4 sm:px-5 py-4 border-b border-app-border">
          <h2 className="font-bold text-app-text text-sm">Ranking de sedes por reclamos</h2>
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-app-border bg-app-bg text-app-muted uppercase tracking-wide font-bold">
              {['Sede','Total','Resueltos','% En plazo'].map((h) => (
                <th key={h} className="px-4 py-3 text-left whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sedeDist.filter((s) => s.total > 0).sort((a, b) => b.total - a.total).map((s) => (
              <tr key={s.sedeId} className="border-b border-app-border hover:bg-primary/5">
                <td className="px-4 py-2.5 font-semibold text-app-text truncate max-w-[180px]">{s.nombre}</td>
                <td className="px-4 py-2.5 font-bold text-app-text">{s.total}</td>
                <td className="px-4 py-2.5 text-accent-green font-semibold">{s.resueltos}</td>
                <td className="px-4 py-2.5">
                  <span className={`font-bold ${s.pctEnPlazo >= 80 ? 'text-accent-green' : s.pctEnPlazo >= 50 ? 'text-accent-orange' : 'text-accent-crimson'}`}>
                    {s.pctEnPlazo}%
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
