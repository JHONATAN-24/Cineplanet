// ============================================================
// Inicio — Resumen del turno para el Empleado (Taquilla)
// ============================================================
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DollarSign, Ticket, Clock, AlertCircle,
  PlusCircle, QrCode, ShoppingCart, RotateCcw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { obtenerTurnoActivo, resumenVentasTurno } from '../../services/boleteria/cajaService';
import { listarFuncionesPorSede } from '../../services/boleteria/peliculaService';
import { leerLS } from '../../services/storageBoleteria';
import { BKEYS } from '../../services/storageBoleteria';
import { restablecerBoleteriaData } from '../../services/boleteria/seedBoleteriaService';
import type { TurnoCaja, Funcion } from '../../types/boleteria';
import type { PeliculaBoleteria, Sala } from '../../types/boleteria';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import { formatearFechaHora, formatearSoles } from '../../utils/format';

export default function InicioPage() {
  const { usuario } = useAuth();
  const { mostrar } = useToast();
  const sedeId = usuario?.sedeId ?? '';

  const [turno,       setTurno]       = useState<TurnoCaja | null>(null);
  const [resumen,     setResumen]     = useState({ totalGeneral: 0, cantidadBoletos: 0, cantidadAnulaciones: 0, totalEfectivo: 0, totalTarjeta: 0, totalBilletera: 0 });
  const [funciones,   setFunciones]   = useState<Funcion[]>([]);
  const [peliculas,   setPeliculas]   = useState<PeliculaBoleteria[]>([]);
  const [salas,       setSalas]       = useState<Sala[]>([]);
  const [cargando,    setCargando]    = useState(true);

  const cargar = async () => {
    if (!usuario) return;
    setCargando(true);
    try {
      const t = await obtenerTurnoActivo(usuario.id, sedeId);
      setTurno(t);
      if (t) setResumen(resumenVentasTurno(t.id));
      const funs = await listarFuncionesPorSede(sedeId, true);
      setFunciones(funs.slice(0, 5));
      const pels = leerLS<PeliculaBoleteria[]>(BKEYS.peliculas) ?? [];
      setPeliculas(pels);
      const sala = leerLS<Sala[]>(BKEYS.salas) ?? [];
      setSalas(sala);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, [usuario]);

  const handleRestablecer = () => {
    restablecerBoleteriaData();
    mostrar('Datos de taquilla restablecidos.', 'exito');
    cargar();
  };

  if (cargando) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;

  const cajaCerrada = !turno;

  // Títulos de películas y salas para las próximas funciones
  const titulo = (f: Funcion) => peliculas.find(p => p.id === f.peliculaId)?.titulo ?? '—';
  const sala   = (f: Funcion) => salas.find(s => s.id === f.salaId)?.nombre ?? '—';

  return (
    <div className="animate-fade-in space-y-5">

      {/* Banner caja cerrada */}
      {cajaCerrada && (
        <div className="bg-accent-crimson/10 border border-accent-crimson/30 rounded-2xl p-4 flex items-center gap-3">
          <AlertCircle size={22} className="text-accent-crimson shrink-0" />
          <div className="flex-1">
            <p className="font-bold text-accent-crimson text-sm">Caja cerrada</p>
            <p className="text-xs text-app-muted">Abre tu caja para empezar a vender entradas.</p>
          </div>
          <Link to="/empleado/caja">
            <Button variante="danger" tamano="sm">Abrir caja</Button>
          </Link>
        </div>
      )}

      {/* Estado de caja abierta */}
      {turno && (
        <div className="bg-green-50 border border-accent-green/30 rounded-2xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-accent-green flex items-center justify-center shrink-0">
            <DollarSign size={20} className="text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-accent-green text-sm">Caja abierta</p>
            <p className="text-xs text-app-muted truncate">
              Fondo inicial: {formatearSoles(turno.fondoInicial)} · Apertura: {formatearFechaHora(turno.fechaApertura)}
            </p>
          </div>
          <Link to="/empleado/caja">
            <Button variante="secondary" tamano="sm">Ver caja</Button>
          </Link>
        </div>
      )}

      {/* KPIs del turno — 2 cols móvil, 4 cols md+ */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Ventas del turno',    valor: formatearSoles(resumen.totalGeneral),    Icon: DollarSign, color: 'text-accent-green',  bg: 'bg-green-50' },
          { label: 'Boletos vendidos',    valor: String(resumen.cantidadBoletos),         Icon: Ticket,     color: 'text-primary-light',  bg: 'bg-blue-50' },
          { label: 'Efectivo en caja',    valor: formatearSoles((turno?.fondoInicial ?? 0) + resumen.totalEfectivo), Icon: DollarSign, color: 'text-accent-teal', bg: 'bg-teal-50' },
          { label: 'Anulaciones',         valor: String(resumen.cantidadAnulaciones),     Icon: AlertCircle, color: 'text-accent-orange', bg: 'bg-orange-50' },
        ].map(({ label, valor, Icon, color, bg }) => (
          <div key={label} className="bg-white rounded-2xl border border-app-border shadow-sm p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center shrink-0`}>
              <Icon size={20} className={color} />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-extrabold text-app-text leading-none">{valor}</p>
              <p className="text-xs text-app-muted mt-0.5 truncate">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Accesos rápidos */}
        <div className="bg-white rounded-2xl border border-app-border shadow-sm p-5">
          <h2 className="font-bold text-app-text text-sm mb-4">Accesos rápidos</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { label: 'Nueva venta',          desc: 'Vender entradas en taquilla',      href: '/empleado/pos',          Icon: PlusCircle,    cta: !cajaCerrada },
              { label: 'Canjear compra web',   desc: 'Validar código de compra online',  href: '/empleado/canje',         Icon: QrCode,        cta: false },
              { label: cajaCerrada ? 'Abrir caja' : 'Ver / Cerrar caja', desc: cajaCerrada ? 'Registrar fondo inicial' : 'Gestionar turno actual', href: '/empleado/caja', Icon: DollarSign, cta: cajaCerrada },
              { label: 'Cartelera',            desc: 'Ver funciones disponibles',         href: '/empleado/cartelera',     Icon: ShoppingCart,  cta: false },
            ].map(({ label, desc, href, Icon, cta }) => (
              <Link key={href} to={href}
                className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all group min-h-[60px]
                  ${cta ? 'border-accent-yellow/50 bg-accent-yellow/10 hover:bg-accent-yellow/20' : 'border-app-border hover:border-primary-light hover:bg-primary/5'}`}>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${cta ? 'bg-accent-yellow/30' : 'bg-primary/10'}`}>
                  <Icon size={18} className={cta ? 'text-primary-dark' : 'text-primary'} />
                </div>
                <div className="min-w-0">
                  <p className={`text-sm font-semibold truncate ${cta ? 'text-primary-dark' : 'text-app-text'}`}>{label}</p>
                  <p className="text-xs text-app-muted truncate">{desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Próximas funciones */}
        <div className="bg-white rounded-2xl border border-app-border shadow-sm p-5">
          <h2 className="font-bold text-app-text text-sm mb-4 flex items-center gap-2">
            <Clock size={16} className="text-primary-light" />
            Próximas funciones hoy
          </h2>
          {funciones.length === 0 ? (
            <p className="text-xs text-app-muted text-center py-6">No hay funciones programadas para hoy.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {funciones.map(f => {
                const hora = new Date(f.fechaHora).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: true });
                const sal  = salas.find(s => s.id === f.salaId);
                const libres = (sal ? (sal.capacidad - sal.pasillos.length * sal.filas.length) : 0) - f.butacasOcupadas.length;
                return (
                  <div key={f.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-app-bg border border-app-border">
                    <div className="min-w-0">
                      <p className="font-semibold text-app-text text-sm truncate">{titulo(f)}</p>
                      <p className="text-xs text-app-muted">{hora} · {sala(f)} · <span className="font-semibold text-primary">{f.formato}</span></p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-accent-green">{Math.max(0, libres)} disponibles</p>
                      <Link to={`/empleado/pos?funcion=${f.id}`}
                        className={`text-xs font-semibold text-primary-light hover:underline ${cajaCerrada ? 'opacity-40 pointer-events-none' : ''}`}>
                        Vender →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Botón restablecer datos taquilla */}
      <div className="flex justify-end">
        <Button variante="ghost" tamano="sm" icono={<RotateCcw size={14} />} onClick={handleRestablecer}
          className="text-app-muted text-xs">
          Restablecer datos de taquilla
        </Button>
      </div>
    </div>
  );
}
