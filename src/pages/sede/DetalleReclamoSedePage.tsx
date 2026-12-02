// ============================================================
// Detalle del reclamo — Responsable de sede
// RF-15, RF-16: plazo, respuesta formal, notas internas
// ============================================================
import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, BookOpen, Clock, AlertTriangle, User,
  MessageSquare, Send, ChevronDown, ChevronUp, CheckCircle2,
} from 'lucide-react';
import { obtenerReclamo, cambiarEstadoReclamo, registrarRespuesta } from '../../services/reclamoService';
import { SEDES_CATALOGO, DATOS_PROVEEDOR } from '../../data/sedesCatalogo';
import { MOTIVOS_RECLAMO } from '../../data/reclamosMock';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { Reclamo } from '../../types';
import Spinner from '../../components/ui/Spinner';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { formatearFechaHora, formatearSoles } from '../../utils/format';
import { calcularPlazo } from '../../utils/plazo';

const ESTADO_CLASES: Record<string, string> = {
  'Registrado':   'bg-primary/10 text-primary border-primary/20',
  'En atención':  'bg-teal-50 text-accent-teal border-accent-teal/30',
  'Respondido':   'bg-green-50 text-accent-green border-accent-green/30',
  'Cerrado':      'bg-gray-100 text-app-muted border-app-border',
};

function enmascarar(doc: string): string {
  if (doc.length <= 4) return '****';
  return doc.slice(0, 2) + '****' + doc.slice(-2);
}
function enmascararCorreo(c: string): string {
  const [user, domain] = c.split('@');
  if (!domain) return '****';
  return user.slice(0, 2) + '****@' + domain;
}

