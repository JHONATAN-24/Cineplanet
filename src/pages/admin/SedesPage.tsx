// ============================================================
// Sedes — Admin: listado estático + ficha con personal y reclamos
// Todas las sedes visibles desde el inicio, sin necesidad de buscar
// ============================================================
import { useEffect, useState } from 'react';
import {
  Building2, Users, BookOpen, MapPin,
  ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Search,
} from 'lucide-react';
import { listarSedes, listarTrabajadores } from '../../services/sedeService';
import { listarReclamosPorSede } from '../../services/reclamoService';
import { MOTIVOS_RECLAMO } from '../../data/reclamosMock';
import type { Sede, Trabajador, Reclamo, FuncionTrabajador } from '../../types';
import Spinner from '../../components/ui/Spinner';
import { formatearFechaHora } from '../../utils/format';

const FUNCIONES: FuncionTrabajador[] = [
  'Limpieza', 'Cajero/a', 'Portero/a',
  'Dependiente de confitería', 'Colaborador multifuncional',
];
const ESTADO_CLASES: Record<string, string> = {
  'Registrado':   'bg-primary/10 text-primary',
  'En atención':  'bg-teal-50 text-accent-teal',
  'Respondido':   'bg-green-50 text-accent-green',
  'Cerrado':      'bg-gray-100 text-app-muted',
};
const POR_PAG_PERS = 8;
const POR_PAG_REC  = 6;

// ── Datos por sede (cargados bajo demanda) ────────────────────
interface DatosSede {
  trabajadores: Trabajador[];
  reclamos: Reclamo[];
  cargando: boolean;
}

