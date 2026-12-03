// ============================================================
// Punto de Venta (POS) — Stepper de 5 pasos
// 1) Función  2) Butacas  3) Tarifas+Promo  4) Pago  5) Emisión
// ============================================================
import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  CheckCircle2, ChevronRight, ChevronLeft,
  Clock, AlertTriangle, Send, Printer, QrCode as QrIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  listarFuncionesPorSede, obtenerFuncion,
  obtenerButacasOcupadasSync, listarSalas,
  listarPeliculas,
} from '../../services/boleteria/peliculaService';
import {
  bloquearButacas, liberarBloqueosDeSesion,
  tiempoRestanteBloqueo,
} from '../../services/boleteria/butacaService';
import { listarTarifas } from '../../services/boleteria/peliculaService';
import { validarCodigo, buscarSocio, canjearPuntos, consumirPromo } from '../../services/boleteria/promoService';
import { crearVenta, procesarPago } from '../../services/boleteria/ventaService';
import { obtenerTurnoActivo } from '../../services/boleteria/cajaService';
import type {
  Funcion, PeliculaBoleteria, Sala, Tarifa,
  TipoEntrada, MetodoPago, Venta,
} from '../../types/boleteria';
import Button from '../../components/ui/Button';
import MapaSala from '../../components/boleteria/MapaSala';
import QRCodeSVG from '../../components/boleteria/QRCodeSVG';
import Spinner from '../../components/ui/Spinner';
import { formatearSoles } from '../../utils/format';

const PASOS = ['Función', 'Butacas', 'Tarifas', 'Pago', 'Emisión'];
const SESION_ID = `ses-${Date.now()}`;
const LIMITE_BUTACAS = 10;

type ButacaAsignada = { butacaId: string; tipoEntrada: TipoEntrada; precio: number };

