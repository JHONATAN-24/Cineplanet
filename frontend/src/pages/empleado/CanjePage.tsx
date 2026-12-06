// ============================================================
// Canje y validación de compras web
// ============================================================
import { useState } from 'react';
import { QrCode, Search, CheckCircle2, AlertTriangle, XCircle, Printer, Send, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { validarCodigoWeb, ejecutarCanje, listarCanjesTurno } from '../../services/boleteria/canjeService';
import { obtenerTurnoActivo } from '../../services/boleteria/cajaService';
import { leerLS } from '../../services/storageBoleteria';
import { BKEYS } from '../../services/storageBoleteria';
import type { CompraWeb, Funcion, PeliculaBoleteria, Sala } from '../../types/boleteria';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import QRCodeSVG from '../../components/boleteria/QRCodeSVG';
import { formatearFechaHora, formatearSoles } from '../../utils/format';

function enmascarar(doc: string) {
  if (doc.length <= 4) return '****';
  return doc.slice(0, 2) + '****' + doc.slice(-2);
}

const COLOR_MAP = {
  ok:    { bg: 'bg-green-50',  border: 'border-accent-green/30',   icono: CheckCircle2, text: 'text-accent-green'  },
  error: { bg: 'bg-red-50',    border: 'border-accent-crimson/30', icono: XCircle,      text: 'text-accent-crimson' },
  warn:  { bg: 'bg-amber-50',  border: 'border-accent-yellow/40',  icono: AlertTriangle, text: 'text-accent-orange' },
};

export default function CanjePage() {
  const { usuario } = useAuth();
  const { mostrar } = useToast();
  const sedeId = usuario?.sedeId ?? '';

  const [codigo,     setCodigo]     = useState('');
  const [buscando,   setBuscando]   = useState(false);
  const [resultado,  setResultado]  = useState<Awaited<ReturnType<typeof validarCodigoWeb>> | null>(null);
  const [canjeando,  setCanjeando]  = useState(false);
  const [compraActual, setCompraActual] = useState<CompraWeb | null>(null);
  const [modalScan,  setModalScan]  = useState(false);
  const [codigoScan, setCodigoScan] = useState('');

  // Historial del turno
  const [historial,  setHistorial]  = useState<CompraWeb[]>([]);
  const [histCargado, setHistCargado] = useState(false);

  const handleBuscar = async (cod?: string) => {
    const c = (cod ?? codigo).trim().toUpperCase();
    if (!c) return;
    setBuscando(true);
    setResultado(null);
    const r = await validarCodigoWeb(c, sedeId);
    setResultado(r);
    if (r.compra) setCompraActual(r.compra);
    setBuscando(false);
  };

  const handleCanjear = async () => {
    if (!compraActual || !resultado?.valido || !usuario) return;
    setCanjeando(true);
    try {
      const t = await obtenerTurnoActivo(usuario.id, sedeId);
      if (!t) { mostrar('Debes abrir la caja antes de canjear.', 'error'); setCanjeando(false); return; }
      const actualizada = await ejecutarCanje(compraActual.id, usuario.id);
      setCompraActual(actualizada);
      setResultado(r => r ? { ...r, compra: actualizada, valido: false, mensaje: '✓ Canje registrado correctamente.', color: 'ok' } : r);
      mostrar('Compra web canjeada. Se habilitaron las entradas.', 'exito');
    } catch (e) { mostrar(String(e), 'error'); }
    finally { setCanjeando(false); }
  };

  const cargarHistorial = async () => {
    if (!usuario) return;
    const c = await listarCanjesTurno(usuario.id);
    setHistorial(c);
    setHistCargado(true);
  };

  const usarCodigoScan = () => {
    setCodigo(codigoScan.trim().toUpperCase());
    setModalScan(false);
    handleBuscar(codigoScan.trim().toUpperCase());
  };

  // Helpers para datos relacionados
  const funciones  = leerLS<Funcion[]>(BKEYS.funciones) ?? [];
  const peliculas  = leerLS<PeliculaBoleteria[]>(BKEYS.peliculas) ?? [];
  const salas      = leerLS<Sala[]>(BKEYS.salas) ?? [];

  const infoFuncion = (funcionId: string) => {
    const f = funciones.find(x => x.id === funcionId);
    if (!f) return null;
    return {
      pel:  peliculas.find(p => p.id === f.peliculaId)?.titulo ?? '—',
      sala: salas.find(s => s.id === f.salaId)?.nombre ?? '—',
      hora: new Date(f.fechaHora).toLocaleString('es-PE', { weekday:'short', day:'numeric', month:'short', hour:'2-digit', minute:'2-digit', hour12:true }),
      formato: f.formato,
    };
  };

  const alertaStyle = resultado
    ? COLOR_MAP[resultado.color]
    : null;
  const AlertaIcon = alertaStyle?.icono ?? CheckCircle2;

  return (
    <div className="max-w-2xl mx-auto animate-fade-in space-y-5">

      {/* Búsqueda */}
      <div className="bg-white rounded-2xl border border-app-border shadow-sm p-5">
        <h2 className="font-bold text-app-text text-sm mb-4 flex items-center gap-2">
          <QrCode size={18} className="text-primary" /> Buscar código de compra web
        </h2>
        <div className="flex gap-2 mb-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted" />
            <input
              value={codigo}
              onChange={e => setCodigo(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && handleBuscar()}
              placeholder="WEB-012345 o escribe el código…"
              className="w-full pl-9 pr-3 py-2.5 text-sm border-2 border-app-border rounded-xl focus:outline-none focus:border-primary min-h-[44px] font-mono"
            />
          </div>
          <Button variante="secondary" tamano="sm" icono={<QrCode size={15} />} onClick={() => setModalScan(true)}>
            <span className="hidden sm:inline">Escanear</span>
          </Button>
          <Button variante="primary" tamano="sm" icono={<Search size={15} />} cargando={buscando} onClick={() => handleBuscar()}>
            <span className="hidden sm:inline">Buscar</span>
          </Button>
        </div>
        <p className="text-xs text-app-muted">Escribe el código del cliente (p.ej. WEB-012345) o simula el escáner.</p>
      </div>

      {/* Resultado de validación */}
      {resultado && alertaStyle && (
        <div className={`rounded-2xl border p-4 ${alertaStyle.bg} ${alertaStyle.border}`}>
          <div className="flex items-start gap-3">
            <AlertaIcon size={22} className={`${alertaStyle.text} shrink-0 mt-0.5`} />
            <div className="flex-1">
              <p className={`font-bold text-sm ${alertaStyle.text}`}>{resultado.mensaje}</p>
              {resultado.compra && (() => {
                const info = infoFuncion(resultado.compra.funcionId);
                return (
                  <div className="mt-3 space-y-2 text-xs">
                    {/* Datos de la compra */}
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        ['Código',      resultado.compra.codigo],
                        ['Estado',      resultado.compra.estado],
                        ['Comprador',   resultado.compra.nombreComprador],
                        ['DNI',         enmascarar(resultado.compra.dniComprador)],
                        ['Monto',       formatearSoles(resultado.compra.montoTotal)],
                        ['Fecha compra', formatearFechaHora(resultado.compra.fechaCompra)],
                        ...(info ? [
                          ['Película',  info.pel],
                          ['Sala',      info.sala],
                          ['Horario',   info.hora],
                          ['Formato',   info.formato],
                        ] : []),
                      ].map(([lbl, val]) => (
                        <div key={lbl} className="bg-white/60 rounded-lg p-2">
                          <p className="text-app-muted text-[10px] uppercase tracking-wide">{lbl}</p>
                          <p className="font-semibold text-app-text">{val}</p>
                        </div>
                      ))}
                    </div>

                    {/* Butacas */}
                    <div className="bg-white/60 rounded-lg p-2">
                      <p className="text-app-muted text-[10px] uppercase tracking-wide mb-1">Butacas</p>
                      <div className="flex flex-wrap gap-1">
                        {resultado.compra.butacas.map(b => (
                          <span key={b} className="bg-primary text-white text-xs font-bold px-2 py-0.5 rounded-lg">{b}</span>
                        ))}
                      </div>
                    </div>

                    {/* QR de acceso si ya canjeado */}
                    {resultado.compra.estado === 'Canjeada' && (
                      <div className="flex items-center gap-3 bg-white/80 rounded-xl p-3">
                        <QRCodeSVG texto={`CANJE-${resultado.compra.codigo}`} size={64} className="rounded-lg border border-app-border shrink-0" />
                        <div>
                          <p className="font-bold text-accent-green text-xs">Canjeado el {formatearFechaHora(resultado.compra.fechaCanje ?? '')}</p>
                          <p className="text-app-muted text-[10px]">Ya no puede volver a canjearse.</p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Acciones */}
          {resultado.valido && compraActual?.estado === 'Pendiente' && (
            <div className="flex flex-col sm:flex-row gap-3 mt-4" id="entradas-print">
              <Button variante="primary" fullWidth icono={<CheckCircle2 size={16} />}
                cargando={canjeando} onClick={handleCanjear}>
                Validar acceso (marcar como canjeado)
              </Button>
              <Button variante="secondary" fullWidth icono={<Printer size={16} />}
                onClick={() => window.print()}>
                Imprimir entradas físicas
              </Button>
            </div>
          )}

          {compraActual?.estado === 'Canjeada' && (
            <div className="flex gap-3 mt-4">
              <Button variante="secondary" fullWidth icono={<Printer size={16} />} onClick={() => window.print()}>
                Reimprimir entradas
              </Button>
              <Button variante="ghost" fullWidth icono={<Send size={16} />}
                onClick={() => mostrar('QR de acceso enviado por correo (simulado).', 'exito')}>
                Reenviar QR
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Historial de canjes del turno */}
      <div className="bg-white rounded-2xl border border-app-border shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-app-text text-sm flex items-center gap-2">
            <Clock size={15} className="text-primary-light" /> Canjes del turno
          </h2>
          <Button variante="ghost" tamano="sm" onClick={cargarHistorial}>
            {histCargado ? 'Actualizar' : 'Ver historial'}
          </Button>
        </div>
        {histCargado && historial.length === 0 && (
          <p className="text-xs text-app-muted text-center py-4">Sin canjes registrados en este turno.</p>
        )}
        {histCargado && historial.length > 0 && (
          <div className="flex flex-col gap-2">
            {historial.map(c => {
              const info = infoFuncion(c.funcionId);
              return (
                <div key={c.id} className="flex items-center justify-between gap-3 p-3 bg-app-bg rounded-xl text-xs">
                  <div className="min-w-0">
                    <p className="font-mono font-bold text-primary">{c.codigo}</p>
                    <p className="text-app-muted truncate">{c.nombreComprador} · {enmascarar(c.dniComprador)}</p>
                    {info && <p className="text-app-muted">{info.pel} · {info.hora}</p>}
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-accent-green font-bold">✓ Canjeado</span>
                    <p className="text-app-muted">{formatearFechaHora(c.fechaCanje ?? '')}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal escáner simulado */}
      <Modal abierto={modalScan} onCerrar={() => setModalScan(false)} titulo="Escanear código" tamano="sm">
        <div className="space-y-4">
          <div className="bg-primary/5 border-2 border-dashed border-primary/30 rounded-2xl h-32 flex flex-col items-center justify-center gap-2">
            <QrCode size={36} className="text-primary/40" />
            <p className="text-xs text-app-muted">Zona de escaneo (simulada)</p>
            <p className="text-[10px] text-app-muted">En producción se activa la cámara aquí.</p>
          </div>
          <div>
            <label className="block text-sm font-semibold text-app-text mb-1.5">O ingresa el código manualmente</label>
            <input value={codigoScan} onChange={e => setCodigoScan(e.target.value.toUpperCase())}
              placeholder="WEB-012345"
              className="w-full border-2 border-app-border rounded-xl px-4 py-2.5 text-sm font-mono focus:outline-none focus:border-primary min-h-[44px]" />
          </div>
          <div className="text-xs text-app-muted space-y-1">
            <p className="font-semibold">Códigos de ejemplo en el seed:</p>
            {['WEB-010001','WEB-010002','WEB-010006','WEB-010007','WEB-010008'].map(c => (
              <button key={c} onClick={() => setCodigoScan(c)}
                className="text-primary-light hover:underline font-mono block">{c}</button>
            ))}
          </div>
          <div className="flex gap-3 justify-end">
            <Button variante="ghost" tamano="sm" onClick={() => setModalScan(false)}>Cancelar</Button>
            <Button variante="primary" tamano="sm" disabled={!codigoScan.trim()} onClick={usarCodigoScan}>
              Usar código
            </Button>
          </div>
        </div>
      </Modal>

      <style>{`@media print { body > *:not(#entradas-print){display:none!important} #entradas-print{display:block!important} }`}</style>
    </div>
  );
}
