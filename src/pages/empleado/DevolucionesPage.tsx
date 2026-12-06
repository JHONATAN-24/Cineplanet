// ============================================================
// Cambios y devoluciones — requiere PIN de supervisor
// ============================================================
import { useState } from 'react';
import { Search, AlertTriangle, CheckCircle2, KeyRound, RotateCcw, Printer, Banknote } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { anularVenta, validarPinSupervisor } from '../../services/boleteria/anulacionService';
import { obtenerVentaPorComprobante } from '../../services/boleteria/ventaService';
import { obtenerTurnoActivo, registrarMovimiento } from '../../services/boleteria/cajaService';
import { leerLS, BKEYS } from '../../services/storageBoleteria';
import { leerLS as leerLSMain, escribirLS } from '../../services/storageService';
import type { Venta, MotivoAnulacion, MetodoPago, Funcion, PeliculaBoleteria, Sala } from '../../types/boleteria';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { formatearFechaHora, formatearSoles } from '../../utils/format';

const KEY_DEV = 'cp_devoluciones_autorizadas';

interface DevolucionAutorizada {
  id: string; codigo: string; reclamoId: string; monto: number;
  metodoPago: string; motivo: string;
  autorizadoPor: string; autorizadoId: string;
  fecha: string; estado: 'pendiente' | 'ejecutada';
}

const MOTIVOS: { valor: MotivoAnulacion; label: string }[] = [
  { valor: 'inconveniente_tecnico', label: 'Inconveniente técnico' },
  { valor: 'error_de_venta',        label: 'Error de venta' },
  { valor: 'funcion_cancelada',     label: 'Función cancelada' },
  { valor: 'solicitud_cliente',     label: 'Solicitud del cliente autorizada' },
  { valor: 'otro',                  label: 'Otro' },
];

