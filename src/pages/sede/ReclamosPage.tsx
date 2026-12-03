// ============================================================
// Reclamos y quejas — Responsable de sede
// RF-14, RF-15: bandeja con filtros + panel de resolución integrado
// ============================================================
import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen, Search, SlidersHorizontal, ChevronRight, ChevronLeft,
  Clock, AlertTriangle, X, Send, MessageSquare, CheckCircle2,
  ArrowRight, ChevronDown, ChevronUp, Banknote, KeyRound, Copy,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  listarReclamosFiltrados, cambiarEstadoReclamo,
  registrarRespuesta, obtenerReclamo,
} from '../../services/reclamoService';
import { validarPinSupervisor } from '../../services/boleteria/anulacionService';
import { MOTIVOS_RECLAMO } from '../../data/reclamosMock';
import type { FiltrosReclamo, Reclamo, EstadoReclamo } from '../../types';
import type { MetodoPago } from '../../types/boleteria';
import { SkeletonCard, SkeletonRow } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import Button from '../../components/ui/Button';
import { formatearFechaHora } from '../../utils/format';
import { calcularPlazo } from '../../utils/plazo';
import { leerLS, escribirLS } from '../../services/storageService';
import { useSede } from '../../context/SedeContext';

const KEY_DEV = 'cp_devoluciones_autorizadas';

const POR_PAGINA = 10;

const ESTADO_CLASES: Record<string, string> = {
  'Registrado':   'bg-primary/10 text-primary border-primary/20',
  'En atención':  'bg-teal-50 text-accent-teal border-accent-teal/30',
  'Respondido':   'bg-green-50 text-accent-green border-accent-green/30',
  'Cerrado':      'bg-gray-100 text-app-muted border-app-border',
};

function enmascarar(doc: string) {
  if (doc.length <= 4) return '****';
  return doc.slice(0, 2) + '****' + doc.slice(-2);
}

