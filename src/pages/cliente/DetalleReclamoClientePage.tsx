// ============================================================
// Detalle del reclamo para el cliente — solo lectura + respuesta
// ============================================================
import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { BookOpen, ArrowLeft, Clock, CheckCircle2, MessageSquare, ChevronRight } from 'lucide-react';
import { obtenerReclamo } from '../../services/reclamoService';
import { SEDES_CATALOGO, DATOS_PROVEEDOR } from '../../data/sedesCatalogo';
import { MOTIVOS_RECLAMO } from '../../data/reclamosMock';
import type { Reclamo } from '../../types';
import Spinner from '../../components/ui/Spinner';
import { formatearFechaHora } from '../../utils/format';
import { calcularPlazo } from '../../utils/plazo';

const ESTADO_CLASES: Record<string, string> = {
  'Registrado':   'bg-primary/10 text-primary border-primary/20',
  'En atención':  'bg-teal-50 text-accent-teal border-accent-teal/30',
  'Respondido':   'bg-green-50 text-accent-green border-accent-green/30',
  'Cerrado':      'bg-gray-100 text-app-muted border-app-border',
};

export default function DetalleReclamoClientePage() {
  const { id } = useParams<{ id: string }>();
  const [reclamo, setReclamo]   = useState<Reclamo | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    if (!id) return;
    obtenerReclamo(id).then(setReclamo).finally(() => setCargando(false));
  }, [id]);

  if (cargando) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  if (!reclamo) return (
    <div className="text-center py-16">
      <p className="text-app-muted text-sm mb-3">Reclamo no encontrado.</p>
      <Link to="/cliente/mis-reclamaciones" className="text-primary-light text-sm font-semibold inline-flex items-center gap-1">
        <ArrowLeft size={14} /> Volver
      </Link>
    </div>
  );

  const sede   = SEDES_CATALOGO.find((s) => s.id === reclamo.sedeId);
  const motivo = MOTIVOS_RECLAMO.find((m) => m.id === reclamo.motivoId);
  const plazo  = calcularPlazo(reclamo.fechaLimite, reclamo.estado);

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-app-muted mb-4 flex-wrap">
        <Link to="/cliente" className="hover:text-primary-light">Inicio</Link>
        <ChevronRight size={12} />
        <Link to="/cliente/mis-reclamaciones" className="hover:text-primary-light">Mis reclamaciones</Link>
        <ChevronRight size={12} />
        <span className="text-primary font-mono font-bold">{reclamo.id}</span>
      </nav>

      {/* Cabecera */}
      <div className="bg-white rounded-2xl border border-app-border shadow-sm p-4 sm:p-5 mb-4">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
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
              ${reclamo.resultado === 'Resuelto'
                ? 'bg-green-100 text-accent-green'
                : 'bg-red-100 text-accent-crimson'}`}>
              {reclamo.resultado}
            </span>
          )}
        </div>

        {/* Plazo */}
        <div className="flex items-center gap-2 p-3 rounded-xl mb-3"
          style={{ backgroundColor: `${plazo.color}12` }}>
          <Clock size={16} style={{ color: plazo.color }} />
          <div>
            <p className="text-xs font-bold" style={{ color: plazo.color }}>{plazo.texto}</p>
            <p className="text-xs text-app-muted">
              Fecha límite de respuesta: {formatearFechaHora(reclamo.fechaLimite)}
            </p>
          </div>
        </div>

        {/* Datos */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
          {[
            ['Tipo',           reclamo.tipo],
            ['Bien',           reclamo.bienContratado],
            ['Monto',          reclamo.montoReclamado ? `S/ ${reclamo.montoReclamado.toFixed(2)}` : '—'],
            ['Sede',           reclamo.esCompraVirtual ? 'Compra virtual' : (sede?.nombre ?? '—')],
            ['Registrado',     formatearFechaHora(reclamo.fechaRegistro)],
            ['Proveedor',      `${DATOS_PROVEEDOR.razonSocial}`],
          ].map(([lbl, val]) => (
            <div key={lbl} className="bg-app-bg rounded-xl p-2.5">
              <p className="text-[10px] text-app-muted uppercase tracking-wide">{lbl}</p>
              <p className="font-semibold text-app-text leading-snug">{val}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Descripción y pedido */}
      <div className="bg-white rounded-2xl border border-app-border shadow-sm p-4 sm:p-5 mb-4">
        <h2 className="font-bold text-app-text text-sm mb-3">Detalle del {reclamo.tipo.toLowerCase()}</h2>
        <p className="text-sm text-app-muted leading-relaxed mb-3">{reclamo.detalle}</p>
        <div className="bg-primary/5 border border-primary/10 rounded-xl p-3">
          <p className="text-xs font-bold text-primary mb-1">Pedido del consumidor</p>
          <p className="text-xs text-app-muted leading-relaxed">{reclamo.pedidoConsumidor}</p>
        </div>
      </div>

      {/* Respuesta formal */}
      {reclamo.respuesta && (
        <div className="bg-green-50 border border-accent-green/30 rounded-2xl p-4 sm:p-5 mb-4">
          <h2 className="font-bold text-accent-green text-sm mb-3 flex items-center gap-2">
            <CheckCircle2 size={16} />
            Respuesta formal de Cineplanet
          </h2>
          <p className="text-sm text-app-text leading-relaxed mb-3">{reclamo.respuesta.texto}</p>
          <div className="bg-white rounded-xl p-3 text-xs">
            <p><strong>Acciones tomadas:</strong> {reclamo.respuesta.accionesTomadas}</p>
            <p className="text-app-muted mt-1">{formatearFechaHora(reclamo.respuesta.fecha)} · {reclamo.respuesta.usuarioNombre}</p>
          </div>
        </div>
      )}

      {/* Ticket vinculado */}
      {reclamo.ticketId && (
        <div className="bg-primary/5 border border-primary/10 rounded-2xl p-4 mb-4">
          <p className="text-xs font-bold text-primary mb-1">Ticket vinculado (cobro no reflejado)</p>
          <Link to={`/cliente/mis-tickets/${reclamo.ticketId}`}
            className="text-sm font-mono font-bold text-primary-light hover:underline">
            {reclamo.ticketId}
          </Link>
        </div>
      )}

      {/* Historial */}
      <div className="bg-white rounded-2xl border border-app-border shadow-sm p-4 sm:p-5 mb-4">
        <h2 className="font-bold text-app-text text-sm mb-4 flex items-center gap-2">
          <MessageSquare size={15} className="text-primary-light" />
          Historial
        </h2>
        <ol className="relative border-l-2 border-app-border ml-3 space-y-4">
          {reclamo.historial.map((h) => (
            <li key={h.id} className="pl-5 relative">
              <span className="absolute -left-[9px] top-0.5 w-4 h-4 rounded-full bg-primary border-2 border-white" />
              <p className="text-xs font-bold text-app-text">{h.estadoNuevo}</p>
              {h.comentario && <p className="text-xs text-app-muted mt-0.5">{h.comentario}</p>}
              <p className="text-[10px] text-app-muted mt-0.5">{formatearFechaHora(h.fecha)}</p>
            </li>
          ))}
        </ol>
      </div>

      <Link to="/cliente/mis-reclamaciones"
        className="inline-flex items-center gap-1.5 text-sm text-primary-light font-semibold hover:underline min-h-[44px]">
        <ArrowLeft size={14} /> Volver a mis reclamaciones
      </Link>
    </div>
  );
}