export default function SedesPage() {
  const [sedes,       setSedes]       = useState<Sede[]>([]);
  const [cargando,    setCargando]    = useState(true);
  const [busqueda,    setBusqueda]    = useState('');
  const [sedeAbierta, setSedeAbierta] = useState<string | null>(null);
  const [datos,       setDatos]       = useState<Record<string, DatosSede>>({});
  // Paginación por sede
  const [pagPers,     setPagPers]     = useState<Record<string, number>>({});
  const [pagRec,      setPagRec]      = useState<Record<string, number>>({});
  // Filtro función por sede
  const [filtroFunc,  setFiltroFunc]  = useState<Record<string, FuncionTrabajador | ''>>({});
  // Sección abierta por sede
  const [seccion,     setSeccion]     = useState<Record<string, 'personal' | 'reclamos' | 'resumen'>>({});

  useEffect(() => {
    listarSedes().then(setSedes).finally(() => setCargando(false));
  }, []);

  // Cargar datos de una sede al expandirla
  const abrirSede = async (id: string) => {
    if (sedeAbierta === id) { setSedeAbierta(null); return; }
    setSedeAbierta(id);
    if (!datos[id]) {
      setDatos((p) => ({ ...p, [id]: { trabajadores: [], reclamos: [], cargando: true } }));
      const [t, r] = await Promise.all([listarTrabajadores(id), listarReclamosPorSede(id)]);
      setDatos((p) => ({ ...p, [id]: { trabajadores: t, reclamos: r, cargando: false } }));
    }
    // Inicializar estado auxiliar
    setPagPers((p) => ({ ...p, [id]: p[id] ?? 1 }));
    setPagRec ((p) => ({ ...p, [id]: p[id] ?? 1 }));
    setSeccion((p) => ({ ...p, [id]: p[id] ?? 'resumen' }));
    setFiltroFunc((p) => ({ ...p, [id]: p[id] ?? '' }));
  };

  const sedesFiltradas = sedes.filter((s) => {
    if (!busqueda.trim()) return true;
    const q = busqueda.toLowerCase();
    return (
      s.nombre.toLowerCase().includes(q) ||
      s.ciudad.toLowerCase().includes(q) ||
      s.departamento.toLowerCase().includes(q)
    );
  });

  // Departamentos únicos para agrupar
  const departamentos = [...new Set(sedesFiltradas.map((s) => s.departamento))].sort();

  const ToggleSec = ({
    sedeId, id, label, children,
  }: { sedeId: string; id: 'personal'|'reclamos'|'resumen'; label: string; children: React.ReactNode }) => {
    const abierto = seccion[sedeId] === id;
    return (
      <div className="border border-app-border rounded-xl overflow-hidden mb-3">
        <button
          onClick={() => setSeccion((p) => ({ ...p, [sedeId]: abierto ? 'resumen' : id }))}
          className="w-full flex items-center justify-between px-4 py-3 bg-app-bg text-sm font-bold text-app-text"
        >
          {label}
          {abierto ? <ChevronUp size={15} className="text-app-muted" /> : <ChevronDown size={15} className="text-app-muted" />}
        </button>
        {abierto && <div className="p-4">{children}</div>}
      </div>
    );
  };

  const FichaSede = ({ sede }: { sede: Sede }) => {
    const d        = datos[sede.id];
    const trab     = d?.trabajadores ?? [];
    const recs     = d?.reclamos     ?? [];
    const func     = filtroFunc[sede.id] ?? '';
    const trabFilt = trab.filter((t) => !func || t.funcion === func);
    const pp       = pagPers[sede.id] ?? 1;
    const pr       = pagRec [sede.id] ?? 1;
    const totPP    = Math.max(1, Math.ceil(trabFilt.length / POR_PAG_PERS));
    const totPR    = Math.max(1, Math.ceil(recs.length     / POR_PAG_REC));
    const trabPag  = trabFilt.slice((pp - 1) * POR_PAG_PERS, pp * POR_PAG_PERS);
    const recsPag  = recs.slice    ((pr - 1) * POR_PAG_REC,  pr * POR_PAG_REC);

    // Estadísticas
    const respondidos  = recs.filter((r) => ['Respondido','Cerrado'].includes(r.estado));
    const enPlazo      = recs.filter((r) => r.respondidoDentroDePlazo).length;
    const resueltos    = recs.filter((r) => r.resultado === 'Resuelto').length;
    const pctPlazo     = respondidos.length > 0 ? Math.round(enPlazo / respondidos.length * 100) : 100;
    const pctSolucion  = respondidos.length > 0 ? Math.round(resueltos / respondidos.length * 100) : 0;

    return (
      <div className="border-t border-app-border pt-4">
        {d?.cargando ? (
          <div className="flex justify-center py-6"><Spinner /></div>
        ) : (
          <>
            {/* Resumen rápido */}
            <ToggleSec sedeId={sede.id} id="resumen" label="📊 Resumen">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                {[
                  ['Trabajadores',         trab.length],
                  ['Reclamos totales',      recs.length],
                  ['% Respondido en plazo', `${pctPlazo}%`],
                  ['% Solucionados',        `${pctSolucion}%`],
                ].map(([lbl, val]) => (
                  <div key={lbl as string} className="bg-app-bg rounded-xl p-3">
                    <p className="text-app-muted uppercase tracking-wide mb-1 text-[10px]">{lbl}</p>
                    <p className="text-xl font-extrabold text-app-text">{val}</p>
                  </div>
                ))}
              </div>
            </ToggleSec>

            {/* Personal */}
            <ToggleSec sedeId={sede.id} id="personal" label={`👥 Personal (${trab.length})`}>
              {/* Filtro función */}
              <div className="mb-3">
                <select value={func}
                  onChange={(e) => { setFiltroFunc((p) => ({ ...p, [sede.id]: e.target.value as FuncionTrabajador | '' })); setPagPers((p) => ({ ...p, [sede.id]: 1 })); }}
                  className="text-xs border-2 border-app-border rounded-xl px-3 py-2 focus:outline-none focus:border-primary bg-white min-h-[40px]">
                  <option value="">Todas las funciones</option>
                  {FUNCIONES.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>

              {/* Tabla escritorio / cards móvil */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-app-border bg-app-bg text-app-muted uppercase tracking-wide font-bold">
                      {['Nombre','DNI','Función','Turno','Estado'].map((h) => (
                        <th key={h} className="px-3 py-2 text-left whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {trabPag.length === 0
                      ? <tr><td colSpan={5} className="px-3 py-4 text-center text-app-muted">Sin personal con ese filtro.</td></tr>
                      : trabPag.map((t) => (
                        <tr key={t.id} className="border-b border-app-border hover:bg-primary/5">
                          <td className="px-3 py-2.5 font-semibold text-app-text">{t.nombreCompleto}</td>
                          <td className="px-3 py-2.5 font-mono text-app-muted">{t.dni}</td>
                          <td className="px-3 py-2.5">
                            <span className="bg-primary/10 text-primary px-2 py-0.5 rounded-full font-semibold whitespace-nowrap">{t.funcion}</span>
                          </td>
                          <td className="px-3 py-2.5 text-app-muted whitespace-nowrap">{t.turno}</td>
                          <td className="px-3 py-2.5">
                            <span className={`px-2 py-0.5 rounded-full font-semibold border whitespace-nowrap
                              ${t.activo ? 'bg-green-50 text-accent-green border-accent-green/30' : 'bg-red-50 text-accent-crimson border-accent-crimson/30'}`}>
                              {t.activo ? 'Activo' : 'Inactivo'}
                            </span>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
              <div className="sm:hidden flex flex-col gap-2">
                {trabPag.map((t) => (
                  <div key={t.id} className="bg-app-bg rounded-xl p-3">
                    <p className="font-semibold text-app-text text-sm">{t.nombreCompleto}</p>
                    <p className="text-xs text-app-muted">DNI: {t.dni} · {t.funcion} · {t.turno}</p>
                  </div>
                ))}
              </div>

              {/* Paginación personal */}
              {totPP > 1 && (
                <div className="flex items-center justify-between mt-3">
                  <p className="text-xs text-app-muted">Pág. {pp}/{totPP}</p>
                  <div className="flex gap-2">
                    <button onClick={() => setPagPers((p) => ({ ...p, [sede.id]: Math.max(1, pp - 1) }))} disabled={pp <= 1}
                      className="p-2 rounded-lg border-2 border-app-border disabled:opacity-40 min-h-[40px] min-w-[40px] flex items-center justify-center">
                      <ChevronLeft size={14} />
                    </button>
                    <button onClick={() => setPagPers((p) => ({ ...p, [sede.id]: Math.min(totPP, pp + 1) }))} disabled={pp >= totPP}
                      className="p-2 rounded-lg border-2 border-app-border disabled:opacity-40 min-h-[40px] min-w-[40px] flex items-center justify-center">
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              )}
            </ToggleSec>

            {/* Reclamos */}
            <ToggleSec sedeId={sede.id} id="reclamos" label={`📋 Reclamos y quejas (${recs.length})`}>
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-app-border bg-app-bg text-app-muted uppercase tracking-wide font-bold">
                      {['N°','Fecha','Tipo','Motivo','Estado','Resultado'].map((h) => (
                        <th key={h} className="px-3 py-2 text-left whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {recsPag.length === 0
                      ? <tr><td colSpan={6} className="px-3 py-4 text-center text-app-muted">Sin reclamos.</td></tr>
                      : recsPag.map((r) => {
                        const mot = MOTIVOS_RECLAMO.find((m) => m.id === r.motivoId);
                        const sol = r.resultado === 'Resuelto' ? 'Sí' : r.resultado === 'No resuelto' ? 'No' : '—';
                        return (
                          <tr key={r.id} className="border-b border-app-border hover:bg-primary/5">
                            <td className="px-3 py-2.5 font-mono font-bold text-primary">{r.id}</td>
                            <td className="px-3 py-2.5 text-app-muted whitespace-nowrap">{formatearFechaHora(r.fechaRegistro)}</td>
                            <td className="px-3 py-2.5 font-semibold">{r.tipo}</td>
                            <td className="px-3 py-2.5 max-w-[160px] truncate">{mot?.descripcion}</td>
                            <td className="px-3 py-2.5">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${ESTADO_CLASES[r.estado]}`}>{r.estado}</span>
                            </td>
                            <td className={`px-3 py-2.5 font-bold ${sol === 'Sí' ? 'text-accent-green' : sol === 'No' ? 'text-accent-crimson' : 'text-app-muted'}`}>{sol}</td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
              <div className="sm:hidden flex flex-col gap-2">
                {recsPag.map((r) => {
                  const mot = MOTIVOS_RECLAMO.find((m) => m.id === r.motivoId);
                  return (
                    <div key={r.id} className="bg-app-bg rounded-xl p-3">
                      <p className="font-mono font-bold text-primary text-xs">{r.id}</p>
                      <p className="font-semibold text-app-text text-sm">{mot?.descripcion}</p>
                      <p className="text-xs text-app-muted">{r.tipo} · {r.estado} · {r.resultado}</p>
                    </div>
                  );
                })}
              </div>

              {/* Paginación reclamos */}
              {totPR > 1 && (
                <div className="flex items-center justify-between mt-3">
                  <p className="text-xs text-app-muted">Pág. {pr}/{totPR}</p>
                  <div className="flex gap-2">
                    <button onClick={() => setPagRec((p) => ({ ...p, [sede.id]: Math.max(1, pr - 1) }))} disabled={pr <= 1}
                      className="p-2 rounded-lg border-2 border-app-border disabled:opacity-40 min-h-[40px] min-w-[40px] flex items-center justify-center">
                      <ChevronLeft size={14} />
                    </button>
                    <button onClick={() => setPagRec((p) => ({ ...p, [sede.id]: Math.min(totPR, pr + 1) }))} disabled={pr >= totPR}
                      className="p-2 rounded-lg border-2 border-app-border disabled:opacity-40 min-h-[40px] min-w-[40px] flex items-center justify-center">
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              )}
            </ToggleSec>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="animate-fade-in">
      {/* Encabezado */}
      <div className="mb-5">
        <h1 className="text-xl sm:text-2xl font-extrabold text-app-text flex items-center gap-2">
          <Building2 size={22} className="text-primary shrink-0" />
          Sedes
        </h1>
        <p className="text-app-muted text-sm mt-0.5">
          {sedes.length} sedes registradas — haz clic en una para ver personal y reclamos
        </p>
      </div>

      {/* Buscador */}
      <div className="relative mb-5">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-app-muted" />
        <input
          type="search"
          placeholder="Filtrar por nombre, ciudad o departamento…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          className="w-full pl-11 pr-4 py-3 text-sm border-2 border-app-border rounded-2xl bg-white
            focus:outline-none focus:border-primary shadow-sm min-h-[44px]"
          aria-label="Filtrar sedes"
        />
      </div>

      {cargando ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : sedesFiltradas.length === 0 ? (
        <div className="bg-white rounded-2xl border border-app-border shadow-sm p-10 text-center">
          <Building2 size={40} className="text-primary/30 mx-auto mb-3" />
          <p className="font-bold text-app-text mb-1">Sin resultados</p>
          <p className="text-sm text-app-muted">No se encontraron sedes con "{busqueda}".</p>
        </div>
      ) : (
        <div className="space-y-4">
          {departamentos.map((dept) => (
            <div key={dept}>
              {/* Cabecera de departamento */}
              <div className="flex items-center gap-2 mb-3">
                <MapPin size={15} className="text-primary-light shrink-0" />
                <h2 className="text-xs font-bold text-app-muted uppercase tracking-widest">{dept}</h2>
                <div className="flex-1 h-px bg-app-border" />
                <span className="text-xs text-app-muted">
                  {sedesFiltradas.filter((s) => s.departamento === dept).length} sede{sedesFiltradas.filter((s) => s.departamento === dept).length !== 1 ? 's' : ''}
                </span>
              </div>

              {/* Tarjetas de sede */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {sedesFiltradas
                  .filter((s) => s.departamento === dept)
                  .map((sede) => {
                    const abierta = sedeAbierta === sede.id;
                    const d       = datos[sede.id];
                    return (
                      <div key={sede.id}
                        className={`bg-white rounded-2xl border shadow-sm transition-all
                          ${abierta ? 'border-primary ring-1 ring-primary/20 md:col-span-2' : 'border-app-border hover:border-primary-light hover:shadow-md'}`}>
                        {/* Cabecera de la tarjeta */}
                        <button
                          onClick={() => abrirSede(sede.id)}
                          className="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-3 min-h-[60px]"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors
                              ${abierta ? 'bg-primary text-white' : 'bg-primary/10 text-primary'}`}>
                              <Building2 size={20} />
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-app-text text-sm truncate">{sede.nombre}</p>
                              <p className="text-xs text-app-muted">{sede.ciudad} · {sede.direccionReferencial}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {!abierta && d && (
                              <div className="hidden sm:flex items-center gap-3 text-xs text-app-muted">
                                <span className="flex items-center gap-1">
                                  <Users size={12} /> {d.trabajadores.length}
                                </span>
                                <span className="flex items-center gap-1">
                                  <BookOpen size={12} /> {d.reclamos.length}
                                </span>
                              </div>
                            )}
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors
                              ${abierta ? 'bg-primary text-white' : 'bg-app-bg text-app-muted'}`}>
                              {abierta ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            </div>
                          </div>
                        </button>

                        {/* Contenido expandible */}
                        {abierta && (
                          <div className="px-4 sm:px-5 pb-4 sm:pb-5">
                            <FichaSede sede={sede} />
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