export default function ReclamosPage() {
  const { usuario } = useAuth();
  const { mostrar } = useToast();
  const { sedeActivaId } = useSede();
  const sedeId = sedeActivaId;

  const [items,       setItems]       = useState<Reclamo[]>([]);
  const [total,       setTotal]       = useState(0);
  const [cargando,    setCargando]    = useState(true);
  const [filtrosOpen, setFiltrosOpen] = useState(false);
  const [filtros,     setFiltros]     = useState<FiltrosReclamo>({
    sedeId, estado: '', tipo: '', motivoId: '',
    busqueda: '', pagina: 1, porPagina: POR_PAGINA,
  });

  // Panel de resolución
  const [panelReclamo,    setPanelReclamo]    = useState<Reclamo | null>(null);
  const [cargandoPanel,   setCargandoPanel]   = useState(false);
  // Formulario respuesta
  const [respTexto,       setRespTexto]       = useState('');
  const [respAcc,         setRespAcc]         = useState('');
  const [respResult,      setRespResult]      = useState<'Resuelto' | 'No resuelto'>('Resuelto');
  const [guardandoResp,   setGuardandoResp]   = useState(false);
  // Nota interna
  const [nota,            setNota]            = useState('');
  const [guardandoNota,   setGuardandoNota]   = useState(false);
  // Sección abierta en el panel
  const [seccionPanel,    setSeccionPanel]    = useState<'acciones' | 'historial'>('acciones');

  // ── Devolución autorizada ────────────────────────────────
  const [mostrarDevol,    setMostrarDevol]    = useState(false);
  const [pinDevol,        setPinDevol]        = useState('');
  const [pinErr,          setPinErr]          = useState('');
  const [montoDevol,      setMontoDevol]      = useState('');
  const [metodoDevol,     setMetodoDevol]     = useState<MetodoPago>('efectivo');
  const [motivoDevol,     setMotivoDevol]     = useState('');
  const [procesandoDev,   setProcesandoDev]   = useState(false);
  const [codigoGenerado,  setCodigoGenerado]  = useState('');  // código de 6 dígitos

  const abrirFormDevol = () => {
    setPinDevol(''); setPinErr('');
    setMontoDevol(panelReclamo?.montoReclamado ? String(panelReclamo.montoReclamado) : '');
    setMetodoDevol('efectivo'); setMotivoDevol(''); setCodigoGenerado('');
    setMostrarDevol(true);
  };

  const handleAutorizarDevolucion = async () => {
    if (!panelReclamo || !usuario) return;

    // Usar sedeId del usuario como fallback si el contexto aún no cargó
    const idSede = sedeId || usuario.sedeId || '';

    if (!validarPinSupervisor(idSede, pinDevol)) {
      setPinErr('PIN incorrecto. Verifica con tu supervisor.');
      return;
    }
    const monto = parseFloat(montoDevol);
    if (!montoDevol || isNaN(monto) || monto <= 0) { setPinErr('Monto inválido.'); return; }
    if (!motivoDevol.trim()) { setPinErr('El motivo es obligatorio.'); return; }

    setProcesandoDev(true);
    try {
      // Generar código de 6 dígitos único
      const codigo = String(Math.floor(100000 + Math.random() * 900000));
      const devolucion = {
        id:            `dev-${Date.now()}`,
        codigo,
        reclamoId:     panelReclamo.id,
        monto,
        metodoPago:    metodoDevol,
        motivo:        motivoDevol,
        autorizadoPor: usuario.nombre,
        autorizadoId:  usuario.id,
        fecha:         new Date().toISOString(),
        estado:        'pendiente' as const,
      };
      const todas = leerLS<typeof devolucion[]>(KEY_DEV) ?? [];
      escribirLS(KEY_DEV, [...todas, devolucion]);

      // Registrar en historial del reclamo
      await cambiarEstadoReclamo(
        panelReclamo.id, panelReclamo.estado,
        usuario.id, usuario.nombre,
        `💰 Devolución de S/ ${monto.toFixed(2)} autorizada — Código: ${codigo} — Método: ${metodoDevol} — ${motivoDevol}`,
        false
      );

      setCodigoGenerado(codigo);
      mostrar('Devolución autorizada. Entrega el código al empleado de caja.', 'exito');
    } catch { mostrar('Error al autorizar.', 'error'); }
    finally { setProcesandoDev(false); }
  };

  const setF = useCallback(<K extends keyof FiltrosReclamo>(k: K, v: FiltrosReclamo[K]) => {
    setFiltros((p) => ({ ...p, [k]: v, pagina: 1 }));
  }, []);

  const cargar = useCallback(async () => {
    setCargando(true);
    const { items: r, total: t } = await listarReclamosFiltrados({ ...filtros, sedeId });
    setItems(r); setTotal(t); setCargando(false);
  }, [filtros, sedeId]);

  useEffect(() => { cargar(); }, [cargar]);

  const hayFiltros = !!(filtros.estado || filtros.tipo || filtros.motivoId || filtros.busqueda);
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  // Abrir panel con datos frescos del reclamo
  const abrirPanel = async (r: Reclamo) => {
    setCargandoPanel(true);
    setPanelReclamo(r);
    setRespTexto(''); setRespAcc(''); setRespResult('Resuelto'); setNota('');
    setSeccionPanel('acciones');
    const fresco = await obtenerReclamo(r.id);
    if (fresco) setPanelReclamo(fresco);
    setCargandoPanel(false);
  };

  const cerrarPanel = () => { setPanelReclamo(null); };

  // Actualizar el reclamo en la lista local
  const actualizarEnLista = (actualizado: Reclamo) => {
    setItems((p) => p.map((r) => r.id === actualizado.id ? actualizado : r));
    setPanelReclamo(actualizado);
  };

  // Tomar en atención
  const handleTomarAtencion = async () => {
    if (!panelReclamo || !usuario) return;
    try {
      const act = await cambiarEstadoReclamo(
        panelReclamo.id, 'En atención', usuario.id, usuario.nombre,
        'Caso tomado por el responsable de sede.'
      );
      actualizarEnLista(act);
      mostrar('Estado cambiado a "En atención".', 'exito');
    } catch { mostrar('Error al cambiar el estado.', 'error'); }
  };

  // Cerrar reclamo
  const handleCerrar = async () => {
    if (!panelReclamo || !usuario) return;
    try {
      const act = await cambiarEstadoReclamo(
        panelReclamo.id, 'Cerrado', usuario.id, usuario.nombre,
        'Reclamo cerrado por el responsable de sede.'
      );
      actualizarEnLista(act);
      mostrar('Reclamo cerrado.', 'exito');
    } catch { mostrar('Error al cerrar.', 'error'); }
  };

  // Registrar respuesta formal
  const handleResponder = async () => {
    if (!respTexto.trim() || !respAcc.trim() || !panelReclamo || !usuario) return;
    setGuardandoResp(true);
    try {
      const act = await registrarRespuesta(
        panelReclamo.id,
        { texto: respTexto, resultado: respResult, accionesTomadas: respAcc },
        usuario.id, usuario.nombre
      );
      actualizarEnLista(act);
      setRespTexto(''); setRespAcc(''); setRespResult('Resuelto');
      mostrar('Respuesta formal registrada y enviada al consumidor.', 'exito');
    } catch { mostrar('Error al registrar la respuesta.', 'error'); }
    finally { setGuardandoResp(false); }
  };

  // Guardar nota interna
  const handleNota = async () => {
    if (!nota.trim() || !panelReclamo || !usuario) return;
    setGuardandoNota(true);
    try {
      const act = await cambiarEstadoReclamo(
        panelReclamo.id, panelReclamo.estado,
        usuario.id, usuario.nombre, nota.trim(), true
      );
      actualizarEnLista(act);
      setNota('');
      mostrar('Nota interna guardada.', 'exito');
    } catch { mostrar('Error al guardar la nota.', 'error'); }
    finally { setGuardandoNota(false); }
  };

  const puedeResponder = panelReclamo && !['Respondido', 'Cerrado'].includes(panelReclamo.estado);
  const motivo = MOTIVOS_RECLAMO.find((m) => m.id === panelReclamo?.motivoId);

  // ── Toggle de sección del panel ───────────────────────
  return (
    <div className="animate-fade-in flex gap-5 items-start">
      {/* ── Lista principal ──────────────────────────────── */}
      <div className={`flex-1 min-w-0 transition-all duration-300 ${panelReclamo ? 'hidden lg:block lg:max-w-[55%]' : ''}`}>
        <div className="mb-5">
          <h1 className="text-xl sm:text-2xl font-extrabold text-app-text flex items-center gap-2">
            <BookOpen size={22} className="text-primary shrink-0" />
            Reclamos y quejas
          </h1>
          <p className="text-app-muted text-sm mt-0.5">{total} registros en tu sede</p>
        </div>

        {/* Filtros */}
        <div className="bg-white rounded-2xl border border-app-border shadow-sm p-3 sm:p-4 mb-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted" />
              <input type="search" placeholder="Buscar N° o consumidor…"
                value={filtros.busqueda} onChange={(e) => setF('busqueda', e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 text-sm border-2 border-app-border rounded-xl focus:outline-none focus:border-primary min-h-[44px]" />
            </div>
            <button onClick={() => setFiltrosOpen((v) => !v)}
              className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border-2 text-sm font-semibold transition-colors min-h-[44px] min-w-[44px]
                ${filtrosOpen || hayFiltros ? 'border-primary bg-primary/5 text-primary' : 'border-app-border text-app-muted'}`}>
              <SlidersHorizontal size={16} />
              <span className="hidden sm:inline">Filtros</span>
            </button>
          </div>
          <div className={`overflow-hidden transition-all duration-200 ${filtrosOpen ? 'max-h-64 mt-3' : 'max-h-0'}`}>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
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
              <select value={filtros.motivoId} onChange={(e) => setF('motivoId', e.target.value)}
                className="text-sm border-2 border-app-border rounded-xl px-3 py-2.5 focus:outline-none focus:border-primary bg-white min-h-[44px]">
                <option value="">Todos los motivos</option>
                {MOTIVOS_RECLAMO.map((m) => <option key={m.id} value={m.id}>{m.descripcion}</option>)}
              </select>
              {hayFiltros && (
                <button onClick={() => setFiltros((p) => ({ ...p, estado: '', tipo: '', motivoId: '', busqueda: '', pagina: 1 }))}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-semibold text-accent-crimson border-2 border-accent-crimson/30 rounded-xl hover:bg-red-50 min-h-[44px]">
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
                <EmptyState icono={BookOpen} titulo="Sin reclamos" descripcion="No hay reclamos con los filtros actuales." />
              </div>
            ) : items.map((r) => {
              const plazo  = calcularPlazo(r.fechaLimite, r.estado);
              const mot    = MOTIVOS_RECLAMO.find((m) => m.id === r.motivoId);
              const activo = panelReclamo?.id === r.id;
              return (
                <button key={r.id} onClick={() => abrirPanel(r)} className={`w-full text-left bg-white rounded-2xl border shadow-sm p-4 transition-all
                  ${activo ? 'border-primary ring-1 ring-primary/20' : 'border-app-border hover:border-primary-light'}`}>
                  <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                    <span className="font-mono text-xs font-bold text-primary">{r.id}</span>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${ESTADO_CLASES[r.estado]}`}>{r.estado}</span>
                    <span className="text-xs bg-app-bg px-2 py-0.5 rounded-full text-app-muted border border-app-border">{r.tipo}</span>
                  </div>
                  <p className="font-semibold text-app-text text-sm truncate">{mot?.descripcion}</p>
                  <p className="text-xs text-app-muted mt-0.5">DNI: {enmascarar(r.consumidor.numeroDocumento)} · {formatearFechaHora(r.fechaRegistro)}</p>
                  {!['Respondido','Cerrado'].includes(r.estado) && (
                    <div className="flex items-center gap-1 mt-1.5">
                      {plazo.semaforo !== 'ok' && <AlertTriangle size={11} style={{ color: plazo.color }} />}
                      <Clock size={11} style={{ color: plazo.color }} />
                      <span className="text-xs font-semibold" style={{ color: plazo.color }}>{plazo.texto}</span>
                    </div>
                  )}
                </button>
              );
            })}
        </div>

        {/* Vista ESCRITORIO — tabla */}
        <div className="hidden md:block bg-white rounded-2xl border border-app-border shadow-sm overflow-x-auto">
          <table className="w-full text-sm" role="table">
            <thead>
              <tr className="border-b border-app-border bg-app-bg text-xs font-bold text-app-muted uppercase tracking-wide">
                {['N° Correlativo','Fecha','Tipo','Motivo','Estado','Plazo','Acción'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cargando ? [1,2,3,4,5].map((i) => <SkeletonRow key={i} columnas={7} />) :
                items.length === 0 ? (
                  <tr><td colSpan={7}><EmptyState icono={BookOpen} titulo="Sin reclamos" descripcion="No hay reclamos con los filtros actuales." /></td></tr>
                ) : items.map((r) => {
                  const plazo  = calcularPlazo(r.fechaLimite, r.estado);
                  const mot    = MOTIVOS_RECLAMO.find((m) => m.id === r.motivoId);
                  const activo = panelReclamo?.id === r.id;
                  return (
                    <tr key={r.id}
                      className={`border-b border-app-border transition-colors cursor-pointer
                        ${activo ? 'bg-primary/8 ring-inset ring-1 ring-primary/30' : 'hover:bg-primary/5'}`}
                      onClick={() => abrirPanel(r)}>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-primary">{r.id}</td>
                      <td className="px-4 py-3 text-xs text-app-muted whitespace-nowrap">{formatearFechaHora(r.fechaRegistro)}</td>
                      <td className="px-4 py-3 text-xs font-semibold">{r.tipo}</td>
                      <td className="px-4 py-3 text-xs max-w-[160px] truncate">{mot?.descripcion}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap ${ESTADO_CLASES[r.estado]}`}>{r.estado}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 whitespace-nowrap">
                          {plazo.semaforo !== 'ok' && <AlertTriangle size={12} style={{ color: plazo.color }} />}
                          <span className="text-xs font-semibold" style={{ color: plazo.color }}>{plazo.texto}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 text-xs text-primary-light font-semibold">
                          {activo ? 'Abierto' : 'Gestionar'} <ArrowRight size={12} />
                        </span>
                      </td>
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

      {/* ── Panel de resolución ───────────────────────────── */}
      {panelReclamo && (
        <div className="w-full lg:w-[45%] lg:sticky lg:top-20 animate-fade-in">
          <div className="bg-white rounded-2xl border border-app-border shadow-sm overflow-hidden">

            {/* Cabecera del panel */}
            <div className="flex items-start justify-between gap-3 px-4 py-4 border-b border-app-border bg-primary/5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                  <span className="font-mono text-xs font-bold text-primary">{panelReclamo.id}</span>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${ESTADO_CLASES[panelReclamo.estado]}`}>
                    {panelReclamo.estado}
                  </span>
                  <span className="text-xs bg-white px-2 py-0.5 rounded-full text-app-muted border border-app-border">
                    {panelReclamo.tipo}
                  </span>
                </div>
                <p className="text-sm font-bold text-app-text">{motivo?.descripcion}</p>
                <p className="text-xs text-app-muted mt-0.5">
                  {panelReclamo.consumidor.nombreCompleto} · DNI {enmascarar(panelReclamo.consumidor.numeroDocumento)}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Link to={`/sede/reclamos/${panelReclamo.id}`}
                  className="p-2 rounded-lg text-primary-light hover:bg-primary/10 transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center"
                  title="Ver detalle completo">
                  <ChevronRight size={16} />
                </Link>
                <button onClick={cerrarPanel}
                  className="p-2 rounded-lg text-app-muted hover:bg-app-bg transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center"
                  aria-label="Cerrar panel">
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Plazo */}
            {panelReclamo && (() => {
              const plazo = calcularPlazo(panelReclamo.fechaLimite, panelReclamo.estado);
              return (
                <div className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b border-app-border"
                  style={{ backgroundColor: `${plazo.color}10`, color: plazo.color }}>
                  {plazo.semaforo !== 'ok' && <AlertTriangle size={13} />}
                  <Clock size={13} />
                  {plazo.texto}
                </div>
              );
            })()}

            {/* Detalle del reclamo */}
            <div className="px-4 py-3 border-b border-app-border bg-app-bg/50">
              <p className="text-xs font-bold text-app-muted uppercase tracking-wide mb-2">Descripción</p>
              <p className="text-xs text-app-text leading-relaxed">{panelReclamo.detalle}</p>
              <div className="mt-2 p-2.5 bg-primary/5 rounded-xl">
                <p className="text-[10px] text-primary font-bold uppercase mb-1">Pedido del consumidor</p>
                <p className="text-xs text-app-text">{panelReclamo.pedidoConsumidor}</p>
              </div>
              {panelReclamo.montoReclamado && (
                <p className="text-xs text-app-muted mt-2">
                  Monto reclamado: <strong className="text-app-text">S/ {panelReclamo.montoReclamado.toFixed(2)}</strong>
                </p>
              )}
            </div>

            {/* Respuesta ya registrada */}
            {panelReclamo.respuesta && (
              <div className="px-4 py-3 border-b border-app-border bg-green-50">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 size={15} className="text-accent-green" />
                  <p className="text-xs font-bold text-accent-green">Respuesta registrada</p>
                  <span className={`ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full
                    ${panelReclamo.respuesta.resultado === 'Resuelto'
                      ? 'bg-green-100 text-accent-green'
                      : 'bg-red-100 text-accent-crimson'}`}>
                    {panelReclamo.respuesta.resultado}
                  </span>
                </div>
                <p className="text-xs text-app-text leading-relaxed">{panelReclamo.respuesta.texto}</p>
                <p className="text-[10px] text-app-muted mt-1">{formatearFechaHora(panelReclamo.respuesta.fecha)}</p>
              </div>
            )}

            <div className="p-4 space-y-0">
              {/* Sección: Acciones */}
              <SeccionToggle id="acciones" label="⚡ Acciones" seccion={seccionPanel} setSec={setSeccionPanel}>
                {/* Botones de transición de estado */}
                {puedeResponder && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {panelReclamo.estado === 'Registrado' && (
                      <Button variante="secondary" tamano="sm" onClick={handleTomarAtencion}>
                        → Tomar en atención
                      </Button>
                    )}
                    {['Registrado','En atención'].includes(panelReclamo.estado) && (
                      <Button variante="secondary" tamano="sm" onClick={handleCerrar}>
                        → Cerrar sin respuesta
                      </Button>
                    )}
                  </div>
                )}

                {/* ── Devolución autorizada ─────────────────── */}
                <div className="mb-4 border border-app-border rounded-xl overflow-hidden">
                  <button
                    onClick={() => mostrarDevol ? setMostrarDevol(false) : abrirFormDevol()}
                    className={`w-full flex items-center justify-between px-3 py-2.5 text-xs font-bold transition-colors
                      ${mostrarDevol ? 'bg-accent-orange/10 text-accent-orange' : 'bg-app-bg text-app-text hover:bg-primary/5'}`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Banknote size={13} /> Autorizar devolución al cliente
                    </span>
                    {mostrarDevol ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>

                  {mostrarDevol && (
                    <div className="p-3 space-y-3 border-t border-app-border">

                      {/* Si ya hay código generado — mostrar pantalla de éxito */}
                      {codigoGenerado ? (
                        <div className="text-center space-y-3">
                          <CheckCircle2 size={28} className="text-accent-green mx-auto" />
                          <p className="text-xs font-bold text-app-text">Devolución autorizada</p>
                          <p className="text-xs text-app-muted">Entrega este código al empleado de caja:</p>
                          <div className="bg-primary/5 border-2 border-primary/20 rounded-xl px-4 py-3 flex items-center justify-between gap-2">
                            <span className="font-mono text-2xl font-extrabold text-primary tracking-widest">{codigoGenerado}</span>
                            <button
                              onClick={() => { navigator.clipboard.writeText(codigoGenerado); mostrar('Código copiado.', 'exito'); }}
                              className="p-1.5 rounded-lg hover:bg-primary/10 text-primary-light"
                              title="Copiar código"
                            >
                              <Copy size={15} />
                            </button>
                          </div>
                          <p className="text-[10px] text-app-muted">El empleado lo ingresa en Caja → Devoluciones pendientes</p>
                          <Button variante="ghost" tamano="sm" fullWidth onClick={() => { setMostrarDevol(false); setCodigoGenerado(''); }}>
                            Cerrar
                          </Button>
                        </div>
                      ) : (
                        <>
                          <div className="bg-blue-50 border border-primary/20 rounded-xl p-2.5 flex items-start gap-2 text-[11px] text-primary-dark">
                            <KeyRound size={13} className="shrink-0 mt-0.5" />
                            <p>Ingresa tu PIN de supervisor para generar el código.{' '}
                              {sedeId === 'sede-001' ? 'PIN demo: 1234' :
                               sedeId === 'sede-002' ? 'PIN demo: 5678' :
                               sedeId === 'sede-003' ? 'PIN demo: 9012' : 'PIN demo: 1234'}
                            </p>
                          </div>

                          {/* PIN */}
                          <div>
                            <label className="block text-xs font-semibold text-app-text mb-1">PIN de supervisor *</label>
                            <input
                              type="password"
                              value={pinDevol}
                              onChange={(e) => { setPinDevol(e.target.value.replace(/\D/g,'').slice(0,6)); setPinErr(''); }}
                              placeholder="••••"
                              maxLength={6}
                              className="w-full border-2 border-app-border rounded-xl px-3 py-2 text-sm text-center tracking-widest focus:outline-none focus:border-primary min-h-[40px]"
                            />
                          </div>

                          {/* Monto */}
                          <div>
                            <label className="block text-xs font-semibold text-app-text mb-1">Monto a devolver (S/) *</label>
                            <input
                              type="number" min="0.01" step="0.01"
                              value={montoDevol}
                              onChange={(e) => { setMontoDevol(e.target.value); setPinErr(''); }}
                              placeholder="0.00"
                              className="w-full border-2 border-app-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary min-h-[40px]"
                            />
                            {panelReclamo?.montoReclamado && (
                              <p className="text-[10px] text-app-muted mt-0.5">Reclamado: S/ {panelReclamo.montoReclamado.toFixed(2)}</p>
                            )}
                          </div>

                          {/* Método */}
                          <div>
                            <label className="block text-xs font-semibold text-app-text mb-1">Método de devolución</label>
                            <div className="flex gap-1.5 flex-wrap">
                              {(['efectivo','tarjeta','billetera'] as MetodoPago[]).map((m) => (
                                <label key={m} className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border-2 cursor-pointer text-[11px] font-semibold capitalize transition-all
                                  ${metodoDevol === m ? 'border-primary bg-primary/5 text-primary' : 'border-app-border text-app-muted'}`}>
                                  <input type="radio" name="metDevPanel" value={m} checked={metodoDevol === m} onChange={() => setMetodoDevol(m)} className="accent-primary" />
                                  {m === 'billetera' ? 'Billetera' : m}
                                </label>
                              ))}
                            </div>
                          </div>

                          {/* Motivo */}
                          <div>
                            <label className="block text-xs font-semibold text-app-text mb-1">Motivo *</label>
                            <textarea
                              value={motivoDevol}
                              onChange={(e) => { setMotivoDevol(e.target.value); setPinErr(''); }}
                              rows={2} placeholder="Ej: Cobro duplicado de palomitas S/10…"
                              className="w-full text-xs border-2 border-app-border rounded-xl px-3 py-2 focus:outline-none focus:border-primary resize-none"
                            />
                          </div>

                          {pinErr && <p className="text-xs text-accent-crimson font-semibold">{pinErr}</p>}

                          <Button
                            variante="primary" tamano="sm" fullWidth
                            icono={<Banknote size={13} />}
                            cargando={procesandoDev}
                            disabled={!pinDevol || !montoDevol || !motivoDevol.trim()}
                            onClick={handleAutorizarDevolucion}
                          >
                            Generar código de devolución
                          </Button>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Formulario respuesta formal */}
                {puedeResponder && !panelReclamo.respuesta && (
                  <div className="space-y-3">
                    <p className="text-xs font-bold text-app-text">Registrar respuesta formal</p>

                    {/* Resultado */}
                    <div className="flex gap-2">
                      {(['Resuelto','No resuelto'] as const).map((r) => (
                        <label key={r}
                          className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 cursor-pointer transition-all flex-1 justify-center text-xs font-semibold
                            ${respResult === r ? 'border-primary bg-primary/5 text-primary' : 'border-app-border text-app-muted'}`}>
                          <input type="radio" name="resultado" value={r} checked={respResult === r}
                            onChange={() => setRespResult(r)} className="accent-primary" />
                          {r}
                        </label>
                      ))}
                    </div>

                    <textarea value={respTexto} onChange={(e) => setRespTexto(e.target.value)} rows={3}
                      placeholder="Texto de la respuesta al consumidor…"
                      className="w-full text-xs border-2 border-app-border rounded-xl px-3 py-2.5 focus:outline-none focus:border-primary resize-none" />

                    <textarea value={respAcc} onChange={(e) => setRespAcc(e.target.value)} rows={2}
                      placeholder="Acciones tomadas…"
                      className="w-full text-xs border-2 border-app-border rounded-xl px-3 py-2.5 focus:outline-none focus:border-primary resize-none" />

                    <Button variante="primary" tamano="sm" fullWidth
                      icono={<Send size={14} />}
                      cargando={guardandoResp}
                      disabled={!respTexto.trim() || !respAcc.trim()}
                      onClick={handleResponder}>
                      Enviar respuesta formal
                    </Button>
                  </div>
                )}

                {/* Nota interna */}
                <div className="mt-3 pt-3 border-t border-app-border space-y-2">
                  <p className="text-xs font-bold text-app-text flex items-center gap-1.5">
                    <MessageSquare size={13} className="text-primary-light" /> Nota interna
                  </p>
                  <textarea value={nota} onChange={(e) => setNota(e.target.value)} rows={2}
                    placeholder="Nota visible solo para el equipo…"
                    className="w-full text-xs border-2 border-app-border rounded-xl px-3 py-2.5 focus:outline-none focus:border-primary resize-none" />
                  <Button variante="secondary" tamano="sm" fullWidth
                    icono={<Send size={13} />}
                    cargando={guardandoNota}
                    disabled={!nota.trim()}
                    onClick={handleNota}>
                    Guardar nota
                  </Button>
                </div>
              </SeccionToggle>

              {/* Sección: Historial */}
              <SeccionToggle id="historial" label={`📋 Historial (${panelReclamo.historial.length})`} seccion={seccionPanel} setSec={setSeccionPanel}>
                {cargandoPanel ? (
                  <div className="flex justify-center py-4">
                    <div className="w-5 h-5 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {[...panelReclamo.historial].reverse().map((h) => (
                      <div key={h.id} className={`text-xs rounded-xl p-2.5
                        ${h.esNotaInterna ? 'bg-amber-50 border border-accent-yellow/20' : 'bg-app-bg'}`}>
                        <div className="flex justify-between gap-2 mb-0.5">
                          <span className="font-bold text-primary-light">
                            {h.esNotaInterna ? '📝 Nota' : h.estadoNuevo}
                          </span>
                          <span className="text-app-muted text-[10px] shrink-0">{formatearFechaHora(h.fecha)}</span>
                        </div>
                        <p className="text-app-muted">{h.usuarioNombre}</p>
                        {h.comentario && <p className="text-app-text mt-0.5">{h.comentario}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </SeccionToggle>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Componente auxiliar de sección colapsable del panel
function SeccionToggle({
  id, label, seccion, setSec, children,
}: {
  id: 'acciones' | 'historial';
  label: string;
  seccion: string;
  setSec: (v: 'acciones' | 'historial') => void;
  children: React.ReactNode;
}) {
  const abierto = seccion === id;
  return (
    <div className="border border-app-border rounded-xl overflow-hidden mb-3">
      <button
        onClick={() => setSec(abierto ? 'acciones' : id)}
        className="w-full flex items-center justify-between px-4 py-3 bg-app-bg/60 text-sm font-bold text-app-text"
      >
        {label}
        {abierto
          ? <ChevronUp size={15} className="text-app-muted" />
          : <ChevronDown size={15} className="text-app-muted" />}
      </button>
      {abierto && <div className="p-4">{children}</div>}
    </div>
  );
}