export default function PosPage() {
  const { usuario } = useAuth();
  const { mostrar } = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const sedeId = usuario?.sedeId ?? '';

  const [paso,       setPaso]       = useState(0);
  const [cargando,   setCargando]   = useState(true);
  const [procesando, setProcesando] = useState(false);

  // Paso 1 — función
  const [funciones,   setFunciones]   = useState<Funcion[]>([]);
  const [peliculas,   setPeliculas]   = useState<PeliculaBoleteria[]>([]);
  const [salas,       setSalas]       = useState<Sala[]>([]);
  const [funSelec,    setFunSelec]    = useState<Funcion | null>(null);
  const [salaFun,     setSalaFun]     = useState<Sala | null>(null);

  // Paso 2 — butacas
  const [butSelec,    setButSelec]    = useState<string[]>([]);
  const [butOcupadas, setButOcupadas] = useState<string[]>([]);
  const [countdown,   setCountdown]   = useState(0);

  // Paso 3 — tarifas y promo
  const [tarifas,     setTarifas]     = useState<Tarifa[]>([]);
  const [asignadas,   setAsignadas]   = useState<ButacaAsignada[]>([]);
  const [codigoProm,  setCodigoProm]  = useState('');
  const [promoMsg,    setPromoMsg]    = useState('');
  const [promoValida, setPromoValida] = useState(false);
  const [descuento,   setDescuento]   = useState(0);
  const [promoId,     setPromoId]     = useState('');
  const [dniSocio,    setDniSocio]    = useState('');
  const [socioMsg,    setSocioMsg]    = useState('');
  const [puntosCanje, setPuntosCanje] = useState(0);
  const [descPuntos,  setDescPuntos]  = useState(0);
  const [dniCliente,  setDniCliente]  = useState('');
  const [nomCliente,  setNomCliente]  = useState('');

  // Paso 4 — pago
  const [metodoPago,   setMetodoPago]   = useState<MetodoPago>('efectivo');
  const [montoRecib,   setMontoRecib]   = useState('');
  const [ultimos4,     setUltimos4]     = useState('');
  const [numOpTarj,    setNumOpTarj]    = useState('');
  const [tipoTarjeta,  setTipoTarjeta]  = useState<'debito'|'credito'>('debito');
  const [tipoWallet,   setTipoWallet]   = useState<'Yape'|'Plin'>('Yape');
  const [codWallet,    setCodWallet]    = useState('');
  const [pagoMixto,    setPagoMixto]    = useState(false);
  const [montoEfecMix, setMontoEfecMix] = useState('');

  // Paso 5 — venta emitida
  const [ventaFinal, setVentaFinal] = useState<Venta | null>(null);

  const subtotal = asignadas.reduce((s, a) => s + a.precio, 0);
  const descTotal = descuento + descPuntos;
  const total     = Math.max(0, subtotal - descTotal);
  const vuelto    = metodoPago === 'efectivo' ? Math.max(0, parseFloat(montoRecib || '0') - total) : 0;

  // ── Carga inicial ──────────────────────────────────────────
  useEffect(() => {
    (async () => {
      setCargando(true);
      const [funs, pels, sala, tar] = await Promise.all([
        listarFuncionesPorSede(sedeId),
        listarPeliculas(sedeId),
        listarSalas(sedeId),
        listarTarifas(sedeId),
      ]);
      setFunciones(funs); setPeliculas(pels); setSalas(sala); setTarifas(tar);

      // Si viene con ?funcion=xxx, pre-selecciona
      const fid = params.get('funcion');
      if (fid) {
        const f = funs.find(x => x.id === fid);
        if (f) { seleccionarFuncion(f, sala); setPaso(1); }
      }
      setCargando(false);
    })();
  }, [sedeId]);

  // ── Countdown de bloqueo ───────────────────────────────────
  useEffect(() => {
    if (paso !== 1 || !funSelec) return;
    const id = setInterval(() => {
      const t = tiempoRestanteBloqueo(funSelec.id, SESION_ID);
      setCountdown(t);
      if (t === 0 && butSelec.length > 0) {
        setButSelec([]);
        mostrar('El tiempo de reserva venció. Las butacas fueron liberadas.', 'advertencia');
      }
    }, 1000);
    return () => clearInterval(id);
  }, [paso, funSelec, butSelec]);

  const seleccionarFuncion = (f: Funcion, salaList: Sala[]) => {
    setFunSelec(f);
    const s = salaList.find(x => x.id === f.salaId) ?? null;
    setSalaFun(s);
    setButOcupadas(obtenerButacasOcupadasSync(f.id));
  };

  const handleToggleButaca = useCallback((id: string) => {
    if (!funSelec) return;
    setButSelec(prev => {
      let next: string[];
      if (prev.includes(id)) {
        next = prev.filter(b => b !== id);
      } else {
        if (prev.length >= LIMITE_BUTACAS) { mostrar(`Máximo ${LIMITE_BUTACAS} butacas por venta.`, 'advertencia'); return prev; }
        next = [...prev, id];
      }
      bloquearButacas(funSelec.id, next, SESION_ID);
      return next;
    });
  }, [funSelec]);

  // Al avanzar de paso 2 → 3, inicializar asignaciones
  const avanzar = () => {
    if (paso === 1 && butSelec.length === 0) { mostrar('Selecciona al menos una butaca.', 'advertencia'); return; }
    if (paso === 1) {
      const tarGeneral = tarifas.find(t => t.tipoEntrada === 'General' && t.formato === funSelec?.formato);
      setAsignadas(butSelec.map(b => ({ butacaId: b, tipoEntrada: 'General', precio: tarGeneral?.precio ?? 22 })));
    }
    if (paso === 3) { handlePago(); return; }
    setPaso(p => Math.min(PASOS.length - 1, p + 1));
  };

  const retroceder = () => {
    if (paso === 0) { navigate('/empleado'); return; }
    if (paso === 1 && funSelec) liberarBloqueosDeSesion(funSelec.id, SESION_ID);
    setPaso(p => Math.max(0, p - 1));
  };

  const handleValidarPromo = async () => {
    if (!codigoProm.trim()) return;
    const r = await validarCodigo(codigoProm.trim(), subtotal);
    setPromoMsg(r.mensaje);
    setPromoValida(r.valido);
    if (r.valido && r.promocion) {
      setDescuento(r.descuento);
      setPromoId(r.promocion.id);
    } else {
      setDescuento(0); setPromoId('');
    }
  };

  const handleBuscarSocio = async () => {
    const s = await buscarSocio(dniSocio.trim());
    if (!s) { setSocioMsg('Socio no encontrado con ese DNI.'); return; }
    setSocioMsg(`${s.nombre} · ${s.puntosDisponibles} puntos (S/ ${(s.puntosDisponibles * s.valorPunto).toFixed(2)} máx.)`);
  };

  const handlePago = async () => {
    if (!usuario || !funSelec) return;

    // Validar monto efectivo
    if (metodoPago === 'efectivo' && !pagoMixto) {
      const monto = parseFloat(montoRecib);
      if (!montoRecib || isNaN(monto) || monto < total) {
        mostrar(`El monto recibido debe ser al menos ${formatearSoles(total)}.`, 'error');
        return;
      }
    }

    // Validar monto efectivo en pago mixto
    if (pagoMixto) {
      const mEfec = parseFloat(montoEfecMix);
      if (!montoEfecMix || isNaN(mEfec) || mEfec <= 0) {
        mostrar('Ingresa el monto en efectivo para el pago mixto.', 'error');
        return;
      }
      if (mEfec >= total) {
        mostrar('El monto en efectivo no puede cubrir el total solo; desactiva el pago mixto.', 'error');
        return;
      }
    }

    // Validar datos de tarjeta
    if (metodoPago === 'tarjeta' && !pagoMixto) {
      if (ultimos4.length !== 4) { mostrar('Ingresa los últimos 4 dígitos de la tarjeta.', 'error'); return; }
      if (!numOpTarj.trim())     { mostrar('Ingresa el número de operación del POS.', 'error'); return; }
    }

    // Validar código de billetera
    if (metodoPago === 'billetera' && !pagoMixto) {
      if (!codWallet.trim()) { mostrar('Ingresa el código de operación de la billetera.', 'error'); return; }
    }

    setProcesando(true);
    try {
      // Verificar caja
      const turno = await obtenerTurnoActivo(usuario.id, sedeId);
      if (!turno) { mostrar('Debes abrir la caja antes de vender.', 'error'); setProcesando(false); return; }

      // Pago mixto o simple
      const pagos: Parameters<typeof crearVenta>[0]['pagos'] = [];
      if (pagoMixto && montoEfecMix) {
        const mEfec = parseFloat(montoEfecMix);
        const mOtro = total - mEfec;
        pagos.push({ metodo: 'efectivo', monto: mEfec, montoRecibido: parseFloat(montoRecib), vuelto, aprobado: true });
        const r = await procesarPago(metodoPago, mOtro);
        if (!r.aprobado) { mostrar(r.mensaje, 'error'); setProcesando(false); return; }
        pagos.push({ metodo: metodoPago, monto: mOtro, aprobado: true, ...(metodoPago === 'tarjeta' ? { ultimos4, numOperacion: numOpTarj, tipoTarjeta } : { tipoWallet, codigoOperacion: codWallet }) });
      } else {
        const r = await procesarPago(metodoPago, total);
        if (!r.aprobado) { mostrar(r.mensaje, 'error'); setProcesando(false); return; }
        pagos.push({
          metodo: metodoPago, monto: total, aprobado: true,
          ...(metodoPago === 'efectivo' ? { montoRecibido: parseFloat(montoRecib), vuelto } : {}),
          ...(metodoPago === 'tarjeta'  ? { ultimos4, numOperacion: numOpTarj, tipoTarjeta } : {}),
          ...(metodoPago === 'billetera' ? { tipoWallet, codigoOperacion: codWallet } : {}),
        });
      }

      // Canjear promo
      if (promoId) consumirPromo(promoId);

      // Crear venta
      const venta = await crearVenta({
        turnoId: turno.id, sedeId, empleadoId: usuario.id,
        funcionId: funSelec.id, sesionId: SESION_ID,
        butacas: asignadas,
        pagos,
        descuento: descTotal,
        promocionAplicada: codigoProm || undefined,
        dniCliente: dniCliente || undefined,
        nombreCliente: nomCliente || undefined,
      });

      setVentaFinal(venta);
      setPaso(4);
      mostrar('Venta completada. Emite el comprobante.', 'exito');
    } catch (e) { mostrar(String(e), 'error'); }
    finally { setProcesando(false); }
  };

  const simularEnvioQR = () => mostrar('QR simulado como enviado por correo/SMS.', 'exito');

  if (cargando) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;

  const pel  = peliculas.find(p => p.id === funSelec?.peliculaId);
  const hora = funSelec ? new Date(funSelec.fechaHora).toLocaleString('es-PE', { weekday:'short', day:'numeric', month:'short', hour:'2-digit', minute:'2-digit', hour12:true }) : '';

  // ── Stepper header ─────────────────────────────────────────
  const StepHeader = () => (
    <div className="flex items-center gap-1 mb-6 overflow-x-auto pb-1">
      {PASOS.map((label, i) => (
        <div key={i} className="flex items-center shrink-0">
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all
            ${i < paso ? 'bg-accent-green/10 text-accent-green' : i === paso ? 'bg-primary text-white shadow-sm' : 'bg-app-bg text-app-muted'}`}>
            {i < paso ? <CheckCircle2 size={13} /> : <span className="w-4 h-4 rounded-full border-2 flex items-center justify-center text-[10px] border-current">{i+1}</span>}
            <span className="hidden sm:inline">{label}</span>
          </div>
          {i < PASOS.length - 1 && <ChevronRight size={14} className="text-app-border mx-0.5" />}
        </div>
      ))}
    </div>
  );

  // ── Paso 5: Emisión (venta emitida) ───────────────────────
  if (ventaFinal && paso === 4) {
    return (
      <div className="max-w-lg mx-auto animate-fade-in">
        <StepHeader />
        <div className="bg-green-50 border border-accent-green/30 rounded-2xl p-5 mb-4 flex items-center gap-3">
          <CheckCircle2 size={28} className="text-accent-green shrink-0" />
          <div>
            <p className="font-extrabold text-accent-green text-base">¡Venta completada!</p>
            <p className="text-xs text-app-muted">Comprobante {ventaFinal.comprobante?.serie}-{String(ventaFinal.comprobante?.correlativo).padStart(6,'0')}</p>
          </div>
        </div>

        {/* Boletos */}
        <div className="space-y-3 mb-4" id="boleto-print">
          {ventaFinal.detalles.map(d => (
            <div key={d.id} className="bg-white rounded-2xl border border-app-border shadow-sm p-4 flex gap-4">
              <QRCodeSVG texto={d.codigoQR} size={80} className="shrink-0 rounded-lg border border-app-border" />
              <div className="min-w-0">
                <p className="font-extrabold text-app-text">{pel?.titulo}</p>
                <p className="text-xs text-app-muted">{hora} · {salaFun?.nombre} · {funSelec?.formato}</p>
                <p className="text-sm font-bold text-primary mt-1">Butaca {d.butacaId} · {d.tipoEntrada}</p>
                <p className="text-xs text-app-muted">N° boleto: {d.numeroBoleto}</p>
                <p className="text-sm font-bold text-app-text">{formatearSoles(d.precio)}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-app-border shadow-sm p-4 mb-4 text-sm space-y-1">
          <div className="flex justify-between"><span className="text-app-muted">Subtotal</span><span>{formatearSoles(ventaFinal.subtotal)}</span></div>
          {ventaFinal.descuento > 0 && <div className="flex justify-between text-accent-green"><span>Descuento</span><span>−{formatearSoles(ventaFinal.descuento)}</span></div>}
          <div className="flex justify-between font-extrabold border-t border-app-border pt-1"><span>Total</span><span>{formatearSoles(ventaFinal.total)}</span></div>
          <div className="flex justify-between text-app-muted text-xs"><span>IGV referencial (18%)</span><span>{formatearSoles(ventaFinal.igvReferencial)}</span></div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <Button variante="primary" fullWidth icono={<Printer size={16} />} onClick={() => window.print()}>
            Imprimir boleto
          </Button>
          <Button variante="secondary" fullWidth icono={<Send size={16} />} onClick={simularEnvioQR}>
            Enviar QR por correo/SMS
          </Button>
          <Button variante="ghost" fullWidth onClick={() => { setPaso(0); setFunSelec(null); setButSelec([]); setVentaFinal(null); setAsignadas([]); setDescuento(0); setDescPuntos(0); }}>
            Nueva venta
          </Button>
        </div>

        <style>{`@media print { body > *:not(#boleto-print){display:none!important} #boleto-print{display:block!important} }`}</style>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <StepHeader />

      {/* ── Paso 0: Función ─────────────────────────────── */}
      {paso === 0 && (
        <div className="space-y-3">
          <h2 className="font-bold text-app-text text-sm mb-3">Selecciona la función</h2>
          {funciones.filter(f => f.activa).map(f => {
            const p  = peliculas.find(x => x.id === f.peliculaId);
            const s  = salas.find(x => x.id === f.salaId);
            const h2 = new Date(f.fechaHora).toLocaleString('es-PE', { weekday:'short', day:'numeric', month:'short', hour:'2-digit', minute:'2-digit', hour12:true });
            const ocu = obtenerButacasOcupadasSync(f.id).length;
            const cap = s ? s.filas.length * (s.columnas - s.pasillos.length) : 0;
            const disp = Math.max(0, cap - ocu);
            return (
              <button key={f.id} onClick={() => { seleccionarFuncion(f, salas); setPaso(1); }}
                className={`w-full text-left p-4 rounded-2xl border shadow-sm transition-all hover:border-primary-light hover:shadow-md
                  ${funSelec?.id === f.id ? 'border-primary ring-1 ring-primary/20' : 'border-app-border bg-white'}`}>
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <p className="font-extrabold text-app-text truncate">{p?.titulo ?? '—'}</p>
                    <p className="text-xs text-app-muted">{h2} · {s?.nombre}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${{ '2D':'bg-primary/10 text-primary border-primary/20','3D':'bg-teal-50 text-accent-teal border-accent-teal/30','IMAX':'bg-accent-yellow/20 text-primary-dark border-accent-yellow/50' }[f.formato]}`}>{f.formato}</span>
                    <span className={`text-xs font-semibold ${disp === 0 ? 'text-accent-crimson' : disp <= 10 ? 'text-accent-orange' : 'text-accent-green'}`}>{disp === 0 ? 'Agotado' : `${disp} disp.`}</span>
                    <ChevronRight size={16} className="text-app-muted" />
                  </div>
                </div>
              </button>
            );
          })}
          <Button variante="ghost" tamano="sm" icono={<ChevronLeft size={15} />} onClick={retroceder}>Cancelar</Button>
        </div>
      )}

      {/* ── Paso 1: Butacas ────────────────────────────── */}
      {paso === 1 && funSelec && salaFun && (
        <div>
          <div className="bg-white rounded-2xl border border-app-border shadow-sm p-4 mb-4">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <p className="font-bold text-app-text">{pel?.titulo}</p>
                <p className="text-xs text-app-muted">{hora} · {salaFun.nombre} · {funSelec.formato}</p>
              </div>
              <div className="flex items-center gap-2">
                {butSelec.length > 0 && countdown > 0 && (
                  <div className={`flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-xl ${countdown < 60 ? 'bg-red-50 text-accent-crimson' : 'bg-orange-50 text-accent-orange'}`}>
                    <Clock size={13} />
                    {Math.floor(countdown / 60)}:{String(countdown % 60).padStart(2,'0')}
                  </div>
                )}
                <span className="text-xs font-semibold text-app-muted">{butSelec.length}/{LIMITE_BUTACAS} selec.</span>
              </div>
            </div>
            <MapaSala
              sala={salaFun}
              butacasOcupadas={butOcupadas}
              butacasBloqueadas={[]}
              butacasSeleccionadas={butSelec}
              onToggle={handleToggleButaca}
              limiteSeleccion={LIMITE_BUTACAS}
            />
          </div>
          {butSelec.length > 0 && (
            <div className="bg-primary/5 border border-primary/10 rounded-xl p-3 mb-4 flex flex-wrap gap-2">
              {butSelec.map(b => (
                <span key={b} className="bg-accent-yellow text-primary-dark text-xs font-bold px-2.5 py-1 rounded-lg">{b}</span>
              ))}
            </div>
          )}
          <div className="flex gap-3">
            <Button variante="ghost" icono={<ChevronLeft size={15} />} onClick={retroceder}>Volver</Button>
            <Button variante="primary" fullWidth iconoDerecha={<ChevronRight size={16} />}
              disabled={butSelec.length === 0} onClick={avanzar}>
              Continuar ({butSelec.length} butaca{butSelec.length !== 1 ? 's' : ''})
            </Button>
          </div>
        </div>
      )}

      {/* ── Paso 2: Tarifas y promo ────────────────────── */}
      {paso === 2 && (
        <div className="space-y-4">
          <h2 className="font-bold text-app-text text-sm">Asignar tarifa por butaca</h2>
          <div className="bg-white rounded-2xl border border-app-border shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead><tr className="bg-app-bg border-b border-app-border text-xs text-app-muted uppercase tracking-wide font-bold">
                <th className="px-4 py-2.5 text-left">Butaca</th>
                <th className="px-4 py-2.5 text-left">Tipo</th>
                <th className="px-4 py-2.5 text-right">Precio</th>
              </tr></thead>
              <tbody>
                {asignadas.map((a, i) => (
                  <tr key={a.butacaId} className="border-b border-app-border">
                    <td className="px-4 py-2.5 font-bold text-primary">{a.butacaId}</td>
                    <td className="px-4 py-2.5">
                      <select value={a.tipoEntrada}
                        onChange={e => {
                          const tipo = e.target.value as TipoEntrada;
                          const tar  = tarifas.find(t => t.tipoEntrada === tipo && t.formato === funSelec?.formato);
                          setAsignadas(prev => prev.map((x, j) => j === i ? { ...x, tipoEntrada: tipo, precio: tar?.precio ?? x.precio } : x));
                        }}
                        className="text-sm border-2 border-app-border rounded-xl px-2 py-1.5 focus:outline-none focus:border-primary bg-white min-h-[40px]">
                        {(['General','Niño','Adulto mayor'] as TipoEntrada[]).map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold">{formatearSoles(a.precio)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Código promo */}
          <div className="bg-white rounded-2xl border border-app-border shadow-sm p-4 space-y-3">
            <p className="text-xs font-bold text-app-muted uppercase tracking-wide">Código de descuento / cupón</p>
            <div className="flex gap-2">
              <input value={codigoProm} onChange={e => setCodigoProm(e.target.value.toUpperCase())}
                placeholder="LUNES15, CORP-DEMO…"
                className="flex-1 border-2 border-app-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary min-h-[44px]" />
              <Button variante="secondary" tamano="sm" onClick={handleValidarPromo}>Validar</Button>
            </div>
            {promoMsg && (
              <p className={`text-xs font-semibold ${promoValida ? 'text-accent-green' : 'text-accent-crimson'}`}>{promoMsg}</p>
            )}
          </div>

          {/* Puntos de lealtad */}
          <div className="bg-white rounded-2xl border border-app-border shadow-sm p-4 space-y-3">
            <p className="text-xs font-bold text-app-muted uppercase tracking-wide">Puntos de lealtad</p>
            <div className="flex gap-2">
              <input value={dniSocio} onChange={e => setDniSocio(e.target.value.replace(/\D/g, '').slice(0, 8))} placeholder="DNI del socio"
                inputMode="numeric" maxLength={8}
                className="flex-1 border-2 border-app-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary min-h-[44px]" />
              <Button variante="secondary" tamano="sm" onClick={handleBuscarSocio}>Buscar</Button>
            </div>
            {socioMsg && <p className="text-xs text-app-muted">{socioMsg}</p>}
            {socioMsg && !socioMsg.includes('no encontrado') && (
              <div className="flex gap-2 items-center">
                <input type="number" min="0" value={puntosCanje} onChange={e => {
                  const pts = parseInt(e.target.value) || 0;
                  setPuntosCanje(pts);
                  setDescPuntos(pts * 0.05);
                }}
                  placeholder="Puntos a canjear"
                  className="flex-1 border-2 border-app-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary min-h-[44px]" />
                <span className="text-xs font-semibold text-accent-green shrink-0">= {formatearSoles(descPuntos)}</span>
              </div>
            )}
          </div>

          {/* Datos opcionales del cliente */}
          <div className="bg-white rounded-2xl border border-app-border shadow-sm p-4 space-y-3">
            <p className="text-xs font-bold text-app-muted uppercase tracking-wide">Datos del cliente (opcional)</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input value={dniCliente} onChange={e => setDniCliente(e.target.value.replace(/\D/g, '').slice(0, 8))} placeholder="DNI del cliente"
                inputMode="numeric" maxLength={8}
                className="border-2 border-app-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary min-h-[44px]" />
              <input value={nomCliente} onChange={e => setNomCliente(e.target.value)} placeholder="Nombre del cliente"
                className="border-2 border-app-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary min-h-[44px]" />
            </div>
          </div>

          {/* Resumen */}
          <div className="bg-primary/5 border border-primary/10 rounded-xl p-4 space-y-1 text-sm">
            <div className="flex justify-between"><span className="text-app-muted">Subtotal</span><span>{formatearSoles(subtotal)}</span></div>
            {descTotal > 0 && <div className="flex justify-between text-accent-green"><span>Descuento</span><span>−{formatearSoles(descTotal)}</span></div>}
            <div className="flex justify-between font-extrabold border-t border-app-border pt-1 text-base"><span>Total</span><span className="text-primary">{formatearSoles(total)}</span></div>
          </div>

          <div className="flex gap-3">
            <Button variante="ghost" icono={<ChevronLeft size={15} />} onClick={retroceder}>Volver</Button>
            <Button variante="primary" fullWidth iconoDerecha={<ChevronRight size={16} />} onClick={avanzar}>
              Ir a pago — {formatearSoles(total)}
            </Button>
          </div>
        </div>
      )}

      {/* ── Paso 3: Pago ───────────────────────────────── */}
      {paso === 3 && (
        <div className="space-y-4">
          <h2 className="font-bold text-app-text text-sm">Registrar pago — Total: <span className="text-primary">{formatearSoles(total)}</span></h2>

          {/* Selector de método */}
          <div className="flex gap-2 flex-wrap">
            {(['efectivo','tarjeta','billetera'] as MetodoPago[]).map(m => (
              <button key={m} onClick={() => setMetodoPago(m)}
                className={`px-4 py-2.5 rounded-xl border-2 text-sm font-bold transition-all capitalize min-h-[44px]
                  ${metodoPago === m ? 'border-primary bg-primary/5 text-primary' : 'border-app-border text-app-muted'}`}>
                {m === 'billetera' ? 'Billetera digital' : m.charAt(0).toUpperCase() + m.slice(1)}
              </button>
            ))}
          </div>

          {/* Pago mixto */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={pagoMixto} onChange={e => setPagoMixto(e.target.checked)} className="accent-primary w-4 h-4" />
            <span className="text-sm text-app-muted">Pago mixto (efectivo + otro método)</span>
          </label>

          <div className="bg-white rounded-2xl border border-app-border shadow-sm p-4 space-y-3">
            {/* Efectivo */}
            {(metodoPago === 'efectivo' || pagoMixto) && (
              <>
                <label className="block text-sm font-semibold text-app-text">
                  {pagoMixto ? 'Monto en efectivo (S/)' : 'Monto recibido (S/)'}
                </label>
                <input type="number" min={pagoMixto ? 0 : total} step="0.01"
                  value={pagoMixto ? montoEfecMix : montoRecib}
                  onChange={e => pagoMixto ? setMontoEfecMix(e.target.value) : setMontoRecib(e.target.value)}
                  className="w-full border-2 border-app-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary min-h-[44px]" />
                {metodoPago === 'efectivo' && !pagoMixto && parseFloat(montoRecib) > 0 && (
                  parseFloat(montoRecib) >= total
                    ? <div className="bg-green-50 border border-accent-green/20 rounded-xl p-3 text-sm font-bold text-accent-green">
                        Vuelto: {formatearSoles(vuelto)}
                      </div>
                    : <div className="bg-red-50 border border-accent-crimson/20 rounded-xl p-3 text-sm font-bold text-accent-crimson">
                        Falta: {formatearSoles(total - parseFloat(montoRecib))} — el monto no cubre el total
                      </div>
                )}
              </>
            )}
            {/* Tarjeta */}
            {(metodoPago === 'tarjeta' || (pagoMixto && metodoPago !== 'efectivo')) && metodoPago === 'tarjeta' && (
              <>
                <div className="flex gap-2">
                  {(['debito','credito'] as const).map(t => (
                    <label key={t} className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 cursor-pointer text-sm font-semibold transition-all min-h-[44px]
                      ${tipoTarjeta === t ? 'border-primary bg-primary/5 text-primary' : 'border-app-border text-app-muted'}`}>
                      <input type="radio" name="tipoTarj" value={t} checked={tipoTarjeta === t} onChange={() => setTipoTarjeta(t)} className="accent-primary" />
                      {t.charAt(0).toUpperCase() + t.slice(1)}
                    </label>
                  ))}
                </div>
                <input value={ultimos4} onChange={e => setUltimos4(e.target.value.replace(/\D/g,'').slice(0,4))}
                  placeholder="Últimos 4 dígitos de la tarjeta" maxLength={4}
                  className="w-full border-2 border-app-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary min-h-[44px]" />
                <input value={numOpTarj} onChange={e => setNumOpTarj(e.target.value)}
                  placeholder="N° de operación del POS"
                  className="w-full border-2 border-app-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary min-h-[44px]" />
                <p className="text-[10px] text-app-muted">⚠ Nunca ingreses el número completo de la tarjeta.</p>
              </>
            )}
            {/* Billetera digital */}
            {(metodoPago === 'billetera' || (pagoMixto && metodoPago !== 'efectivo')) && metodoPago === 'billetera' && (
              <>
                <div className="flex gap-2">
                  {(['Yape','Plin'] as const).map(w => (
                    <label key={w} className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 cursor-pointer text-sm font-semibold transition-all min-h-[44px]
                      ${tipoWallet === w ? 'border-primary bg-primary/5 text-primary' : 'border-app-border text-app-muted'}`}>
                      <input type="radio" name="wallet" value={w} checked={tipoWallet === w} onChange={() => setTipoWallet(w)} className="accent-primary" />
                      {w}
                    </label>
                  ))}
                </div>
                <input value={codWallet} onChange={e => setCodWallet(e.target.value)}
                  placeholder="Código de operación"
                  className="w-full border-2 border-app-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary min-h-[44px]" />
                <p className="text-xs text-app-muted">Logos genéricos — sin uso de marcas registradas.</p>
              </>
            )}
          </div>

          <div className="flex gap-3">
            <Button variante="ghost" icono={<ChevronLeft size={15} />} onClick={retroceder}>Volver</Button>
            <Button variante="cta" fullWidth cargando={procesando}
              icono={<CheckCircle2 size={16} />} onClick={avanzar}>
              {procesando ? 'Procesando pago…' : `Cobrar ${formatearSoles(total)}`}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
