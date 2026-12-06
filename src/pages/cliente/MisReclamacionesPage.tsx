// ============================================================
// Mis Reclamaciones — lista y seguimiento del cliente
// ============================================================
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ChevronRight, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { listarReclamosPorCliente } from '../../services/reclamoService';
import { MOTIVOS_RECLAMO } from '../../data/reclamosMock';
import type { Reclamo } from '../../types';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import Button from '../../components/ui/Button';
import { formatearFechaHora } from '../../utils/format';
import { calcularPlazo } from '../../utils/plazo';

const ESTADO_CLASES: Record<string, string> = {
  'Registrado':   'bg-primary/10 text-primary border-primary/20',
  'En atención':  'bg-teal-50 text-accent-teal border-accent-teal/30',
  'Respondido':   'bg-green-50 text-accent-green border-accent-green/30',
  'Cerrado':      'bg-gray-100 text-app-muted border-app-border',
};

export default function MisReclamacionesPage() {
  const { usuario } = useAuth();
  const [items, setItems]       = useState<Reclamo[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    if (!usuario) return;
    listarReclamosPorCliente(usuario.correo, usuario.id)
      .then(setItems)
      .finally(() => setCargando(false));
  }, [usuario]);

  return (
    <div className="animate-fade-in">
      <div className="mb-5 flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-app-text flex items-center gap-2">
            <BookOpen size={22} className="text-primary shrink-0" />
            Mis reclamaciones
          </h1>
          <p className="text-app-muted text-sm mt-0.5">Seguimiento de tus reclamos y quejas registrados</p>
        </div>
        <Link to="/cliente/libro-reclamaciones">
          <Button variante="primary" icono={<BookOpen size={15} />}>Nuevo reclamo</Button>
        </Link>
      </div>

      {cargando ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-app-border shadow-sm">
          <EmptyState
            icono={BookOpen}
            titulo="Sin reclamaciones registradas"
            descripcion="Cuando registres un reclamo o queja aparecerá aquí."
            accion={
              <Link to="/cliente/libro-reclamaciones">
                <Button variante="cta" icono={<BookOpen size={15} />}>Registrar reclamo</Button>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((r) => {
            const plazo  = calcularPlazo(r.fechaLimite, r.estado);
            const motivo = MOTIVOS_RECLAMO.find((m) => m.id === r.motivoId);
            return (
              <Link
                key={r.id}
                to={`/cliente/mis-reclamaciones/${r.id}`}
                className="bg-white rounded-2xl border border-app-border shadow-sm p-4 sm:p-5
                  hover:border-primary-light hover:shadow-md transition-all group
                  flex items-start sm:items-center justify-between gap-3"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                    <span className="font-mono text-xs font-bold text-primary">{r.id}</span>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${ESTADO_CLASES[r.estado]}`}>
                      {r.estado}
                    </span>
                    <span className="text-xs bg-app-bg px-2 py-0.5 rounded-full text-app-muted border border-app-border">
                      {r.tipo}
                    </span>
                  </div>
                  <p className="font-semibold text-app-text text-sm truncate">{motivo?.descripcion}</p>
                  <p className="text-xs text-app-muted mt-0.5">{formatearFechaHora(r.fechaRegistro)}</p>
                  {/* Cuenta regresiva */}
                  {!['Respondido','Cerrado'].includes(r.estado) && (
                    <div className="flex items-center gap-1.5 mt-1.5">
                      <Clock size={12} style={{ color: plazo.color }} />
                      <span className="text-xs font-semibold" style={{ color: plazo.color }}>
                        {plazo.texto}
                      </span>
                    </div>
                  )}
                  {r.resultado !== 'Pendiente' && (
                    <span className={`inline-block mt-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full
                      ${r.resultado === 'Resuelto'
                        ? 'bg-green-100 text-accent-green'
                        : 'bg-red-100 text-accent-crimson'}`}>
                      {r.resultado}
                    </span>
                  )}
                </div>
                <ChevronRight size={18} className="text-app-muted group-hover:text-primary-light shrink-0" />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
