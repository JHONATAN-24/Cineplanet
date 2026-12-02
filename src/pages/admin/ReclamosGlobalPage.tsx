// ============================================================
// Reclamos Global — Admin: bandeja de todas las sedes + exportar
// RF-23
// ============================================================
import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen, Search, SlidersHorizontal, Download,
  ChevronRight, ChevronLeft, X,
} from 'lucide-react';
import { listarReclamosFiltrados } from '../../services/reclamoService';
import { listarSedes } from '../../services/sedeService';
import { MOTIVOS_RECLAMO } from '../../data/reclamosMock';
import { useToast } from '../../context/ToastContext';
import type { FiltrosReclamo, Reclamo, EstadoReclamo, Sede } from '../../types';
import { SkeletonCard, SkeletonRow } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import Button from '../../components/ui/Button';
import { formatearFechaHora } from '../../utils/format';
import { calcularPlazo } from '../../utils/plazo';

const POR_PAGINA = 10;
const ESTADO_CLASES: Record<string, string> = {
  'Registrado':   'bg-primary/10 text-primary border-primary/20',
  'En atención':  'bg-teal-50 text-accent-teal border-accent-teal/30',
  'Respondido':   'bg-green-50 text-accent-green border-accent-green/30',
  'Cerrado':      'bg-gray-100 text-app-muted border-app-border',
};