export default function DevolucionesPage() {
  const { usuario } = useAuth();
  const { mostrar } = useToast();
  const sedeId = usuario?.sedeId ?? '';

  // Búsqueda de venta
  const [serie,       setSerie]       = useState('B001');
  const [correlat,    setCorrelat]    = useState('');
  const [buscando,    setBuscando]    = useState(false);
  const [venta,       setVenta]       = useState<Venta | null>(null);
  const [errBusq,     setErrBusq]     = useState('');

  // Formulario de anulación
  const [modalAnu,    setModalAnu]    = useState(false);
  const [pin,         setPin]         = useState('');
  const [pinErr,      setPinErr]      = useState('');
  const [motivo,      setMotivo]      = useState<MotivoAnulacion>('error_de_venta');
  const [observacion, setObservacion] = useState('');
  const [metDevol,    setMetDevol]    = useState<MetodoPago>('efectivo');
  const [anulando,    setAnulando]    = useState(false);
  const [exito,       setExito]       = useState(false);

  // ── Devolución por código de reclamo ──────────────────────
  const [codigoInput,   setCodigoInput]   = useState('');
  const [errCodigo,     setErrCodigo]     = useState('');
  const [devEncontrada, setDevEncontrada] = useState<DevolucionAutorizada | null>(null);
  const [ejecutandoDev, setEjecutandoDev] = useState(false);

  const handleBuscarCodigo = () => {
    const codigo = codigoInput.trim();
    if (!codigo) return;
    const todas = leerLSMain<DevolucionAutorizada[]>(KEY_DEV) ?? [];
    const encontrada = todas.find(d => d.codigo === codigo && d.estado === 'pendiente');
    if (!encontrada) {
      setErrCodigo('Código no encontrado o ya fue ejecutado.');
      setDevEncontrada(null);
    } else {
      setDevEncontrada(encontrada);
      setErrCodigo('');
    }
  };

  const handleEjecutarDevolucion = async () => {
    if (!devEncontrada || !usuario) return;
    const turno = await obtenerTurnoActivo(usuario.id, sedeId);
    if (!turno) { mostrar('Debes tener la caja abierta para ejecutar una devolución.', 'advertencia'); return; }
    setEjecutandoDev(true);
    try {
      await registrarMovimiento(
        turno.id, usuario.id, 'retiro', devEncontrada.monto,
        `Devolución cod.${devEncontrada.codigo} — Reclamo ${devEncontrada.reclamoId}: ${devEncontrada.motivo}`
      );
      const todas = leerLSMain<DevolucionAutorizada[]>(KEY_DEV) ?? [];
      escribirLS(KEY_DEV, todas.map(d =>
        d.id === devEncontrada.id ? { ...d, estado: 'ejecutada' as const } : d
      ));
      setDevEncontrada(null);
      setCodigoInput('');
      mostrar(`Devolución de ${formatearSoles(devEncontrada.monto)} ejecutada y registrada en caja.`, 'exito');
    } catch (e) { mostrar(String(e), 'error'); }
    finally { setEjecutandoDev(false); }
  };

  const funciones  = leerLS<Funcion[]>(BKEYS.funciones) ?? [];
  const peliculas  = leerLS<PeliculaBoleteria[]>(BKEYS.peliculas) ?? [];
  const salas      = leerLS<Sala[]>(BKEYS.salas) ?? [];

  const infoFuncion = (funcionId: string) => {
    const f = funciones.find(x => x.id === funcionId);
    if (!f) return null;
    return {
      pel:    peliculas.find(p => p.id === f.peliculaId)?.titulo ?? '—',
      sala:   salas.find(s => s.id === f.salaId)?.nombre ?? '—',
      hora:   new Date(f.fechaHora).toLocaleString('es-PE', { weekday:'short', day:'numeric', month:'short', hour:'2-digit', minute:'2-digit', hour12:true }),
      formato: f.formato,
    };
  };

  const handleBuscar = async () => {
    if (!correlat.trim()) return;
    setBuscando(true); setVenta(null); setErrBusq(''); setExito(false);
    const v = await obtenerVentaPorComprobante(serie, parseInt(correlat));
    if (!v) { setErrBusq(`No se encontró el comprobante ${serie}-${correlat.padStart(6,'0')}.`); }
    else if (v.sedeId !== sedeId) { setErrBusq('Este comprobante pertenece a otra sede.'); }
    else { setVenta(v); }
    setBuscando(false);
  };

  const handleAbrirModal = () => {
    if (!venta) return;
    if (venta.estado === 'anulada') { mostrar('Esta venta ya fue anulada.', 'advertencia'); return; }
    setPin(''); setPinErr(''); setObservacion(''); setMotivo('error_de_venta');
    setModalAnu(true);
  };

  const handleAnular = async () => {
    if (!venta || !usuario) return;
    // Validar PIN antes de enviar al servidor
    if (!validarPinSupervisor(sedeId, pin)) {
      setPinErr('PIN incorrecto. Solicita autorización al supervisor.');
      return;
    }
    if (!observacion.trim()) { setPinErr('La observación es obligatoria.'); return; }

    setAnulando(true);
    try {
      const t = await obtenerTurnoActivo(usuario.id, sedeId);
      if (!t) { mostrar('Debes tener la caja abierta para anular.', 'error'); setAnulando(false); return; }

      await anularVenta({
        ventaId:            venta.id,
        turnoId:            t.id,
        sedeId,
        empleadoId:         usuario.id,
        empleadoNombre:     usuario.nombre,
        supervisorPin:      pin,
        motivo,
        observacion,
        metodoPagoDevolucion: metDevol,
      });

      setModalAnu(false);
      setExito(true);
      setVenta(v => v ? { ...v, estado: 'anulada' } : v);
      mostrar('Venta anulada. Las butacas fueron liberadas y se registró el movimiento de devolución.', 'exito');
    } catch (e) { mostrar(String(e), 'error'); }
    finally { setAnulando(false); }
  };

  const info = venta ? infoFuncion(venta.funcionId) : null;

  return (
    <div className="max-w-2xl mx-auto animate-fade-in space-y-5">
      {/* Aviso sobre autorización */}
      <div className="bg-amber-50 border border-accent-yellow/40 rounded-xl p-3 flex items-start gap-2 text-xs text-primary-dark">
        <KeyRound size={15} className="shrink-0 mt-0.5" />
        <p>Toda anulación o cambio requiere el <strong>PIN de autorización del supervisor</strong> de tu sede. PIN demo: <strong>1234</strong>.</p>
      </div>

      {/* ── Devolución por código de reclamo ────────────── */}
      <div className="bg-white rounded-2xl border border-app-border shadow-sm p-5">
        <h2 className="font-bold text-app-text text-sm mb-1 flex items-center gap-2">
          <Banknote size={16} className="text-accent-orange" />
          Ejecutar devolución autorizada por reclamo
        </h2>
        <p className="text-xs text-app-muted mb-4">
          El responsable de sede genera un código de 6 dígitos al autorizar una devolución. Ingrésalo aquí para ejecutarla.
        </p>

        <div className="flex gap-2 mb-3">
          <input
            value={codigoInput}
            onChange={(e) => {
              setCodigoInput(e.target.value.replace(/\D/g,'').slice(0,6));
              setErrCodigo('');
              setDevEncontrada(null);
            }}
            onKeyDown={(e) => e.key === 'Enter' && handleBuscarCodigo()}
            placeholder="Código de 6 dígitos"
            maxLength={6}
            className="flex-1 border-2 border-app-border rounded-xl px-4 py-2.5 text-xl font-mono font-bold text-center tracking-widest focus:outline-none focus:border-primary min-h-[44px]"
          />
          <Button
            variante="secondary" tamano="sm"
            icono={<Search size={15} />}
            disabled={codigoInput.length !== 6}
            onClick={handleBuscarCodigo}
          >
            Verificar
          </Button>
        </div>

        {errCodigo && (
          <div className="flex items-center gap-2 text-xs text-accent-crimson bg-red-50 border border-accent-crimson/20 rounded-xl p-3 mb-3">
            <AlertTriangle size={14} className="shrink-0" /> {errCodigo}
          </div>
        )}

        {devEncontrada && (
          <div className="bg-amber-50 border border-accent-yellow/40 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-accent-green" />
              <p className="text-xs font-bold text-app-text">Código válido — Devolución autorizada</p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {([
                ['N° Reclamo',  devEncontrada.reclamoId],
                ['Monto',       formatearSoles(devEncontrada.monto)],
                ['Método',      devEncontrada.metodoPago],
                ['Autorizado por', devEncontrada.autorizadoPor],
                ['Fecha',       formatearFechaHora(devEncontrada.fecha)],
              ] as [string,string][]).map(([lbl, val]) => (
                <div key={lbl} className="bg-white rounded-lg p-2.5 border border-app-border">
                  <p className="text-app-muted uppercase tracking-wide mb-0.5" style={{fontSize:'9px'}}>{lbl}</p>
                  <p className="font-semibold text-app-text capitalize">{val}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-app-muted leading-relaxed border-t border-app-border pt-2">
              <strong>Motivo:</strong> {devEncontrada.motivo}
            </p>
            <Button
              variante="primary" fullWidth
              icono={<Banknote size={15} />}
              cargando={ejecutandoDev}
              onClick={handleEjecutarDevolucion}
            >
              Entregar devolución de {formatearSoles(devEncontrada.monto)} al cliente
            </Button>
          </div>
        )}
      </div>

      {/* Búsqueda de comprobante */}
      <div className="bg-white rounded-2xl border border-app-border shadow-sm p-5">
        <h2 className="font-bold text-app-text text-sm mb-4 flex items-center gap-2">
          <Search size={16} className="text-primary" /> Buscar comprobante
        </h2>
        <div className="flex gap-2 items-end flex-wrap">
          <div>
            <label className="block text-xs font-semibold text-app-muted mb-1">Serie</label>
            <input value={serie} onChange={e => setSerie(e.target.value.toUpperCase())}
              className="w-20 border-2 border-app-border rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:border-primary min-h-[44px] text-center" />
          </div>
          <span className="text-app-muted font-bold text-lg pb-1">-</span>
          <div className="flex-1">
            <label className="block text-xs font-semibold text-app-muted mb-1">N° correlativo</label>
            <input value={correlat} onChange={e => setCorrelat(e.target.value.replace(/\D/g,''))}
              onKeyDown={e => e.key === 'Enter' && handleBuscar()}
              placeholder="000001"
              className="w-full border-2 border-app-border rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:border-primary min-h-[44px]" />
          </div>
          <Button variante="primary" tamano="sm" icono={<Search size={15} />} cargando={buscando} onClick={handleBuscar}>
            Buscar
          </Button>
        </div>
        {errBusq && (
          <div className="mt-3 flex items-center gap-2 text-xs text-accent-crimson bg-red-50 border border-accent-crimson/20 rounded-xl p-3">
            <AlertTriangle size={14} className="shrink-0" /> {errBusq}
          </div>
        )}
      </div>

      {/* Resultado: detalle de la venta */}
      {venta && (
        <div className="bg-white rounded-2xl border border-app-border shadow-sm p-5" id="detalle-venta-print">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <p className="font-mono font-bold text-primary text-sm">{venta.comprobante?.serie}-{String(venta.comprobante?.correlativo).padStart(6,'0')}</p>
              <p className="text-xs text-app-muted">{formatearFechaHora(venta.fecha)}</p>
            </div>
            <span className={`text-xs font-bold px-3 py-1.5 rounded-full ${venta.estado === 'anulada' ? 'bg-red-100 text-accent-crimson' : 'bg-green-100 text-accent-green'}`}>
              {venta.estado === 'anulada' ? 'Anulada' : 'Activa'}
            </span>
          </div>

          {info && (
            <div className="bg-app-bg rounded-xl p-3 mb-4 text-xs space-y-1">
              <p className="font-bold text-app-text">{info.pel}</p>
              <p className="text-app-muted">{info.hora} · {info.sala} · {info.formato}</p>
            </div>
          )}

          {/* Butacas y precios */}
          <div className="mb-4">
            {venta.detalles.map(d => (
              <div key={d.id} className="flex justify-between items-center py-2 border-b border-app-border text-sm">
                <div>
                  <span className="font-bold text-primary">{d.butacaId}</span>
                  <span className="text-app-muted ml-2">{d.tipoEntrada}</span>
                </div>
                <span className="font-semibold">{formatearSoles(d.precio)}</span>
              </div>
            ))}
            <div className="flex justify-between font-extrabold text-base pt-2">
              <span>Total</span><span className="text-primary">{formatearSoles(venta.total)}</span>
            </div>
          </div>

          {/* Pago original */}
          <div className="text-xs text-app-muted mb-4">
            {venta.pagos.map((p, i) => (
              <span key={i} className="mr-3 capitalize">{p.metodo}: {formatearSoles(p.monto)}</span>
            ))}
          </div>

          {/* Acciones */}
          {venta.estado !== 'anulada' && !exito ? (
            <Button variante="danger" fullWidth icono={<RotateCcw size={16} />} onClick={handleAbrirModal}>
              Iniciar anulación (requiere PIN del supervisor)
            </Button>
          ) : (
            <div className="flex items-center gap-2 text-xs text-accent-green font-semibold bg-green-50 border border-accent-green/20 rounded-xl p-3">
              <CheckCircle2 size={15} />
              Venta anulada. Butacas liberadas y devolución registrada en caja.
            </div>
          )}
          <Button variante="ghost" tamano="sm" icono={<Printer size={14} />} className="mt-2" onClick={() => window.print()}>
            Imprimir detalle
          </Button>
        </div>
      )}

      {/* Modal de autorización */}
      <Modal abierto={modalAnu} onCerrar={() => setModalAnu(false)} titulo="Autorización del supervisor" tamano="sm">
        <div className="space-y-4">
          <div className="bg-red-50 border border-accent-crimson/20 rounded-xl p-3 flex items-start gap-2 text-xs">
            <AlertTriangle size={15} className="text-accent-crimson shrink-0 mt-0.5" />
            <p className="text-accent-crimson">Esta acción <strong>no se puede deshacer</strong>. Se anulará la venta, se liberarán las butacas y se registrará una devolución de <strong>{formatearSoles(venta?.total ?? 0)}</strong> en la caja.</p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-app-text mb-1.5">PIN del supervisor <span className="text-accent-crimson">*</span></label>
            <input type="password" value={pin} onChange={e => { setPin(e.target.value); setPinErr(''); }}
              placeholder="••••" maxLength={6}
              className="w-full border-2 border-app-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary min-h-[44px] text-center text-xl tracking-widest" />
            {pinErr && <p className="text-xs text-accent-crimson mt-1 font-semibold">{pinErr}</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-app-text mb-1.5">Motivo <span className="text-accent-crimson">*</span></label>
            <select value={motivo} onChange={e => setMotivo(e.target.value as MotivoAnulacion)}
              className="w-full border-2 border-app-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary bg-white min-h-[44px]">
              {MOTIVOS.map(m => <option key={m.valor} value={m.valor}>{m.label}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-app-text mb-1.5">Observación <span className="text-accent-crimson">*</span></label>
            <textarea value={observacion} onChange={e => setObservacion(e.target.value)} rows={3}
              placeholder="Describe brevemente la razón de la anulación…"
              className="w-full border-2 border-app-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary resize-none" />
          </div>

          <div>
            <label className="block text-sm font-semibold text-app-text mb-1.5">Método de devolución</label>
            <div className="flex gap-2 flex-wrap">
              {(['efectivo','tarjeta','billetera'] as MetodoPago[]).map(m => (
                <label key={m} className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 cursor-pointer text-xs font-semibold capitalize transition-all min-h-[44px]
                  ${metDevol === m ? 'border-primary bg-primary/5 text-primary' : 'border-app-border text-app-muted'}`}>
                  <input type="radio" name="metDev" value={m} checked={metDevol === m} onChange={() => setMetDevol(m)} className="accent-primary" />
                  {m === 'billetera' ? 'Billetera' : m}
                </label>
              ))}
            </div>
          </div>

          <div className="flex gap-3 justify-end flex-wrap pt-1">
            <Button variante="ghost" tamano="sm" onClick={() => setModalAnu(false)}>Cancelar</Button>
            <Button variante="danger" tamano="sm" cargando={anulando}
              disabled={!pin || !observacion.trim()}
              icono={<RotateCcw size={15} />} onClick={handleAnular}>
              Confirmar anulación
            </Button>
          </div>
        </div>
      </Modal>

      <style>{`@media print { body > *:not(#detalle-venta-print){display:none!important} #detalle-venta-print{display:block!important} }`}</style>
    </div>
  );
}
