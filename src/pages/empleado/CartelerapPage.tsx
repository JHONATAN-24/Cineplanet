// ============================================================
// Cartelera y horarios — sincronía en vivo (BroadcastChannel)
// ============================================================
import { useEffect, useState, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Film, Clock, Search, SlidersHorizontal, Wifi,
  X, ChevronRight, AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  listarPeliculas, listarFuncionesPorSede,
  obtenerButacasOcupadasSync,
} from '../../services/boleteria/peliculaService';
import { obtenerTurnoActivo } from '../../services/boleteria/cajaService';
import { leerLS } from '../../services/storageBoleteria';
import { BKEYS } from '../../services/storageBoleteria';
import type { PeliculaBoleteria, Funcion, Sala, FormatoFuncion } from '../../types/boleteria';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';

const FORMATO_CLASES: Record<FormatoFuncion, string> = {
  '2D':   'bg-primary/10 text-primary border-primary/20',
  '3D':   'bg-teal-50 text-accent-teal border-accent-teal/30',
  'IMAX': 'bg-accent-yellow/20 text-primary-dark border-accent-yellow/50',
};

const CLASIFICACION_CLASES: Record<string, string> = {
  'ATP': 'bg-green-100 text-accent-green', 'PG': 'bg-blue-100 text-primary',
  '+14': 'bg-orange-100 text-accent-orange', '+18': 'bg-red-100 text-accent-crimson',
};