function exportarCSV(items: Reclamo[], sedes: Sede[]) {
  const cabeceras = ['N° Correlativo','Fecha','Tipo','Motivo','Sede','Consumidor','Monto','Estado','Resultado','Respondido en plazo','Fecha respuesta'];
  const filas = items.map((r) => {
    const sede   = sedes.find((s) => s.id === r.sedeId);
    const motivo = MOTIVOS_RECLAMO.find((m) => m.id === r.motivoId);
    return [
      r.id, formatearFechaHora(r.fechaRegistro), r.tipo,
      motivo?.descripcion ?? '', sede?.nombre ?? 'Compra virtual',
      r.consumidor.nombreCompleto, r.montoReclamado?.toFixed(2) ?? '',
      r.estado, r.resultado,
      r.respondidoDentroDePlazo !== undefined ? (r.respondidoDentroDePlazo ? 'Sí' : 'No') : 'Pendiente',
      r.fechaRespuesta ? formatearFechaHora(r.fechaRespuesta) : '',
    ];
  });
  const csv = [cabeceras, ...filas].map((f) => f.map((c) => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `reclamos-${new Date().toISOString().slice(0,10)}.csv`; a.click();
}

export default function ReclamosGlobalPage() {
  const { mostrar } = useToast();
  const [sedes,     setSedes]     = useState<Sede[]>([]);
  const [items,     setItems]     = useState<Reclamo[]>([]);
  const [total,     setTotal]     = useState(0);
  const [cargando,  setCargando]  = useState(true);
  const [filtrosOpen, setFiltrosOpen] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [filtros,   setFiltros]   = useState<FiltrosReclamo>({
    estado: '', tipo: '', motivoId: '', sedeId: '', busqueda: '', pagina: 1, porPagina: POR_PAGINA,
  });

  const setF = <K extends keyof FiltrosReclamo>(k: K, v: FiltrosReclamo[K]) =>
    setFiltros((p) => ({ ...p, [k]: v, pagina: 1 }));

  useEffect(() => { listarSedes().then(setSedes); }, []);

  const cargar = useCallback(async () => {
    setCargando(true);
    const { items: r, total: t } = await listarReclamosFiltrados(filtros);
    setItems(r); setTotal(t); setCargando(false);
  }, [filtros]);

  useEffect(() => { cargar(); }, [cargar]);

  const hayFiltros = !!(filtros.estado || filtros.tipo || filtros.motivoId || filtros.sedeId || filtros.busqueda);
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  const handleExportar = async () => {
    setExportando(true);
    try {
      const { items: todos } = await listarReclamosFiltrados({ ...filtros, pagina: 1, porPagina: 9999 });
      exportarCSV(todos, sedes);
      mostrar('CSV exportado correctamente.', 'exito');
    } catch { mostrar('Error al exportar.', 'error'); }
    finally { setExportando(false); }
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-5 flex items-start sm:items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-app-text flex items-center gap-2">
            <BookOpen size={22} className="text-primary shrink-0" /> Reclamos
          </h1>
          <p className="text-app-muted text-sm mt-0.5">{total} reclamos en todas las sedes</p>
        </div>
        <Button variante="primary" tamano="sm" icono={<Download size={15} />}
          onClick={handleExportar} cargando={exportando}>
          <span className="hidden sm:inline">Exportar CSV</span>
          <span className="sm:hidden">CSV</span>
        </Button>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-2xl border border-app-border shadow-sm p-3 sm:p-4 mb-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted" />
            <input type="search" placeholder="N° correlativo o consumidor…"
              value={filtros.busqueda} onChange={(e) => setF('busqueda', e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 text-sm border-2 border-app-border rounded-xl
                focus:outline-none focus:border-primary min-h-[44px]" />
          </div>
          <button onClick={() => setFiltrosOpen((v) => !v)}
            className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border-2 text-sm
              font-semibold transition-colors min-h-[44px] min-w-[44px]
              ${filtrosOpen || hayFiltros ? 'border-primary bg-primary/5 text-primary' : 'border-app-border text-app-muted'}`}>
            <SlidersHorizontal size={16} />
            <span className="hidden sm:inline">Filtros</span>
          </button>
        </div>
        <div className={`overflow-hidden transition-all duration-200 ${filtrosOpen ? 'max-h-64 mt-3' : 'max-h-0'}`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            <select value={filtros.estado} onChange={(e) => setF('estado', e.target.value as EstadoReclamo | '')}
              className="text-sm border-2 border-app-border rounded-xl px-3 py-2.5 focus:outline-none focus:border-primary bg-white min-h-[44px]">
              <option value="">Todos los estados</option>
              {(['Registrado','En atención','Respondido','Cerrado'] as EstadoReclamo[]).map((e) => (
                <option key={e} value={e}>{e}</option>
              ))}
            </select>
            <select value={filtros.tipo} onChange={(e) => setF('tipo', e.target.value as 'Reclamo'|'Queja'|'')}
              className="text-sm border-2 border-app-border rounded-xl px-3 py-2.5 focus:outline-none focus:border-primary bg-white min-h-[44px]">
              <option value="">Reclamo y Queja</option>
              <option value="Reclamo">Reclamo</option>
              <option value="Queja">Queja</option>
            </select>
            <select value={filtros.sedeId} onChange={(e) => setF('sedeId', e.target.value)}
              className="text-sm border-2 border-app-border rounded-xl px-3 py-2.5 focus:outline-none focus:border-primary bg-white min-h-[44px]">
              <option value="">Todas las sedes</option>
              {sedes.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
            </select>
            {hayFiltros && (
              <button onClick={() => setFiltros({ estado:'', tipo:'', motivoId:'', sedeId:'', busqueda:'', pagina:1, porPagina: POR_PAGINA })}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-semibold
                  text-accent-crimson border-2 border-accent-crimson/30 rounded-xl hover:bg-red-50 min-h-[44px]">
                <X size={15} /> Limpiar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Vista MÓVIL — cards */}
      <div className="md:hidden flex flex-col gap-3">
        {cargando ? [1,2,3].map((i) => <SkeletonCard key={i} />) :
          items.length === 0 ? (
            <div className="bg-white rounded-2xl border border-app-border shadow-sm">
              <EmptyState icono={BookOpen} titulo="Sin reclamos" descripcion="No hay reclamos con esos filtros." />
            </div>
          ) : items.map((r) => {
            const motivo = MOTIVOS_RECLAMO.find((m) => m.id === r.motivoId);
            const sede   = sedes.find((s) => s.id === r.sedeId);
            const plazo  = calcularPlazo(r.fechaLimite, r.estado);
            return (
              <div key={r.id} className="bg-white rounded-2xl border border-app-border shadow-sm p-4">
                <div className="flex flex-wrap gap-1.5 mb-1.5">
                  <span className="font-mono text-xs font-bold text-primary">{r.id}</span>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${ESTADO_CLASES[r.estado]}`}>{r.estado}</span>
                </div>
                <p className="font-semibold text-app-text text-sm">{motivo?.descripcion}</p>
                <p className="text-xs text-app-muted">{sede?.nombre ?? 'Compra virtual'} · {r.tipo}</p>
                <p className="text-xs font-semibold mt-1" style={{ color: plazo.color }}>{plazo.texto}</p>
              </div>
            );
          })}
      </div>

      {/* Vista ESCRITORIO — tabla */}
      <div className="hidden md:block bg-white rounded-2xl border border-app-border shadow-sm overflow-x-auto">
        <table className="w-full text-sm" role="table">
          <thead>
            <tr className="border-b border-app-border bg-app-bg text-xs font-bold text-app-muted uppercase tracking-wide">
              {['N° Correlativo','Fecha','Tipo','Motivo','Sede','Estado','Resultado','Plazo'].map((h) => (
                <th key={h} className="px-4 py-3 text-left whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cargando ? [1,2,3,4,5].map((i) => <SkeletonRow key={i} columnas={8} />) :
              items.length === 0 ? (
                <tr><td colSpan={8}><EmptyState icono={BookOpen} titulo="Sin reclamos" descripcion="No hay reclamos con esos filtros." /></td></tr>
              ) : items.map((r) => {
                const motivo = MOTIVOS_RECLAMO.find((m) => m.id === r.motivoId);
                const sede   = sedes.find((s) => s.id === r.sedeId);
                const plazo  = calcularPlazo(r.fechaLimite, r.estado);
                return (
                  <tr key={r.id} className="border-b border-app-border hover:bg-primary/5">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-primary">{r.id}</td>
                    <td className="px-4 py-3 text-xs text-app-muted whitespace-nowrap">{formatearFechaHora(r.fechaRegistro)}</td>
                    <td className="px-4 py-3 text-xs font-semibold">{r.tipo}</td>
                    <td className="px-4 py-3 text-xs max-w-[160px] truncate">{motivo?.descripcion}</td>
                    <td className="px-4 py-3 text-xs max-w-[140px] truncate">{sede?.nombre ?? 'Compra virtual'}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap ${ESTADO_CLASES[r.estado]}`}>{r.estado}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-bold ${r.resultado === 'Resuelto' ? 'text-accent-green' : r.resultado === 'No resuelto' ? 'text-accent-crimson' : 'text-app-muted'}`}>
                        {r.resultado}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold whitespace-nowrap" style={{ color: plazo.color }}>{plazo.texto}</td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {/* Paginación */}
      {totalPaginas > 1 && (
        <div className="flex items-center justify-between mt-4 flex-wrap gap-2">
          <p className="text-xs text-app-muted">Página {filtros.pagina} de {totalPaginas}</p>
          <div className="flex gap-2">
            <button onClick={() => setFiltros((p) => ({ ...p, pagina: Math.max(1, p.pagina - 1) }))} disabled={filtros.pagina <= 1}
              className="flex items-center gap-1 px-3 py-2 rounded-xl border-2 border-app-border text-sm font-semibold text-app-muted hover:border-primary disabled:opacity-40 min-h-[44px]">
              <ChevronLeft size={15} /> <span className="hidden sm:inline">Anterior</span>
            </button>
            <button onClick={() => setFiltros((p) => ({ ...p, pagina: Math.min(totalPaginas, p.pagina + 1) }))} disabled={filtros.pagina >= totalPaginas}
              className="flex items-center gap-1 px-3 py-2 rounded-xl border-2 border-app-border text-sm font-semibold text-app-muted hover:border-primary disabled:opacity-40 min-h-[44px]">
              <span className="hidden sm:inline">Siguiente</span> <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
