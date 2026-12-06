// ============================================================
// Caja — Apertura, movimientos, cierre y reporte imprimible
// ============================================================
import { useEffect, useState } from 'react';
import {
  DollarSign, Plus, Minus, Printer, Download,
  CheckCircle2, AlertTriangle, Clock, ChevronDown, ChevronUp,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  obtenerTurnoActivo, abrirCaja, cerrarCaja,
  registrarMovimiento, obtenerMovimientos,
  resumenVentasTurno, obtenerHistorialTurnos,
} from '../../services/boleteria/cajaService';
import type { TurnoCaja, MovimientoCaja, DesgloseDenominacion } from '../../types/boleteria';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';
import { formatearFechaHora, formatearSoles } from '../../utils/format';

const DENOMINACIONES = [200, 100, 50, 20, 10, 5, 2, 1];

export default function CajaPage() {
  const { usuario } = useAuth();
  const { mostrar } = useToast();
  const sedeId = usuario?.sedeId ?? '';

  const [turno,       setTurno]       = useState<TurnoCaja | null>(null);
  const [movs,        setMovs]        = useState<MovimientoCaja[]>([]);
  const [historial,   setHistorial]   = useState<TurnoCaja[]>([]);
  const [resumen,     setResumen]     = useState({ totalGeneral: 0, totalEfectivo: 0, totalTarjeta: 0, totalBilletera: 0, cantidadBoletos: 0, cantidadAnulaciones: 0 });
  const [cargando,    setCargando]    = useState(true);
  const [histAbierto, setHistAbierto] = useState(false);

  // Modales
  const [modalApertura, setModalApertura] = useState(false);
  const [modalCierre,   setModalCierre]   = useState(false);
  const [modalMovim,    setModalMovim]    = useState<'ingreso' | 'retiro' | null>(null);

  // Apertura
  const [fondo,       setFondo]       = useState(300);
  const [desglose,    setDesglose]    = useState<DesgloseDenominacion[]>(DENOMINACIONES.map(d => ({ denominacion: d, cantidad: 0 })));
  const [abriendo,    setAbriendo]    = useState(false);

  // Cierre
  const [efectivoContado, setEfectivoContado] = useState(0);
  const [desgloseCierre,  setDesgloseCierre]  = useState<DesgloseDenominacion[]>(DENOMINACIONES.map(d => ({ denominacion: d, cantidad: 0 })));
  const [obsCierre,       setObsCierre]       = useState('');
  const [cerrando,        setCerrando]        = useState(false);

  // Movimiento
  const [montoMov,  setMontoMov]  = useState('');
  const [motivoMov, setMotivoMov] = useState('');
  const [guardMov,  setGuardMov]  = useState(false);

  const cargar = async () => {
    if (!usuario) return;
    setCargando(true);
    const t = await obtenerTurnoActivo(usuario.id, sedeId);
    setTurno(t);
    if (t) {
      const m = await obtenerMovimientos(t.id);
      setMovs(m);
      setResumen(resumenVentasTurno(t.id));
    }
    setHistorial((await obtenerHistorialTurnos(usuario.id)).filter(x => x.estado === 'cerrado').slice(0, 5));
    setCargando(false);
  };

  useEffect(() => { cargar(); }, [usuario]);

  const totalDesglose = (d: DesgloseDenominacion[]) => d.reduce((s, x) => s + x.denominacion * x.cantidad, 0);

  const handleApertura = async () => {
    if (!usuario) return;
    setAbriendo(true);
    try {
      const t = await abrirCaja(usuario.id, usuario.nombre, sedeId, fondo);
      setTurno(t);
      setModalApertura(false);
      mostrar('Caja abierta correctamente.', 'exito');
      cargar();
    } catch (e) { mostrar(String(e), 'error'); }
    finally { setAbriendo(false); }
  };

  const handleCierre = async () => {
    if (!turno) return;
    setCerrando(true);
    try {
      const t = await cerrarCaja(turno.id, efectivoContado, obsCierre || 'Sin observaciones.');
      setTurno(t);
      setModalCierre(false);
      mostrar('Caja cerrada. Genera el reporte imprimible.', 'exito');
      cargar();
    } catch (e) { mostrar(String(e), 'error'); }
    finally { setCerrando(false); }
  };

  const handleMovimiento = async () => {
    if (!turno || !usuario || !montoMov || !motivoMov) return;
    setGuardMov(true);
    try {
      await registrarMovimiento(turno.id, usuario.id, modalMovim!, parseFloat(montoMov), motivoMov);
      setModalMovim(null); setMontoMov(''); setMotivoMov('');
      mostrar('Movimiento registrado.', 'exito');
      cargar();
    } catch (e) { mostrar(String(e), 'error'); }
    finally { setGuardMov(false); }
  };

  const exportarCSV = () => {
    if (!turno) return;
    const cab = ['Fecha','Tipo','Método','Monto','Motivo'];
    const filas = movs.map(m => [formatearFechaHora(m.fecha), m.tipo, m.metodoPago ?? '', String(m.monto), m.motivo ?? '']);
    const csv = [cab, ...filas].map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `reporte-caja-${turno.id}.csv`; a.click();
  };

  if (cargando) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;

  const cajaCerrada = !turno || turno.estado === 'cerrado';
  const efectivoEsperado = turno?.efectivoEsperado ?? ((turno?.fondoInicial ?? 0) + resumen.totalEfectivo);
  const diferencia = efectivoContado - efectivoEsperado;

  return (
    <div className="max-w-3xl mx-auto animate-fade-in space-y-4">

      {/* Estado */}
      <div className={`rounded-2xl border p-5 shadow-sm flex flex-wrap items-center justify-between gap-3
        ${cajaCerrada ? 'bg-red-50 border-accent-crimson/30' : 'bg-green-50 border-accent-green/30'}`}>
        <div className="flex items-center gap-3">
          {cajaCerrada
            ? <AlertTriangle size={24} className="text-accent-crimson shrink-0" />
            : <CheckCircle2 size={24} className="text-accent-green shrink-0" />}
          <div>
            <p className={`font-extrabold text-base ${cajaCerrada ? 'text-accent-crimson' : 'text-accent-green'}`}>
              Caja {cajaCerrada ? 'cerrada' : 'abierta'}
            </p>
            {turno && (
              <p className="text-xs text-app-muted">
                Apertura: {formatearFechaHora(turno.fechaApertura)} · Fondo: {formatearSoles(turno.fondoInicial)}
              </p>
            )}
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          {cajaCerrada
            ? <Button variante="primary" icono={<DollarSign size={16} />} onClick={() => setModalApertura(true)}>Abrir caja</Button>
            : <>
                <Button variante="secondary" tamano="sm" icono={<Plus size={15} />} onClick={() => setModalMovim('ingreso')}>Ingreso</Button>
                <Button variante="secondary" tamano="sm" icono={<Minus size={15} />} onClick={() => setModalMovim('retiro')}>Retiro</Button>
                <Button variante="outline"   tamano="sm" icono={<Printer size={15} />} onClick={() => window.print()}>Imprimir</Button>
                <Button variante="danger"    tamano="sm" onClick={() => { setEfectivoContado(efectivoEsperado); setModalCierre(true); }}>Cerrar caja</Button>
              </>
          }
        </div>
      </div>

      {/* Resumen del turno */}
      {turno && (
        <div className="bg-white rounded-2xl border border-app-border shadow-sm p-5" id="reporte-caja">
          <h2 className="font-bold text-app-text text-sm mb-4">Resumen del turno</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs mb-4">
            {[
              ['Total ventas',    formatearSoles(resumen.totalGeneral)],
              ['Efectivo',        formatearSoles(resumen.totalEfectivo)],
              ['Tarjeta',         formatearSoles(resumen.totalTarjeta)],
              ['Billetera dig.',  formatearSoles(resumen.totalBilletera)],
              ['Boletos',         String(resumen.cantidadBoletos)],
              ['Anulaciones',     String(resumen.cantidadAnulaciones)],
            ].map(([lbl, val]) => (
              <div key={lbl} className="bg-app-bg rounded-xl p-3">
                <p className="text-app-muted uppercase tracking-wide mb-0.5" style={{fontSize:'10px'}}>{lbl}</p>
                <p className="font-extrabold text-app-text text-base">{val}</p>
              </div>
            ))}
          </div>
          {turno.estado === 'cerrado' && (
            <div className={`rounded-xl p-3 text-xs font-semibold ${
              (turno.diferencia ?? 0) === 0 ? 'bg-green-50 text-accent-green' :
              Math.abs(turno.diferencia ?? 0) < 5 ? 'bg-orange-50 text-accent-orange' :
              'bg-red-50 text-accent-crimson'}`}>
              Diferencia: {formatearSoles(turno.diferencia ?? 0)}
              {(turno.diferencia ?? 0) > 0 ? ' (sobrante)' : (turno.diferencia ?? 0) < 0 ? ' (faltante)' : ' (cuadre exacto)'}
            </div>
          )}
          <div className="flex gap-2 mt-3 print:hidden">
            <Button variante="secondary" tamano="sm" icono={<Printer size={14} />} onClick={() => window.print()}>Imprimir reporte</Button>
            <Button variante="secondary" tamano="sm" icono={<Download size={14} />} onClick={exportarCSV}>Exportar CSV</Button>
          </div>
        </div>
      )}

      {/* Movimientos */}
      {turno && movs.length > 0 && (
        <div className="bg-white rounded-2xl border border-app-border shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-app-border">
            <h2 className="font-bold text-app-text text-sm flex items-center gap-2">
              <Clock size={15} className="text-primary-light" /> Movimientos del turno
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-app-border bg-app-bg text-app-muted uppercase tracking-wide font-bold">
                  {['Hora','Tipo','Método','Monto','Motivo'].map(h => <th key={h} className="px-4 py-2.5 text-left whitespace-nowrap">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {movs.map(m => (
                  <tr key={m.id} className="border-b border-app-border hover:bg-app-bg">
                    <td className="px-4 py-2.5 whitespace-nowrap text-app-muted">{formatearFechaHora(m.fecha)}</td>
                    <td className="px-4 py-2.5">
                      <span className={`font-semibold capitalize ${m.tipo === 'venta' ? 'text-accent-green' : m.tipo === 'devolucion' ? 'text-accent-crimson' : 'text-app-muted'}`}>
                        {m.tipo}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-app-muted capitalize">{m.metodoPago ?? '—'}</td>
                    <td className="px-4 py-2.5 font-semibold text-app-text">{formatearSoles(m.monto)}</td>
                    <td className="px-4 py-2.5 text-app-muted max-w-[200px] truncate">{m.motivo ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Historial de turnos anteriores */}
      {historial.length > 0 && (
        <div className="bg-white rounded-2xl border border-app-border shadow-sm">
          <button onClick={() => setHistAbierto(v => !v)}
            className="w-full flex items-center justify-between px-5 py-4 min-h-[52px]">
            <h2 className="font-bold text-app-text text-sm">Historial de turnos anteriores ({historial.length})</h2>
            {histAbierto ? <ChevronUp size={16} className="text-app-muted" /> : <ChevronDown size={16} className="text-app-muted" />}
          </button>
          {histAbierto && (
            <div className="border-t border-app-border p-4 space-y-2">
              {historial.map(t => (
                <div key={t.id} className="flex flex-wrap justify-between items-center gap-2 p-3 bg-app-bg rounded-xl text-xs">
                  <div>
                    <p className="font-semibold text-app-text">{formatearFechaHora(t.fechaApertura)}</p>
                    <p className="text-app-muted">Fondo: {formatearSoles(t.fondoInicial)} · Diferencia: <span className={t.diferencia === 0 ? 'text-accent-green' : 'text-accent-crimson'}>{formatearSoles(t.diferencia ?? 0)}</span></p>
                  </div>
                  <span className="text-xs bg-gray-100 text-app-muted px-2 py-0.5 rounded-full font-semibold">Cerrado</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Modal apertura ──────────────────────────────── */}
      <Modal abierto={modalApertura} onCerrar={() => setModalApertura(false)} titulo="Apertura de caja" tamano="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-app-text mb-1.5">Fondo inicial (S/) <span className="text-accent-crimson">*</span></label>
            <input type="number" min="0" step="0.01" value={fondo}
              onChange={e => setFondo(parseFloat(e.target.value) || 0)}
              className="w-full border-2 border-app-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary min-h-[44px]" />
          </div>
          <div>
            <p className="text-xs font-bold text-app-muted uppercase tracking-wide mb-2">Desglose por denominaciones (opcional)</p>
            <div className="grid grid-cols-2 gap-2">
              {desglose.map((d, i) => (
                <div key={d.denominacion} className="flex items-center gap-2 bg-app-bg rounded-xl px-3 py-2">
                  <span className="text-xs font-semibold text-app-text w-16 shrink-0">S/ {d.denominacion}</span>
                  <input type="number" min="0" value={d.cantidad}
                    onChange={e => {
                      const nd = [...desglose];
                      nd[i] = { ...d, cantidad: parseInt(e.target.value) || 0 };
                      setDesglose(nd);
                      setFondo(totalDesglose(nd));
                    }}
                    className="w-full border border-app-border rounded-lg px-2 py-1.5 text-xs text-center focus:outline-none focus:border-primary" />
                </div>
              ))}
            </div>
            {totalDesglose(desglose) > 0 && (
              <p className="text-xs text-app-muted mt-2">Total desglose: <strong className="text-app-text">{formatearSoles(totalDesglose(desglose))}</strong></p>
            )}
          </div>
          <div className="flex gap-3 justify-end pt-1">
            <Button variante="ghost" tamano="sm" onClick={() => setModalApertura(false)}>Cancelar</Button>
            <Button variante="primary" tamano="sm" icono={<DollarSign size={15} />} cargando={abriendo} onClick={handleApertura}>
              Abrir caja con {formatearSoles(fondo)}
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Modal cierre ───────────────────────────────── */}
      <Modal abierto={modalCierre} onCerrar={() => setModalCierre(false)} titulo="Cierre de caja" tamano="md">
        <div className="space-y-4">
          <div className="bg-primary/5 border border-primary/10 rounded-xl p-3 text-xs space-y-1">
            <div className="flex justify-between"><span>Fondo inicial:</span><strong>{formatearSoles(turno?.fondoInicial ?? 0)}</strong></div>
            <div className="flex justify-between"><span>Ventas efectivo:</span><strong>{formatearSoles(resumen.totalEfectivo)}</strong></div>
            <div className="flex justify-between font-bold border-t border-app-border pt-1 mt-1">
              <span>Efectivo esperado:</span><span>{formatearSoles(efectivoEsperado)}</span>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold text-app-muted uppercase tracking-wide mb-2">Desglose del conteo de efectivo</p>
            <div className="grid grid-cols-2 gap-2">
              {desgloseCierre.map((d, i) => (
                <div key={d.denominacion} className="flex items-center gap-2 bg-app-bg rounded-xl px-3 py-2">
                  <span className="text-xs font-semibold w-16 shrink-0 text-app-text">S/ {d.denominacion}</span>
                  <input type="number" min="0" value={d.cantidad}
                    onChange={e => {
                      const nd = [...desgloseCierre];
                      nd[i] = { ...d, cantidad: parseInt(e.target.value) || 0 };
                      setDesgloseCierre(nd);
                      setEfectivoContado(totalDesglose(nd));
                    }}
                    className="w-full border border-app-border rounded-lg px-2 py-1.5 text-xs text-center focus:outline-none focus:border-primary" />
                </div>
              ))}
            </div>
            <p className="text-sm font-bold mt-2">Contado: <strong className="text-primary">{formatearSoles(efectivoContado)}</strong></p>
          </div>
          {/* Semáforo diferencia */}
          <div className={`rounded-xl p-3 text-sm font-bold flex items-center gap-2
            ${diferencia === 0 ? 'bg-green-50 text-accent-green' :
              Math.abs(diferencia) < 5 ? 'bg-orange-50 text-accent-orange' :
              'bg-red-50 text-accent-crimson'}`}>
            {diferencia === 0 ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
            Diferencia: {formatearSoles(diferencia)}
            {diferencia > 0 ? ' (sobrante)' : diferencia < 0 ? ' (faltante)' : ' — cuadre exacto'}
          </div>
          <div>
            <label className="block text-sm font-semibold text-app-text mb-1.5">
              Observación {diferencia !== 0 ? <span className="text-accent-crimson">*</span> : '(opcional)'}
            </label>
            <textarea value={obsCierre} onChange={e => setObsCierre(e.target.value)} rows={2}
              placeholder="Motivo de la diferencia, incidencias del turno…"
              className="w-full border-2 border-app-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary resize-none" />
          </div>
          <div className="flex gap-3 justify-end">
            <Button variante="ghost" tamano="sm" onClick={() => setModalCierre(false)}>Cancelar</Button>
            <Button variante="danger" tamano="sm" cargando={cerrando}
              disabled={diferencia !== 0 && !obsCierre.trim()}
              onClick={handleCierre}>
              Confirmar cierre
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Modal ingreso / retiro ──────────────────────── */}
      <Modal abierto={!!modalMovim} onCerrar={() => setModalMovim(null)}
        titulo={modalMovim === 'ingreso' ? 'Registrar ingreso' : 'Registrar retiro'} tamano="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-app-text mb-1.5">Monto (S/) <span className="text-accent-crimson">*</span></label>
            <input type="number" min="0.01" step="0.01" value={montoMov}
              onChange={e => setMontoMov(e.target.value)}
              className="w-full border-2 border-app-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary min-h-[44px]" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-app-text mb-1.5">Motivo <span className="text-accent-crimson">*</span></label>
            <input type="text" value={motivoMov} onChange={e => setMotivoMov(e.target.value)}
              placeholder="Ej: Pago de proveedores, ingreso de fondo adicional…"
              className="w-full border-2 border-app-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary min-h-[44px]" />
          </div>
          <div className="flex gap-3 justify-end">
            <Button variante="ghost" tamano="sm" onClick={() => setModalMovim(null)}>Cancelar</Button>
            <Button variante="primary" tamano="sm" cargando={guardMov}
              disabled={!montoMov || !motivoMov.trim()}
              onClick={handleMovimiento}>
              Registrar {modalMovim}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Estilos de impresión */}
      <style>{`
        @media print {
          body > *:not(#reporte-caja) { display: none !important; }
          #reporte-caja { display: block !important; }
        }
      `}</style>
    </div>
  );
}