export default function DetalleReclamoSedePage() {
  const { id } = useParams<{ id: string }>();
  const { usuario } = useAuth();
  const { mostrar } = useToast();

  const [reclamo,     setReclamo]     = useState<Reclamo | null>(null);
  const [cargando,    setCargando]    = useState(true);
  const [histAbierto, setHistAbierto] = useState(false);
  const [modalResp,   setModalResp]   = useState(false);
  const [nota,        setNota]        = useState('');
  const [guardandoNota, setGuardandoNota] = useState(false);
  // Formulario respuesta
  const [respTexto,   setRespTexto]   = useState('');
  const [respAcc,     setRespAcc]     = useState('');
  const [respResult,  setRespResult]  = useState<'Resuelto' | 'No resuelto'>('Resuelto');
  const [guardandoResp, setGuardandoResp] = useState(false);

  useEffect(() => {
    if (!id) return;
    obtenerReclamo(id).then(setReclamo).finally(() => setCargando(false));
  }, [id]);

  if (cargando) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  if (!reclamo) return (
    <div className="text-center py-16">
      <p className="text-app-muted text-sm mb-3">Reclamo no encontrado.</p>
      <Link to="/sede/reclamos" className="text-primary-light text-sm font-semibold inline-flex items-center gap-1">
        <ArrowLeft size={14} /> Volver
      </Link>
    </div>
  );

  const sede   = SEDES_CATALOGO.find((s) => s.id === reclamo.sedeId);
  const motivo = MOTIVOS_RECLAMO.find((m) => m.id === reclamo.motivoId);
  const plazo  = calcularPlazo(reclamo.fechaLimite, reclamo.estado);
  const puedeResponder = !['Respondido','Cerrado'].includes(reclamo.estado);

  const handleNota = async () => {
    if (!nota.trim() || !usuario) return;
    setGuardandoNota(true);
    try {
      const act = await cambiarEstadoReclamo(reclamo.id, reclamo.estado, usuario.id, usuario.nombre, nota.trim(), true);
      setReclamo(act); setNota('');
      mostrar('Nota interna guardada.', 'exito');
    } catch { mostrar('Error al guardar la nota.', 'error'); }
    finally { setGuardandoNota(false); }
  };

  const handleTomarAtencion = async () => {
    if (!usuario || reclamo.estado !== 'Registrado') return;
    try {
      const act = await cambiarEstadoReclamo(reclamo.id, 'En atención', usuario.id, usuario.nombre, 'Caso tomado por el responsable de sede.');
      setReclamo(act);
      mostrar('Estado cambiado a "En atención".', 'exito');
    } catch { mostrar('Error al cambiar el estado.', 'error'); }
  };

  const handleResponder = async () => {
    if (!respTexto.trim() || !respAcc.trim() || !usuario) return;
    setGuardandoResp(true);
    try {
      const act = await registrarRespuesta(
        reclamo.id,
        { texto: respTexto, resultado: respResult, accionesTomadas: respAcc },
        usuario.id, usuario.nombre
      );
      setReclamo(act); setModalResp(false);
      mostrar('Respuesta formal registrada y enviada al consumidor.', 'exito');
    } catch { mostrar('Error al registrar la respuesta.', 'error'); }
    finally { setGuardandoResp(false); }
  };

  const FilaDato = ({ label, valor }: { label: string; valor: string }) => (
    <div className="flex justify-between items-start gap-2 bg-app-bg rounded-xl p-2.5 text-xs">
      <span className="text-app-muted shrink-0">{label}</span>
      <span className="font-semibold text-app-text text-right break-all">{valor}</span>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto animate-fade-in">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-app-muted mb-4 flex-wrap">
        <Link to="/sede" className="hover:text-primary-light">Mi sede</Link>
        <span>/</span>
        <Link to="/sede/reclamos" className="hover:text-primary-light">Reclamos</Link>
        <span>/</span>
        <span className="font-mono font-bold text-primary truncate max-w-[140px]">{reclamo.id}</span>
      </nav>

      {/* Cabecera */}
      <div className="bg-white rounded-2xl border border-app-border shadow-sm p-4 sm:p-5 mb-4">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <div className="flex flex-wrap gap-1.5 mb-1">
              <span className="font-mono text-sm font-bold text-primary">{reclamo.id}</span>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${ESTADO_CLASES[reclamo.estado]}`}>
                {reclamo.estado}
              </span>
              <span className="text-xs bg-app-bg px-2 py-0.5 rounded-full text-app-muted border border-app-border">
                {reclamo.tipo}
              </span>
            </div>
            <h1 className="text-base sm:text-lg font-extrabold text-app-text">{motivo?.descripcion}</h1>
          </div>
          {reclamo.resultado !== 'Pendiente' && (
            <span className={`text-xs font-bold px-3 py-1.5 rounded-full shrink-0
              ${reclamo.resultado === 'Resuelto' ? 'bg-green-100 text-accent-green' : 'bg-red-100 text-accent-crimson'}`}>
              {reclamo.resultado}
            </span>
          )}
        </div>

        {/* Semáforo plazo RF-15 */}
        <div className="flex items-center gap-2 p-3 rounded-xl mb-4" style={{ backgroundColor: `${plazo.color}12` }}>
          {plazo.semaforo === 'vencido'
            ? <AlertTriangle size={16} style={{ color: plazo.color }} />
            : <Clock size={16} style={{ color: plazo.color }} />}
          <div>
            <p className="text-xs font-bold" style={{ color: plazo.color }}>{plazo.texto}</p>
            <p className="text-xs text-app-muted">Fecha límite: {formatearFechaHora(reclamo.fechaLimite)}</p>
          </div>
          {reclamo.respondidoDentroDePlazo !== undefined && (
            <span className={`ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0
              ${reclamo.respondidoDentroDePlazo ? 'bg-green-100 text-accent-green' : 'bg-red-100 text-accent-crimson'}`}>
              {reclamo.respondidoDentroDePlazo ? '✓ Dentro del plazo' : '✗ Fuera del plazo'}
            </span>
          )}
        </div>

        {/* Datos — 2 cols */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Consumidor (enmascarado RNF-07) */}
          <div>
            <h3 className="text-xs font-bold text-app-muted uppercase tracking-wide mb-2 flex items-center gap-1.5">
              <User size={12} /> Consumidor
            </h3>
            <div className="flex flex-col gap-1.5">
              <FilaDato label="Nombre"    valor={reclamo.consumidor.nombreCompleto} />
              <FilaDato label="Documento" valor={`${reclamo.consumidor.tipoDocumento}: ${enmascarar(reclamo.consumidor.numeroDocumento)}`} />
              <FilaDato label="Correo"    valor={enmascararCorreo(reclamo.consumidor.correo)} />
              <FilaDato label="Teléfono"  valor={reclamo.consumidor.telefono} />
            </div>
          </div>
          {/* Proveedor y sede */}
          <div>
            <h3 className="text-xs font-bold text-app-muted uppercase tracking-wide mb-2 flex items-center gap-1.5">
              <BookOpen size={12} /> Proveedor / Sede
            </h3>
            <div className="flex flex-col gap-1.5">
              <FilaDato label="Razón social"  valor={DATOS_PROVEEDOR.razonSocial} />
              <FilaDato label="Sede"          valor={reclamo.esCompraVirtual ? 'Compra virtual' : (sede?.nombre ?? '—')} />
              <FilaDato label="Bien"          valor={reclamo.bienContratado} />
              <FilaDato label="Monto"         valor={reclamo.montoReclamado ? formatearSoles(reclamo.montoReclamado) : '—'} />
            </div>
          </div>
        </div>
      </div>

      {/* Detalle y pedido */}
      <div className="bg-white rounded-2xl border border-app-border shadow-sm p-4 sm:p-5 mb-4">
        <h2 className="font-bold text-app-text text-sm mb-3">Detalle del {reclamo.tipo.toLowerCase()}</h2>
        <p className="text-sm text-app-muted leading-relaxed mb-3">{reclamo.detalle}</p>
        <div className="bg-primary/5 border border-primary/10 rounded-xl p-3">
          <p className="text-xs font-bold text-primary mb-1">Pedido del consumidor</p>
          <p className="text-xs text-app-muted leading-relaxed">{reclamo.pedidoConsumidor}</p>
        </div>
        {reclamo.evidencia && (
          <div className="mt-3 p-3 bg-app-bg rounded-xl border border-app-border flex items-center gap-3 text-xs">
            <BookOpen size={15} className="text-primary-light shrink-0" />
            <div>
              <p className="font-semibold text-app-text">{reclamo.evidencia.nombre}</p>
              <p className="text-app-muted">{(reclamo.evidencia.tamanoBytes / 1024).toFixed(0)} KB</p>
            </div>
            {reclamo.evidencia.vistaPrevia && (
              <img src={reclamo.evidencia.vistaPrevia} alt="Evidencia" className="h-10 w-10 rounded-lg object-cover ml-auto" />
            )}
          </div>
        )}
        {reclamo.ticketId && (
          <div className="mt-3 p-3 bg-primary/5 border border-primary/10 rounded-xl text-xs">
            <p className="font-bold text-primary mb-1">Ticket vinculado</p>
            <span className="font-mono text-primary-light">{reclamo.ticketId}</span>
          </div>
        )}
      </div>

      {/* Respuesta formal */}
      {reclamo.respuesta && (
        <div className="bg-green-50 border border-accent-green/30 rounded-2xl p-4 sm:p-5 mb-4">
          <h2 className="font-bold text-accent-green text-sm mb-3 flex items-center gap-2">
            <CheckCircle2 size={16} /> Respuesta formal registrada
          </h2>
          <p className="text-sm text-app-text leading-relaxed mb-2">{reclamo.respuesta.texto}</p>
          <div className="bg-white rounded-xl p-3 text-xs">
            <p><strong>Acciones:</strong> {reclamo.respuesta.accionesTomadas}</p>
            <p className="text-app-muted mt-1">{formatearFechaHora(reclamo.respuesta.fecha)} · {reclamo.respuesta.usuarioNombre}</p>
          </div>
        </div>
      )}

      {/* Acciones */}
      {puedeResponder && (
        <div className="bg-white rounded-2xl border border-app-border shadow-sm p-4 sm:p-5 mb-4">
          <h2 className="font-bold text-app-text text-sm mb-4">Acciones</h2>
          <div className="flex flex-wrap gap-2 mb-4">
            {reclamo.estado === 'Registrado' && (
              <Button variante="secondary" tamano="sm" onClick={handleTomarAtencion}>
                → Tomar en atención
              </Button>
            )}
            <Button variante="primary" tamano="sm" icono={<Send size={14} />} onClick={() => setModalResp(true)}>
              Registrar respuesta formal
            </Button>
          </div>

          {/* Nota interna */}
          <label htmlFor="nota-interna" className="text-xs font-bold text-app-muted uppercase tracking-wide mb-2 flex items-center gap-1.5">
            <MessageSquare size={12} /> Nota interna
          </label>
          <textarea id="nota-interna" value={nota} onChange={(e) => setNota(e.target.value)}
            placeholder="Notas internas (no visibles para el consumidor)…"
            rows={3}
            className="w-full text-sm border-2 border-app-border rounded-xl px-4 py-2.5 focus:outline-none focus:border-primary resize-none mb-2" />
          <Button variante="secondary" tamano="sm" icono={<Send size={14} />}
            onClick={handleNota} cargando={guardandoNota} disabled={!nota.trim()}>
            Guardar nota
          </Button>
        </div>
      )}

      {/* Historial colapsable */}
      <div className="bg-white rounded-2xl border border-app-border shadow-sm mb-6">
        <button onClick={() => setHistAbierto((v) => !v)}
          className="w-full flex items-center justify-between px-4 sm:px-5 py-4 min-h-[52px]">
          <h2 className="font-bold text-app-text text-sm flex items-center gap-2">
            <MessageSquare size={15} className="text-primary-light" />
            Trazabilidad ({reclamo.historial.length})
          </h2>
          {histAbierto ? <ChevronUp size={16} className="text-app-muted" /> : <ChevronDown size={16} className="text-app-muted" />}
        </button>
        {histAbierto && (
          <div className="border-t border-app-border p-4 flex flex-col gap-2">
            {[...reclamo.historial].reverse().map((h) => (
              <div key={h.id} className={`text-xs rounded-xl p-3 ${h.esNotaInterna ? 'bg-amber-50 border border-accent-yellow/30' : 'bg-app-bg'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <span className="font-bold text-primary-light">
                    {h.esNotaInterna ? '📝 Nota interna' : h.estadoNuevo}
                  </span>
                  <span className="text-app-muted">{formatearFechaHora(h.fecha)}</span>
                </div>
                <p className="text-app-muted flex items-center gap-1 mb-1">
                  <User size={11} /> {h.usuarioNombre}
                  {h.estadoAnterior && !h.esNotaInterna && (
                    <span className="ml-2">{h.estadoAnterior} → {h.estadoNuevo}</span>
                  )}
                </p>
                {h.comentario && <p className="text-app-muted leading-relaxed">{h.comentario}</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal respuesta formal */}
      <Modal abierto={modalResp} onCerrar={() => setModalResp(false)} titulo="Registrar respuesta formal" tamano="md">
        <div className="flex flex-col gap-4">
          <p className="text-xs text-app-muted leading-relaxed">
            Esta respuesta será enviada al consumidor y quedará registrada en el sistema. No puede modificarse después.
          </p>
          <div>
            <label className="block text-sm font-semibold text-app-text mb-1.5">Resultado <span className="text-accent-crimson">*</span></label>
            <div className="flex gap-3">
              {(['Resuelto','No resuelto'] as const).map((r) => (
                <label key={r} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 cursor-pointer transition-all min-h-[44px]
                  ${respResult === r ? 'border-primary bg-primary/5 font-semibold text-primary' : 'border-app-border text-app-muted'}`}>
                  <input type="radio" name="resultado" value={r} checked={respResult === r}
                    onChange={() => setRespResult(r)} className="accent-primary" />
                  {r}
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-app-text mb-1.5">Texto de la respuesta <span className="text-accent-crimson">*</span></label>
            <textarea value={respTexto} onChange={(e) => setRespTexto(e.target.value)} rows={4}
              placeholder="Redacta la respuesta formal al consumidor…"
              className="w-full text-sm border-2 border-app-border rounded-xl px-4 py-2.5 focus:outline-none focus:border-primary resize-none" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-app-text mb-1.5">Acciones tomadas <span className="text-accent-crimson">*</span></label>
            <textarea value={respAcc} onChange={(e) => setRespAcc(e.target.value)} rows={3}
              placeholder="Describe las acciones que se tomaron para atender el caso…"
              className="w-full text-sm border-2 border-app-border rounded-xl px-4 py-2.5 focus:outline-none focus:border-primary resize-none" />
          </div>
          <div className="flex gap-3 justify-end flex-wrap">
            <Button variante="ghost" tamano="sm" onClick={() => setModalResp(false)}>Cancelar</Button>
            <Button variante="primary" tamano="sm" icono={<Send size={14} />}
              cargando={guardandoResp}
              disabled={!respTexto.trim() || !respAcc.trim()}
              onClick={handleResponder}>
              Enviar respuesta
            </Button>
          </div>
        </div>
      </Modal>

      <Link to="/sede/reclamos"
        className="inline-flex items-center gap-1.5 text-sm text-primary-light font-semibold hover:underline min-h-[44px]">
        <ArrowLeft size={14} /> Volver a reclamos
      </Link>
    </div>
  );
}
