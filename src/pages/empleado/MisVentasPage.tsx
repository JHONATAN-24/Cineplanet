// ============================================================
// Mis ventas del turno — tabla/cards + totales + exportar CSV
// ============================================================
import { useEffect, useState, useCallback } from 'react';
import {
  ShoppingCart, Search, SlidersHorizontal,
  Download, ChevronLeft, ChevronRight, X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { listarVentasTurno } from '../../services/boleteria/ventaService';
import { obtenerTurnoActivo } from '../../services/boleteria/cajaService';
import { leerLS } from '../../services/storageBoleteria';
import { BKEYS } from '../../services/storageBoleteria';
import type { Venta, Funcion, PeliculaBoleteria, MetodoPago } from '../../types/boleteria';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import { formatearFechaHora, formatearSoles } from '../../utils/format';

const POR_PAGINA = 10;

type FiltroEstado = 'activa' | 'anulada' | '';
type FiltroMetodo = MetodoPago | '';

export default function MisVentasPage() {
  const { usuario } = useAuth();
  const { mostrar } = useToast();
  const sedeId = usuario?.sedeId ?? '';

  const [ventas,     setVentas]     = useState<Venta[]>([]);
  const [cargando,   setCargando]   = useState(true);
  const [sinTurno,   setSinTurno]   = useState(false);

  // Filtros
  const [busqueda,   setBusqueda]   = useState('');
  const [filEstado,  setFilEstado]  = useState<FiltroEstado>('');
  const [filMetodo,  setFilMetodo]  = useState<FiltroMetodo>('');
  const [filtrosOpen, setFiltrosOpen] = useState(false);
  const [pagina,     setPagina]     = useState(1);

  const funciones  = leerLS<Funcion[]>(BKEYS.funciones) ?? [];
  const peliculas  = leerLS<PeliculaBoleteria[]>(BKEYS.peliculas) ?? [];

  const tituloPel = (funcionId: string) => {
    const f = funciones.find(x => x.id === funcionId);
    return f ? (peliculas.find(p => p.id === f.peliculaId)?.titulo ?? '—') : '—';
  };

  const cargar = useCallback(async () => {
    if (!usuario) return;
    setCargando(true);
    const t = await obtenerTurnoActivo(usuario.id, sedeId);
    if (!t) { setSinTurno(true); setCargando(false); return; }
    const v = await listarVentasTurno(t.id);
    setVentas(v);
    setCargando(false);
  }, [usuario, sedeId]);

  useEffect(() => { cargar(); }, [cargar]);

  useEffect(() => { setPagina(1); }, [busqueda, filEstado, filMetodo]);

  // Filtrado
  const filtradas = ventas.filter(v => {
    const matchBus   = !busqueda  || (v.comprobante?.serie + '-' + String(v.comprobante?.correlativo).padStart(6,'0')).includes(busqueda.toUpperCase()) || (v.dniCliente ?? '').includes(busqueda) || tituloPel(v.funcionId).toLowerCase().includes(busqueda.toLowerCase());
    const matchEst   = !filEstado || v.estado === filEstado;
    const matchMet   = !filMetodo || v.pagos.some(p => p.metodo === filMetodo);
    return matchBus && matchEst && matchMet;
  });

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const paginadas    = filtradas.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);

  // Totales al pie
  const totEfectivo  = ventas.filter(v => v.estado === 'activa').flatMap(v => v.pagos).filter(p => p.metodo === 'efectivo').reduce((s, p) => s + p.monto, 0);
  const totTarjeta   = ventas.filter(v => v.estado === 'activa').flatMap(v => v.pagos).filter(p => p.metodo === 'tarjeta').reduce((s, p) => s + p.monto, 0);
  const totBilletera = ventas.filter(v => v.estado === 'activa').flatMap(v => v.pagos).filter(p => p.metodo === 'billetera').reduce((s, p) => s + p.monto, 0);
  const totGeneral   = totEfectivo + totTarjeta + totBilletera;
  const totBoletos   = ventas.filter(v => v.estado === 'activa').reduce((s, v) => s + v.detalles.length, 0);
  const totAnuladas  = ventas.filter(v => v.estado === 'anulada').length;

  const hayFiltros = !!(busqueda || filEstado || filMetodo);

  // Exportar CSV
  const exportarCSV = () => {
    const cabeceras = ['Comprobante','Hora','Película','Butacas','Tipo Entrada','Método Pago','Total','Estado'];
    const filas = filtradas.map(v => [
      `${v.comprobante?.serie}-${String(v.comprobante?.correlativo).padStart(6,'0')}`,
      formatearFechaHora(v.fecha),
      tituloPel(v.funcionId),
      v.detalles.map(d => d.butacaId).join(' | '),
      v.detalles.map(d => d.tipoEntrada).join(' | '),
      v.pagos.map(p => `${p.metodo}:${formatearSoles(p.monto)}`).join(' + '),
      formatearSoles(v.total),
      v.estado,
    ]);
    const csv = [cabeceras, ...filas].map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ventas-turno-${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    mostrar('Reporte CSV exportado.', 'exito');
  };

  if (cargando) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;

  if (sinTurno) return (
    <div className="max-w-lg mx-auto animate-fade-in">
      <EmptyState icono={ShoppingCart} titulo="Caja cerrada"
        descripcion="Abre la caja para ver y registrar ventas del turno." />
    </div>
  );

  return (
    <div className="animate-fade-in">
      {/* Encabezado */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-app-text flex items-center gap-2">
            <ShoppingCart size={22} className="text-primary shrink-0" /> Mis ventas del turno
          </h1>
          <p className="text-app-muted text-sm mt-0.5">{ventas.length} operacion{ventas.length !== 1 ? 'es' : ''} · {totBoletos} boleto{totBoletos !== 1 ? 's' : ''}</p>
        </div>
        <Button variante="primary" tamano="sm" icono={<Download size={15} />} onClick={exportarCSV}>
          <span className="hidden sm:inline">Exportar CSV</span>
          <span className="sm:hidden">CSV</span>
        </Button>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        {[
          { label: 'Total ventas',  val: formatearSoles(totGeneral),  color: 'text-accent-green' },
          { label: 'Efectivo',      val: formatearSoles(totEfectivo),  color: 'text-primary-light' },
          { label: 'Tarjeta',       val: formatearSoles(totTarjeta),   color: 'text-accent-teal' },
          { label: 'Anulaciones',   val: String(totAnuladas),          color: 'text-accent-crimson' },
        ].map(({ label, val, color }) => (
          <div key={label} className="bg-white rounded-2xl border border-app-border shadow-sm p-3 sm:p-4">
            <p className="text-xs text-app-muted mb-1 truncate">{label}</p>
            <p className={`text-lg sm:text-xl font-extrabold ${color}`}>{val}</p>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-2xl border border-app-border shadow-sm p-3 sm:p-4 mb-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted" />
            <input type="search" placeholder="N° comprobante, DNI o película…"
              value={busqueda} onChange={e => setBusqueda(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 text-sm border-2 border-app-border rounded-xl focus:outline-none focus:border-primary min-h-[44px]" />
          </div>
          <button onClick={() => setFiltrosOpen(v => !v)}
            className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border-2 text-sm font-semibold transition-colors min-h-[44px] min-w-[44px]
              ${filtrosOpen || hayFiltros ? 'border-primary bg-primary/5 text-primary' : 'border-app-border text-app-muted'}`}>
            <SlidersHorizontal size={16} /><span className="hidden sm:inline">Filtros</span>
          </button>
        </div>
        <div className={`overflow-hidden transition-all duration-200 ${filtrosOpen ? 'max-h-32 mt-3' : 'max-h-0'}`}>
          <div className="flex flex-col sm:flex-row gap-2">
            <select value={filEstado} onChange={e => setFilEstado(e.target.value as FiltroEstado)}
              className="flex-1 text-sm border-2 border-app-border rounded-xl px-3 py-2.5 focus:outline-none focus:border-primary bg-white min-h-[44px]">
              <option value="">Todos los estados</option>
              <option value="activa">Activa</option>
              <option value="anulada">Anulada</option>
            </select>
            <select value={filMetodo} onChange={e => setFilMetodo(e.target.value as FiltroMetodo)}
              className="flex-1 text-sm border-2 border-app-border rounded-xl px-3 py-2.5 focus:outline-none focus:border-primary bg-white min-h-[44px]">
              <option value="">Todos los métodos</option>
              <option value="efectivo">Efectivo</option>
              <option value="tarjeta">Tarjeta</option>
              <option value="billetera">Billetera digital</option>
            </select>
            {hayFiltros && (
              <button onClick={() => { setBusqueda(''); setFilEstado(''); setFilMetodo(''); }}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-semibold text-accent-crimson border-2 border-accent-crimson/30 rounded-xl hover:bg-red-50 min-h-[44px]">
                <X size={15} /> Limpiar
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="text-xs text-app-muted mb-3 font-medium px-1">{filtradas.length} resultado{filtradas.length !== 1 ? 's' : ''}</p>

      {/* Vista MÓVIL — cards */}
      <div className="md:hidden flex flex-col gap-3">
        {paginadas.length === 0 ? (
          <div className="bg-white rounded-2xl border border-app-border shadow-sm">
            <EmptyState icono={ShoppingCart} titulo="Sin resultados" descripcion="Ajusta los filtros de búsqueda." />
          </div>
        ) : paginadas.map(v => (
          <div key={v.id}
            className={`bg-white rounded-2xl border shadow-sm p-4 ${v.estado === 'anulada' ? 'border-accent-crimson/30 opacity-70' : 'border-app-border'}`}>
            <div className="flex items-start justify-between gap-2 mb-2">
              <span className="font-mono text-xs font-bold text-primary">
                {v.comprobante?.serie}-{String(v.comprobante?.correlativo).padStart(6,'0')}
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${v.estado === 'anulada' ? 'bg-red-100 text-accent-crimson' : 'bg-green-100 text-accent-green'}`}>
                {v.estado}
              </span>
            </div>
            <p className="font-semibold text-app-text text-sm truncate">{tituloPel(v.funcionId)}</p>
            <p className="text-xs text-app-muted">{formatearFechaHora(v.fecha)}</p>
            <div className="flex flex-wrap gap-1 mt-2">
              {v.detalles.map(d => (
                <span key={d.id} className="text-xs bg-primary/10 text-primary font-bold px-1.5 py-0.5 rounded">{d.butacaId}</span>
              ))}
            </div>
            <div className="flex items-center justify-between mt-2">
              <div className="flex gap-2 text-xs text-app-muted">
                {v.pagos.map((p, i) => (
                  <span key={i} className="capitalize">{p.metodo}</span>
                ))}
              </div>
              <span className="font-extrabold text-app-text">{formatearSoles(v.total)}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Vista ESCRITORIO — tabla */}
      <div className="hidden md:block bg-white rounded-2xl border border-app-border shadow-sm overflow-x-auto">
        <table className="w-full text-sm" role="table">
          <thead>
            <tr className="border-b border-app-border bg-app-bg text-xs font-bold text-app-muted uppercase tracking-wide">
              {['Comprobante','Hora','Película','Butacas','Tipo','Método','Total','Estado'].map(h => (
                <th key={h} className="px-4 py-3 text-left whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginadas.length === 0 ? (
              <tr><td colSpan={8}>
                <EmptyState icono={ShoppingCart} titulo="Sin resultados" descripcion="Ajusta los filtros." />
              </td></tr>
            ) : paginadas.map(v => (
              <tr key={v.id}
                className={`border-b border-app-border transition-colors ${v.estado === 'anulada' ? 'opacity-60' : 'hover:bg-primary/5'}`}>
                <td className="px-4 py-3 font-mono text-xs font-bold text-primary">
                  {v.comprobante?.serie}-{String(v.comprobante?.correlativo).padStart(6,'0')}
                </td>
                <td className="px-4 py-3 text-xs text-app-muted whitespace-nowrap">{formatearFechaHora(v.fecha)}</td>
                <td className="px-4 py-3 text-xs font-semibold max-w-[140px] truncate">{tituloPel(v.funcionId)}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {v.detalles.map(d => (
                      <span key={d.id} className="text-[10px] bg-primary/10 text-primary font-bold px-1.5 py-0.5 rounded">{d.butacaId}</span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-app-muted">
                  {v.detalles.map(d => d.tipoEntrada).join(', ')}
                </td>
                <td className="px-4 py-3 text-xs capitalize text-app-muted">
                  {v.pagos.map(p => p.metodo).join(' + ')}
                </td>
                <td className="px-4 py-3 font-extrabold text-app-text whitespace-nowrap">{formatearSoles(v.total)}</td>
                <td className="px-4 py-3">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${v.estado === 'anulada' ? 'bg-red-100 text-accent-crimson' : 'bg-green-100 text-accent-green'}`}>
                    {v.estado}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Totales al pie */}
      <div className="bg-primary/5 border border-primary/10 rounded-2xl p-4 mt-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {[
            ['Boletos vendidos', totBoletos],
            ['Total efectivo',   formatearSoles(totEfectivo)],
            ['Total tarjeta',    formatearSoles(totTarjeta)],
            ['Total general',    formatearSoles(totGeneral)],
          ].map(([lbl, val]) => (
            <div key={lbl as string}>
              <p className="text-app-muted uppercase tracking-wide">{lbl}</p>
              <p className="font-extrabold text-app-text text-base">{val}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Paginación */}
      {totalPaginas > 1 && (
        <div className="flex items-center justify-between mt-4 flex-wrap gap-2">
          <p className="text-xs text-app-muted">Página {pagina} de {totalPaginas}</p>
          <div className="flex gap-2">
            <button onClick={() => setPagina(p => Math.max(1, p - 1))} disabled={pagina <= 1}
              className="flex items-center gap-1 px-3 py-2 rounded-xl border-2 border-app-border text-sm font-semibold text-app-muted hover:border-primary disabled:opacity-40 min-h-[44px]">
              <ChevronLeft size={15} /><span className="hidden sm:inline">Anterior</span>
            </button>
            <button onClick={() => setPagina(p => Math.min(totalPaginas, p + 1))} disabled={pagina >= totalPaginas}
              className="flex items-center gap-1 px-3 py-2 rounded-xl border-2 border-app-border text-sm font-semibold text-app-muted hover:border-primary disabled:opacity-40 min-h-[44px]">
              <span className="hidden sm:inline">Siguiente</span><ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
