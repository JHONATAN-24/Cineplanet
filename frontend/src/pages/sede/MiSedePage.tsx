// ============================================================
// Mi Sede — resumen general para el Responsable de Sede
// ============================================================
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2, Users, BookOpen, Clock, AlertTriangle,
  CheckCircle2, ArrowRight, TrendingUp,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { obtenerSede, listarTrabajadores } from '../../services/sedeService';
import { listarReclamosPorSede } from '../../services/reclamoService';
import { MOTIVOS_RECLAMO } from '../../data/reclamosMock';
import type { Sede, Trabajador, Reclamo } from '../../types';
import Spinner from '../../components/ui/Spinner';
import { formatearFecha } from '../../utils/format';
import { calcularPlazo } from '../../utils/plazo';
import { useSede } from '../../context/SedeContext';

export default function MiSedePage() {
  const { usuario } = useAuth();
  const { sedeActivaId, cargandoSedes } = useSede();
  const sedeId = sedeActivaId;

  const [sede,       setSede]       = useState<Sede | null>(null);
  const [trabajadores, setTrabajadores] = useState<Trabajador[]>([]);
  const [reclamos,   setReclamos]   = useState<Reclamo[]>([]);
  const [cargando,   setCargando]   = useState(true);

  useEffect(() => {
    if (!sedeId) return;
    Promise.all([
      obtenerSede(sedeId),
      listarTrabajadores(sedeId),
      listarReclamosPorSede(sedeId),
    ]).then(([s, t, r]) => {
      setSede(s); setTrabajadores(t); setReclamos(r);
    }).finally(() => setCargando(false));
  }, [sedeId]);

  if (cargando || cargandoSedes) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  if (!sede)    return <div className="text-center py-16 text-app-muted">No se encontró la sede.</div>;

  // KPIs rápidos
  const activos    = trabajadores.filter((t) => t.activo).length;
  const nuevos     = reclamos.filter((r) => r.estado === 'Registrado').length;
  const porVencer  = reclamos.filter((r) => {
    if (['Respondido','Cerrado'].includes(r.estado)) return false;
    const p = calcularPlazo(r.fechaLimite, r.estado);
    return p.semaforo === 'proximo';
  }).length;
  const respondidos = reclamos.filter((r) => ['Respondido','Cerrado'].includes(r.estado)).length;
  const pctResp    = reclamos.length > 0 ? Math.round((respondidos / reclamos.length) * 100) : 100;
  const enPlazo    = reclamos.filter((r) => r.respondidoDentroDePlazo === true).length;
  const pctPlazo   = respondidos > 0 ? Math.round((enPlazo / respondidos) * 100) : 100;

  // Datos para gráfico de reclamos por motivo
  const motivoDist = MOTIVOS_RECLAMO.map((m) => ({
    name: m.descripcion.length > 25 ? m.descripcion.slice(0, 25) + '…' : m.descripcion,
    total: reclamos.filter((r) => r.motivoId === m.id).length,
  })).filter((d) => d.total > 0).sort((a, b) => b.total - a.total).slice(0, 6);

  // Datos para gráfico de reclamos por estado
  const estadoDist = [
    { name: 'Registrado',  total: reclamos.filter((r) => r.estado === 'Registrado').length,  color: '#3B7CC0' },
    { name: 'En atención', total: reclamos.filter((r) => r.estado === 'En atención').length, color: '#15A9B8' },
    { name: 'Respondido',  total: reclamos.filter((r) => r.estado === 'Respondido').length,  color: '#30A67D' },
    { name: 'Cerrado',     total: reclamos.filter((r) => r.estado === 'Cerrado').length,     color: '#5B6B85' },
  ].filter((d) => d.total > 0);

  const stats = [
    { label: 'Trabajadores activos', valor: activos,   Icon: Users,         color: 'text-primary-light',  bg: 'bg-blue-50',   href: '/sede/personal' },
    { label: 'Reclamos nuevos',      valor: nuevos,    Icon: BookOpen,      color: 'text-accent-teal',    bg: 'bg-teal-50',   href: '/sede/reclamos' },
    { label: 'Próximos a vencer',    valor: porVencer, Icon: AlertTriangle, color: 'text-accent-orange',  bg: 'bg-orange-50', href: '/sede/reclamos' },
    { label: '% respondido',         valor: `${pctResp}%`, Icon: CheckCircle2, color: 'text-accent-green', bg: 'bg-green-50', href: '/sede/reclamos' },
  ];

  return (
    <div className="animate-fade-in space-y-4 sm:space-y-6">
      {/* Encabezado sede */}
      <div className="bg-primary-dark rounded-2xl p-5 sm:p-6 text-white">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-accent-yellow flex items-center justify-center shrink-0">
            <Building2 size={24} className="text-primary-dark" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-extrabold truncate">{sede.nombre}</h1>
            <p className="text-white/70 text-sm">{sede.ciudad}, {sede.departamento}</p>
            <p className="text-white/50 text-xs mt-0.5">{sede.direccionReferencial}</p>
          </div>
        </div>
      </div>

      {/* Stats — 2 cols móvil, 4 cols md+ */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {stats.map(({ label, valor, Icon, color, bg, href }) => (
          <Link key={label} to={href}
            className="bg-white rounded-2xl border border-app-border shadow-sm p-3 sm:p-4
              hover:border-primary-light hover:shadow-md transition-all flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl ${bg} flex items-center justify-center shrink-0`}>
              <Icon size={18} className={color} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-extrabold text-app-text leading-none">{valor}</p>
              <p className="text-xs text-app-muted font-medium mt-0.5 truncate">{label}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* KPI plazo */}
      <div className="bg-white rounded-2xl border border-app-border shadow-sm p-4 sm:p-5">
        <h2 className="font-bold text-app-text text-sm mb-4 flex items-center gap-2">
          <TrendingUp size={16} className="text-primary-light" />
          Cumplimiento de plazo de respuesta
        </h2>
        <div className="flex flex-col gap-3">
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-app-muted font-medium">% Respondido dentro del plazo</span>
              <span className="font-bold" style={{ color: pctPlazo >= 80 ? '#30A67D' : pctPlazo >= 50 ? '#DE9430' : '#CB2054' }}>
                {pctPlazo}%
              </span>
            </div>
            <div className="w-full bg-app-border rounded-full h-2.5">
              <div className="h-2.5 rounded-full transition-all"
                style={{
                  width: `${pctPlazo}%`,
                  backgroundColor: pctPlazo >= 80 ? '#30A67D' : pctPlazo >= 50 ? '#DE9430' : '#CB2054',
                }} />
            </div>
          </div>
        </div>
      </div>

      {/* Gráficos — apilados en móvil, 2 cols en lg+ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* Por estado */}
        <div className="bg-white rounded-2xl border border-app-border shadow-sm p-4 sm:p-5">
          <h2 className="font-bold text-app-text text-sm mb-4">Reclamos por estado</h2>
          {estadoDist.length === 0 ? (
            <p className="text-xs text-app-muted text-center py-6">Sin reclamos registrados aún.</p>
          ) : (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={estadoDist} margin={{ top: 0, right: 5, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#5B6B85' }} />
                <YAxis tick={{ fontSize: 10, fill: '#5B6B85' }} allowDecimals={false} width={28} />
                <Tooltip formatter={(v: number) => [v, 'Reclamos']} />
                <Bar dataKey="total" radius={[5, 5, 0, 0]} maxBarSize={40}>
                  {estadoDist.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Por motivo */}
        <div className="bg-white rounded-2xl border border-app-border shadow-sm p-4 sm:p-5">
          <h2 className="font-bold text-app-text text-sm mb-4">Motivos frecuentes</h2>
          {motivoDist.length === 0 ? (
            <p className="text-xs text-app-muted text-center py-6">Sin datos suficientes.</p>
          ) : (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={motivoDist} layout="vertical" margin={{ top: 0, right: 10, left: 80, bottom: 0 }}>
                <XAxis type="number" tick={{ fontSize: 10, fill: '#5B6B85' }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9, fill: '#5B6B85' }} width={78} />
                <Tooltip formatter={(v: number) => [v, 'Reclamos']} />
                <Bar dataKey="total" fill="#204D8A" radius={[0, 5, 5, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Accesos rápidos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {[
          { label: 'Ver todo el personal', sub: `${activos} trabajadores activos`, href: '/sede/personal', Icon: Users },
          { label: 'Gestionar reclamos',   sub: `${reclamos.length} reclamos en total`,  href: '/sede/reclamos', Icon: BookOpen },
        ].map(({ label, sub, href, Icon }) => (
          <Link key={href} to={href}
            className="bg-white rounded-2xl border border-app-border shadow-sm p-4
              hover:border-primary-light hover:shadow-md transition-all group flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Icon size={18} className="text-primary" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-app-text text-sm truncate">{label}</p>
                <p className="text-xs text-app-muted">{sub}</p>
              </div>
            </div>
            <ArrowRight size={16} className="text-app-muted group-hover:text-primary-light shrink-0" />
          </Link>
        ))}
      </div>

      <p className="text-xs text-app-muted text-center pb-2">
        Sede activa desde {formatearFecha(sede.activo ? '2026-09-01T00:00:00.000Z' : '')}
      </p>
    </div>
  );
}