export default function CartelerapPage() {
  const { usuario } = useAuth();
  const { mostrar } = useToast();
  const navigate = useNavigate();
  const sedeId = usuario?.sedeId ?? '';

  const [peliculas,    setPeliculas]    = useState<PeliculaBoleteria[]>([]);
  const [funciones,    setFunciones]    = useState<Funcion[]>([]);
  const [salas,        setSalas]        = useState<Sala[]>([]);
  const [cargando,     setCargando]     = useState(true);
  const [ultimaActual, setUltimaActual] = useState(new Date());
  const [sinCaja,      setSinCaja]      = useState(false);

  // Filtros
  const [busqueda,   setBusqueda]   = useState('');
  const [filFormato, setFilFormato] = useState<FormatoFuncion | ''>('');
  const [filFecha,   setFilFecha]   = useState('');
  const [filSala,    setFilSala]    = useState('');
  const [filtrosOpen, setFiltrosOpen] = useState(false);

  // Vista seleccionada
  const [pelSelec, setPelSelec] = useState<string | null>(null);

  const bcRef = useRef<BroadcastChannel | null>(null);

  const cargar = useCallback(async () => {
    if (!sedeId) return;
    const pels = await listarPeliculas(sedeId);
    setPeliculas(pels);
    const funs = await listarFuncionesPorSede(sedeId);
    setFunciones(funs);
    const sls  = leerLS<Sala[]>(BKEYS.salas) ?? [];
    setSalas(sls.filter(s => s.sedeId === sedeId));
    setUltimaActual(new Date());
  }, [sedeId]);

  useEffect(() => {
    (async () => {
      setCargando(true);
      if (usuario) {
        const t = await obtenerTurnoActivo(usuario.id, sedeId);
        setSinCaja(!t);
      }
      await cargar();
      setCargando(false);
    })();

    // BroadcastChannel — sincronía entre pestañas
    try {
      const bc = new BroadcastChannel('boleteria_funciones');
      bcRef.current = bc;
      bc.onmessage = (e) => {
        if (e.data?.tipo === 'actualizar') {
          cargar();
        }
      };
    } catch { /* navegadores sin soporte */ }

    // Actualización automática cada 30 s
    const id = setInterval(cargar, 30000);
    return () => {
      clearInterval(id);
      bcRef.current?.close();
    };
  }, [cargar, usuario, sedeId]);

  if (cargando) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;

  // Películas con sus funciones filtradas
  const hoy = new Date().toISOString().slice(0, 10);
  const fechaFiltro = filFecha || hoy;

  const funcionesFiltradas = funciones.filter(f => {
    const fHoy = f.fechaHora.startsWith(fechaFiltro);
    const fFmt = !filFormato || f.formato === filFormato;
    const fSal = !filSala   || f.salaId   === filSala;
    return fHoy && fFmt && fSal && f.activa;
  });

  const peliculasVistas = peliculas.filter(p => {
    const tieneFunc = funcionesFiltradas.some(f => f.peliculaId === p.id);
    const matchBus  = !busqueda || p.titulo.toLowerCase().includes(busqueda.toLowerCase());
    return tieneFunc && matchBus;
  });

  const pelFinal = pelSelec ? peliculasVistas.filter(p => p.id === pelSelec) : peliculasVistas;

  const disponibles = (f: Funcion) => {
    const butOcup = obtenerButacasOcupadasSync(f.id);
    const sala = salas.find(s => s.id === f.salaId);
    if (!sala) return 0;
    const total = sala.filas.length * (sala.columnas - sala.pasillos.length);
    return Math.max(0, total - butOcup.length);
  };

  const irAlPOS = (funcionId: string) => {
    if (sinCaja) { mostrar('Debes abrir la caja antes de vender.', 'advertencia'); return; }
    navigate(`/empleado/pos?funcion=${funcionId}`);
  };

  return (
    <div className="animate-fade-in">
      {/* Aviso sin caja */}
      {sinCaja && (
        <div className="mb-4 bg-amber-50 border border-accent-yellow/40 rounded-xl p-3 flex items-center gap-2 text-xs text-primary-dark">
          <AlertCircle size={15} className="shrink-0" />
          <span>La caja está cerrada. Puedes consultar la cartelera, pero no podrás vender hasta abrir la caja.</span>
          <Link to="/empleado/caja" className="ml-auto font-bold underline shrink-0">Abrir caja</Link>
        </div>
      )}

      {/* Encabezado + indicador en vivo */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-app-text flex items-center gap-2">
            <Film size={22} className="text-primary shrink-0" /> Cartelera y horarios
          </h1>
          <p className="text-app-muted text-xs mt-0.5 flex items-center gap-1.5">
            <Wifi size={12} className="text-accent-green" />
            En vivo · Última actualización: {ultimaActual.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </p>
        </div>
        <Button variante="secondary" tamano="sm" onClick={cargar}>Actualizar ahora</Button>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-2xl border border-app-border shadow-sm p-3 sm:p-4 mb-5">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted" />
            <input type="search" placeholder="Buscar película…" value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 text-sm border-2 border-app-border rounded-xl focus:outline-none focus:border-primary min-h-[44px]" />
          </div>
          <button onClick={() => setFiltrosOpen(v => !v)}
            className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border-2 text-sm font-semibold transition-colors min-h-[44px] min-w-[44px]
              ${filtrosOpen || filFormato || filFecha || filSala ? 'border-primary bg-primary/5 text-primary' : 'border-app-border text-app-muted'}`}>
            <SlidersHorizontal size={16} /><span className="hidden sm:inline">Filtros</span>
          </button>
        </div>
        <div className={`overflow-hidden transition-all duration-200 ${filtrosOpen ? 'max-h-32 mt-3' : 'max-h-0'}`}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select value={filFormato} onChange={e => setFilFormato(e.target.value as FormatoFuncion | '')}
              className="text-sm border-2 border-app-border rounded-xl px-3 py-2.5 focus:outline-none focus:border-primary bg-white min-h-[44px]">
              <option value="">Todos los formatos</option>
              {(['2D','3D','IMAX'] as FormatoFuncion[]).map(f => <option key={f} value={f}>{f}</option>)}
            </select>
            <input type="date" value={filFecha} onChange={e => setFilFecha(e.target.value)}
              className="text-sm border-2 border-app-border rounded-xl px-3 py-2.5 focus:outline-none focus:border-primary min-h-[44px]" />
            <select value={filSala} onChange={e => setFilSala(e.target.value)}
              className="text-sm border-2 border-app-border rounded-xl px-3 py-2.5 focus:outline-none focus:border-primary bg-white min-h-[44px]">
              <option value="">Todas las salas</option>
              {salas.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Selector de película (chips) */}
      {peliculasVistas.length > 1 && (
        <div className="flex gap-2 mb-4 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
          <button onClick={() => setPelSelec(null)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 min-h-[36px] transition-all
              ${!pelSelec ? 'bg-primary text-white border-primary shadow-sm' : 'bg-white border-app-border text-app-muted hover:border-primary/40'}`}>
            Todas ({peliculasVistas.length})
          </button>
          {peliculasVistas.map(p => (
            <button key={p.id} onClick={() => setPelSelec(p.id === pelSelec ? null : p.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 min-h-[36px] transition-all
                ${pelSelec === p.id ? 'bg-primary text-white border-primary shadow-sm' : 'bg-white border-app-border text-app-muted hover:border-primary/40'}`}>
              {p.titulo}
            </button>
          ))}
        </div>
      )}

      {/* Sin resultados */}
      {pelFinal.length === 0 && (
        <div className="bg-white rounded-2xl border border-app-border shadow-sm p-10 text-center">
          <Film size={40} className="text-primary/30 mx-auto mb-3" />
          <p className="font-bold text-app-text mb-1">Sin funciones disponibles</p>
          <p className="text-sm text-app-muted">Ajusta los filtros o selecciona otra fecha.</p>
          {(filFormato || filFecha || filSala) && (
            <button onClick={() => { setFilFormato(''); setFilFecha(''); setFilSala(''); }}
              className="mt-3 text-xs text-primary-light font-semibold hover:underline flex items-center gap-1 mx-auto">
              <X size={13} /> Limpiar filtros
            </button>
          )}
        </div>
      )}

      {/* Tarjetas de película + horarios */}
      <div className="space-y-4">
        {pelFinal.map(pel => {
          const funsPel = funcionesFiltradas.filter(f => f.peliculaId === pel.id)
            .sort((a, b) => a.fechaHora.localeCompare(b.fechaHora));
          return (
            <div key={pel.id} className="bg-white rounded-2xl border border-app-border shadow-sm overflow-hidden">
              {/* Cabecera película */}
              <div className="flex items-start gap-4 p-4 sm:p-5 border-b border-app-border">
                {/* Afiche placeholder */}
                <div className="w-14 h-20 sm:w-16 sm:h-24 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shrink-0 border border-app-border">
                  <Film size={24} className="text-primary/50" />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="font-extrabold text-app-text text-base sm:text-lg truncate">{pel.titulo}</h2>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1 mb-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${CLASIFICACION_CLASES[pel.clasificacion] ?? 'bg-gray-100 text-app-muted'}`}>
                      {pel.clasificacion}
                    </span>
                    <span className="text-xs text-app-muted flex items-center gap-1">
                      <Clock size={11} /> {pel.duracionMin} min
                    </span>
                    <span className="text-xs text-app-muted">{pel.genero}</span>
                    <span className="text-xs text-app-muted">{pel.idioma}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {pel.formatos.map(fmt => (
                      <span key={fmt} className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${FORMATO_CLASES[fmt]}`}>{fmt}</span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Horarios */}
              <div className="p-4 sm:p-5">
                {funsPel.length === 0 ? (
                  <p className="text-xs text-app-muted">Sin funciones para los filtros actuales.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {funsPel.map(f => {
                      const hora   = new Date(f.fechaHora).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: true });
                      const fecha  = new Date(f.fechaHora).toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' });
                      const sala   = salas.find(s => s.id === f.salaId);
                      const disp   = disponibles(f);
                      const agotada = disp === 0;
                      return (
                        <div key={f.id}
                          className={`rounded-xl border p-3 flex flex-col gap-2 transition-all
                            ${agotada ? 'bg-app-bg border-app-border opacity-70' : 'border-app-border hover:border-primary-light hover:shadow-sm'}`}>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-extrabold text-app-text text-base">{hora}</p>
                              <p className="text-xs text-app-muted">{fecha}</p>
                            </div>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${FORMATO_CLASES[f.formato]}`}>{f.formato}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-app-muted">
                            <span>{sala?.nombre ?? '—'}</span>
                            <span>·</span>
                            <span className={`font-semibold ${agotada ? 'text-accent-crimson' : disp <= 10 ? 'text-accent-orange' : 'text-accent-green'}`}>
                              {agotada ? 'Agotado' : `${disp} disponibles`}
                            </span>
                          </div>
                          <button
                            onClick={() => irAlPOS(f.id)}
                            disabled={agotada}
                            className={`w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors min-h-[44px]
                              ${agotada ? 'bg-app-bg text-app-muted cursor-not-allowed' : 'bg-primary text-white hover:bg-primary-dark'}`}>
                            {agotada ? 'Agotado' : <><span>Vender</span><ChevronRight size={13} /></>}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
