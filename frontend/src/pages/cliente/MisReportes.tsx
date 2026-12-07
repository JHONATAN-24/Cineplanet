// ============================================================
// Mis Reportes — muestra los reportes generados desde la FAQ
// ============================================================
import { Link } from 'react-router-dom';
import { FileText, HelpCircle, Clock, CheckCircle2, AlertCircle, XCircle, ArrowRight } from 'lucide-react';
import { useReportes, type EstadoReporte } from '../../context/ReportesContext';

// ── Colores y etiquetas por estado ───────────────────────────
const ESTADO_CONFIG: Record<EstadoReporte, {
  label: string;
  Icon:  typeof Clock;
  clase: string;
}> = {
  'Pendiente':   { label: 'Pendiente',   Icon: Clock,         clase: 'bg-amber-100  text-amber-700  border-amber-200'  },
  'En revisión': { label: 'En revisión', Icon: AlertCircle,   clase: 'bg-blue-100   text-blue-700   border-blue-200'   },
  'Resuelto':    { label: 'Resuelto',    Icon: CheckCircle2,  clase: 'bg-green-100  text-green-700  border-green-200'  },
  'Cerrado':     { label: 'Cerrado',     Icon: XCircle,       clase: 'bg-gray-100   text-gray-500   border-gray-200'   },
};

function formatFecha(iso: string) {
  return new Date(iso).toLocaleDateString('es-PE', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export default function MisReportes() {
  const { reportes } = useReportes();

  return (
    <div className="max-w-3xl mx-auto animate-fade-in">

      {/* Cabecera */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
          <FileText size={22} className="text-primary" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-app-text">Mis Reportes</h1>
          <p className="text-sm text-app-muted">
            Reportes enviados desde el Centro de Ayuda
          </p>
        </div>
      </div>

      {/* Sin reportes */}
      {reportes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-app-border shadow-sm p-10 flex flex-col items-center gap-4 text-center">
          <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center">
            <FileText size={28} className="text-gray-300" aria-hidden="true" />
          </div>
          <h2 className="text-base font-bold text-app-text">Sin reportes aún</h2>
          <p className="text-sm text-app-muted max-w-xs leading-relaxed">
            Cuando uses el botón <strong>"Reportar cobro no reflejado"</strong> en el Centro de Ayuda,
            tus reportes aparecerán aquí.
          </p>
          <Link
            to="/cliente/faq"
            className="inline-flex items-center gap-2 mt-2 bg-primary text-white font-bold
              text-sm px-5 py-2.5 rounded-xl hover:bg-primary-dark transition-colors"
          >
            <HelpCircle size={16} aria-hidden="true" />
            Ir al Centro de Ayuda
          </Link>
        </div>
      ) : (
        <>
          {/* Contador */}
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-app-muted">
              {reportes.length} reporte{reportes.length !== 1 ? 's' : ''} registrado{reportes.length !== 1 ? 's' : ''}
            </p>
            <Link
              to="/cliente/faq"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
            >
              <HelpCircle size={13} />
              Ir a Ayuda
            </Link>
          </div>

          {/* Lista de reportes */}
          <div className="flex flex-col gap-3">
            {reportes.map((r) => {
              const cfg = ESTADO_CONFIG[r.estado];
              const { Icon } = cfg;

              return (
                <div
                  key={r.id}
                  className="bg-white rounded-2xl border border-app-border shadow-sm p-4 sm:p-5
                    hover:border-primary/30 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    {/* Info principal */}
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                        <FileText size={16} className="text-primary" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-app-text">{r.titulo}</p>
                        <p className="text-xs text-app-muted font-mono mt-0.5">{r.referencia}</p>
                        <p className="text-xs text-app-muted mt-1 leading-relaxed line-clamp-2">
                          {r.descripcion}
                        </p>
                      </div>
                    </div>

                    {/* Badge de estado */}
                    <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1
                      rounded-full border shrink-0 ${cfg.clase}`}>
                      <Icon size={11} aria-hidden="true" />
                      {cfg.label}
                    </span>
                  </div>

                  {/* Footer de la tarjeta */}
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-app-border/60">
                    <span className="text-xs text-app-muted flex items-center gap-1">
                      <Clock size={11} aria-hidden="true" />
                      {formatFecha(r.fecha)}
                    </span>
                    <span className="text-xs text-app-muted">
                      Un especialista revisará tu caso en menos de 15 minutos.
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* CTA registrar otro */}
          <div className="mt-6 bg-primary-dark rounded-2xl p-5 text-center">
            <p className="text-white font-bold text-sm mb-1">¿Tienes otro problema?</p>
            <p className="text-white/70 text-xs mb-3">
              Visita el Centro de Ayuda para registrar un nuevo reporte.
            </p>
            <Link
              to="/cliente/faq"
              className="inline-flex items-center gap-2 bg-accent-yellow text-primary-dark
                font-extrabold text-sm px-5 py-2 rounded-xl hover:bg-yellow-400 transition-colors"
            >
              Ir al Centro de Ayuda
              <ArrowRight size={15} />
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
