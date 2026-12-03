// ============================================================
// Libro de Reclamaciones Virtual — Portal del Cliente
// RF-11, RF-12, RF-13, RF-17, RF-21, RF-22, RNF-07
// ============================================================
import { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen, AlertTriangle, Info, ChevronRight,
  Paperclip, Printer, CheckCircle2, X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { crearReclamo } from '../../services/reclamoService';
import { listarTicketsPorCliente } from '../../services/ticketService';
import { SEDES_CATALOGO, DATOS_PROVEEDOR } from '../../data/sedesCatalogo';
import { MOTIVOS_RECLAMO } from '../../data/reclamosMock';
import Button from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import type { Reclamo, Incidencia, EvidenciaAdjunta } from '../../types';
import { formatearFechaHora } from '../../utils/format';

// ── Validación ────────────────────────────────────────────────
const schema = z.object({
  tipo:              z.enum(['Reclamo','Queja'], { errorMap: () => ({ message: 'Selecciona el tipo.' }) }),
  bienContratado:    z.enum(['Producto','Servicio'], { errorMap: () => ({ message: 'Selecciona el bien.' }) }),
  montoReclamado:    z.coerce.number().min(0).optional(),
  motivoId:          z.string().min(1, 'Selecciona el motivo.'),
  detalle:           z.string().trim().min(20, 'Mínimo 20 caracteres.').max(1000),
  pedidoConsumidor:  z.string().trim().min(10, 'Mínimo 10 caracteres.').max(500),
  // Sede
  departamento:      z.string().min(1, 'Selecciona el departamento.'),
  ciudad:            z.string().min(1, 'Selecciona la ciudad.'),
  sedeId:            z.string().min(1, 'Selecciona el cine o "Compra virtual".'),
  // Consumidor
  nombreCompleto:    z.string().trim().min(5, 'Nombre completo requerido.'),
  tipoDocumento:     z.enum(['DNI','CE']),
  numeroDocumento:   z.string().trim().min(8, 'Mín. 8 caracteres.').max(12),
  correo:            z.string().trim().email('Correo inválido.'),
  telefono:          z.string().trim().regex(/^9\d{8}$/, '9 dígitos, inicia con 9.'),
  direccion:         z.string().optional(),
  // Ticket vinculado (opcional)
  ticketId:          z.string().optional(),
  // Consentimiento OBLIGATORIO
  consentimiento:    z.literal(true, { errorMap: () => ({ message: 'Debes aceptar el tratamiento de datos.' }) }),
});
type FormValues = z.infer<typeof schema>;

// Departamentos únicos del catálogo
const DEPARTAMENTOS = [...new Set(SEDES_CATALOGO.map((s) => s.departamento))].sort();

// ── Componente ────────────────────────────────────────────────
export default function LibroReclamacionesPage() {
  const { usuario } = useAuth();
  const { mostrar } = useToast();
  const navigate    = useNavigate();

  const [enviando, setEnviando]       = useState(false);
  const [constancia, setConstancia]   = useState<Reclamo | null>(null);
  const [evidencia, setEvidencia]     = useState<EvidenciaAdjunta | null>(null);
  const [misTickets, setMisTickets]   = useState<Incidencia[]>([]);

  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      tipoDocumento: 'DNI',
      nombreCompleto: usuario?.nombre ?? '',
      correo: usuario?.correo ?? '',
      telefono: usuario?.telefono ?? '',
    },
  });

  const tipo         = watch('tipo');
  const departamento = watch('departamento');
  const ciudad       = watch('ciudad');

  // Sincronizar datos del usuario cuando el AuthContext termina de cargar
  useEffect(() => {
    if (!usuario) return;
    reset((prev) => ({
      ...prev,
      nombreCompleto: prev.nombreCompleto || usuario.nombre,
      correo:         prev.correo         || usuario.correo,
      telefono:       prev.telefono       || (usuario.telefono ?? ''),
    }));
  }, [usuario, reset]);

  // Cargar tickets del cliente para vinculación
  useEffect(() => {
    if (!usuario) return;
    listarTicketsPorCliente(usuario.id).then(setMisTickets);
  }, [usuario]);

  // Ciudades disponibles según departamento
  const ciudades = [...new Set(
    SEDES_CATALOGO.filter((s) => s.departamento === departamento).map((s) => s.ciudad)
  )].sort();

  // Sedes disponibles según ciudad
  const sedesDisponibles = departamento === 'Virtual'
    ? []
    : SEDES_CATALOGO.filter((s) => s.ciudad === ciudad);

  // Limpiar ciudad y sede al cambiar departamento
  useEffect(() => { setValue('ciudad', ''); setValue('sedeId', ''); }, [departamento, setValue]);
  useEffect(() => { setValue('sedeId', ''); }, [ciudad, setValue]);

  // Manejar archivo adjunto
  const handleArchivo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const MAX_MB = 5;
    if (file.size > MAX_MB * 1024 * 1024) {
      mostrar(`El archivo no debe superar ${MAX_MB} MB.`, 'error');
      return;
    }
    const tiposPermitidos = ['image/jpeg','image/png','image/webp','application/pdf'];
    if (!tiposPermitidos.includes(file.type)) {
      mostrar('Solo se permiten imágenes (JPG, PNG, WEBP) o PDF.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setEvidencia({
        nombre: file.name,
        tipo: file.type,
        tamanoBytes: file.size,
        vistaPrevia: file.type.startsWith('image/') ? (reader.result as string) : undefined,
      });
    };
    reader.readAsDataURL(file);
  };

  const onSubmit = useCallback(async (values: FormValues) => {
    setEnviando(true);
    try {
      const reclamo = await crearReclamo({
        tipo: values.tipo,
        bienContratado: values.bienContratado,
        montoReclamado: values.tipo === 'Reclamo' ? values.montoReclamado : undefined,
        motivoId: values.motivoId,
        detalle: values.detalle,
        pedidoConsumidor: values.pedidoConsumidor,
        sedeId: values.sedeId === 'virtual' ? 'virtual' : values.sedeId,
        esCompraVirtual: values.sedeId === 'virtual',
        clienteId: usuario?.id,
        consumidor: {
          nombreCompleto: values.nombreCompleto,
          tipoDocumento: values.tipoDocumento,
          numeroDocumento: values.numeroDocumento,
          correo: values.correo,
          telefono: values.telefono,
          direccion: values.direccion,
        },
        consentimientoDatos: true,
        evidencia: evidencia ?? undefined,
        ticketId: values.ticketId || undefined,
      });
      setConstancia(reclamo);
      mostrar('Reclamo registrado. Constancia enviada al correo.', 'exito');
    } catch (err) {
      mostrar(err instanceof Error ? err.message : 'Error al registrar el reclamo.', 'error');
    } finally {
      setEnviando(false);
    }
  }, [evidencia, mostrar]);

  // ── Constancia ────────────────────────────────────────────
  if (constancia) {
    return <Constancia reclamo={constancia} onNuevo={() => { setConstancia(null); navigate('/cliente/mis-reclamaciones'); }} />;
  }

  const Seccion = ({ num, titulo, children }: { num: number; titulo: string; children: React.ReactNode }) => (
    <section className="bg-white rounded-2xl border border-app-border shadow-sm p-4 sm:p-6">
      <h2 className="font-bold text-app-muted text-xs uppercase tracking-wide mb-4 flex items-center gap-2">
        <span className="w-5 h-5 rounded-full bg-primary text-white text-xs flex items-center justify-center font-bold shrink-0">{num}</span>
        {titulo}
      </h2>
      {children}
    </section>
  );

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      {/* Encabezado */}
      <nav className="flex items-center gap-1.5 text-xs text-app-muted mb-4 flex-wrap">
        <Link to="/cliente" className="hover:text-primary-light">Inicio</Link>
        <ChevronRight size={12} />
        <span className="text-primary font-semibold">Reportar cobro</span>
      </nav>
      <div className="mb-5">
        <h1 className="text-xl sm:text-2xl font-extrabold text-app-text flex items-center gap-2">
          <BookOpen size={22} className="text-primary shrink-0" />
          Reportar cobro
        </h1>
        <p className="text-app-muted text-sm mt-1">
          Cineplex S.A. — "Cineplanet". Registra tu reclamo o queja de forma fácil y segura.
        </p>
      </div>

      {/* Formulario */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4 sm:space-y-5">

        {/* 1 — Tipo de registro */}
        <Seccion num={1} titulo="Tipo de registro">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select etiqueta="Tipo" placeholder="Selecciona" opciones={['Reclamo','Queja']} requerido
              error={errors.tipo?.message} {...register('tipo')} />
            <Select etiqueta="Bien contratado" placeholder="Selecciona" opciones={['Producto','Servicio']} requerido
              error={errors.bienContratado?.message} {...register('bienContratado')} />
            {tipo === 'Reclamo' && (
              <Input etiqueta="Monto reclamado (S/)" type="number" inputMode="decimal" step="0.01" min="0"
                placeholder="0.00" error={errors.montoReclamado?.message} {...register('montoReclamado')} />
            )}
            <Select etiqueta="Motivo" placeholder="Selecciona el motivo" requerido
              opciones={MOTIVOS_RECLAMO.map((m) => ({ valor: m.id, texto: m.descripcion }))}
              error={errors.motivoId?.message} {...register('motivoId')} />
          </div>
        </Seccion>

        {/* 2 — Sede */}
        <Seccion num={2} titulo="Sede donde ocurrió">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select etiqueta="Departamento" placeholder="Selecciona" requerido
              opciones={[...DEPARTAMENTOS, 'Virtual']}
              error={errors.departamento?.message} {...register('departamento')} />
            {departamento && departamento !== 'Virtual' && (
              <Select etiqueta="Ciudad" placeholder="Selecciona" requerido
                opciones={ciudades}
                error={errors.ciudad?.message} {...register('ciudad')} />
            )}
            <div className="sm:col-span-2">
              <Select etiqueta="Cine / Sede" placeholder="Selecciona el cine" requerido
                opciones={[
                  ...(departamento === 'Virtual' ? [] : sedesDisponibles.map((s) => ({ valor: s.id, texto: s.nombre }))),
                  { valor: 'virtual', texto: 'Compra virtual (web, app o tótem)' },
                ]}
                error={errors.sedeId?.message} {...register('sedeId')} />
            </div>
          </div>
        </Seccion>

        {/* 3 — Detalle */}
        <Seccion num={3} titulo="Detalle del reclamo o queja">
          <div className="space-y-3">
            <Textarea etiqueta="Describe el problema" rows={4} requerido
              placeholder="Describe con detalle lo sucedido…"
              ayuda="Mínimo 20 caracteres."
              error={errors.detalle?.message} {...register('detalle')} />
            <Textarea etiqueta="¿Qué solicitas?" rows={3} requerido
              placeholder="Indica claramente tu pedido…"
              error={errors.pedidoConsumidor?.message} {...register('pedidoConsumidor')} />
          </div>
        </Seccion>

        {/* 4 — Datos del consumidor */}
        <Seccion num={4} titulo="Datos del consumidor">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <Input etiqueta="Nombre completo" placeholder="Juan Pérez García" requerido
                error={errors.nombreCompleto?.message} {...register('nombreCompleto')} />
            </div>
            <Select etiqueta="Tipo de documento" opciones={['DNI','CE']}
              error={errors.tipoDocumento?.message} {...register('tipoDocumento')} />
            <Input etiqueta="N° de documento" inputMode="numeric" placeholder="12345678" requerido
              maxLength={12}
              onKeyDown={(e) => { if (!/[\d]/.test(e.key) && !['Backspace','Delete','Tab','ArrowLeft','ArrowRight','Home','End'].includes(e.key)) e.preventDefault(); }}
              onPaste={(e) => { e.preventDefault(); const txt = e.clipboardData.getData('text').replace(/\D/g,'').slice(0,12); setValue('numeroDocumento', txt, { shouldValidate: true }); }}
              error={errors.numeroDocumento?.message} {...register('numeroDocumento', { onChange: (e) => { e.target.value = e.target.value.replace(/\D/g,'').slice(0,12); } })} />
            <Input etiqueta="Correo electrónico" type="email" inputMode="email" requerido
              placeholder="tu@correo.com" error={errors.correo?.message} {...register('correo')} />
            <Input etiqueta="Teléfono" type="tel" inputMode="numeric" requerido
              placeholder="987654321" ayuda="9 dígitos, inicia con 9"
              maxLength={9}
              onKeyDown={(e) => { if (!/[\d]/.test(e.key) && !['Backspace','Delete','Tab','ArrowLeft','ArrowRight','Home','End'].includes(e.key)) e.preventDefault(); }}
              onPaste={(e) => { e.preventDefault(); const txt = e.clipboardData.getData('text').replace(/\D/g,'').slice(0,9); setValue('telefono', txt, { shouldValidate: true }); }}
              error={errors.telefono?.message} {...register('telefono', { onChange: (e) => { e.target.value = e.target.value.replace(/\D/g,'').slice(0,9); } })} />
            <div className="sm:col-span-2">
              <Input etiqueta="Dirección (opcional)" placeholder="Av. Ejemplo 123, Lima"
                error={errors.direccion?.message} {...register('direccion')} />
            </div>
          </div>
        </Seccion>

        {/* 5 — Adjuntar evidencia */}
        <Seccion num={5} titulo="Evidencia (opcional)">
          <div className="border-2 border-dashed border-app-border rounded-xl p-4 text-center">
            <input id="evidencia-input" type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={handleArchivo} className="sr-only" />
            {evidencia ? (
              <div className="flex items-center gap-3 justify-center flex-wrap">
                {evidencia.vistaPrevia && (
                  <img src={evidencia.vistaPrevia} alt="Vista previa" className="h-16 w-16 rounded-lg object-cover border border-app-border" />
                )}
                <div className="text-left">
                  <p className="text-sm font-semibold text-app-text">{evidencia.nombre}</p>
                  <p className="text-xs text-app-muted">{(evidencia.tamanoBytes / 1024).toFixed(0)} KB</p>
                </div>
                <button type="button" onClick={() => setEvidencia(null)}
                  className="text-accent-crimson hover:bg-red-50 p-1.5 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center"
                  aria-label="Quitar archivo">
                  <X size={16} />
                </button>
              </div>
            ) : (
              <label htmlFor="evidencia-input" className="cursor-pointer flex flex-col items-center gap-2">
                <Paperclip size={24} className="text-app-muted" />
                <p className="text-sm text-app-muted">
                  <span className="text-primary font-semibold hover:underline">Selecciona un archivo</span> o arrástralo aquí
                </p>
                <p className="text-xs text-app-muted">Imagen (JPG, PNG) o PDF — máx. 5 MB</p>
              </label>
            )}
          </div>
        </Seccion>

        {/* 6 — Vincular ticket */}
        {misTickets.length > 0 && (
          <Seccion num={6} titulo="Vincular a ticket de cobro no reflejado (opcional)">
            <Select etiqueta="Ticket relacionado" placeholder="No vincular"
              opciones={misTickets.map((t) => ({ valor: t.id, texto: `${t.id} — ${t.transaccion.pelicula}` }))}
              ayuda="Si tu reclamo está relacionado con un cobro sin entrada, puedes vincularlo."
              {...register('ticketId')} />
          </Seccion>
        )}

        {/* 7 — Consentimiento */}
        <div className="bg-white rounded-2xl border border-app-border shadow-sm p-4 sm:p-6">
          <div className="flex items-start gap-3">
            <input id="consentimiento" type="checkbox" {...register('consentimiento')}
              className="mt-1 w-5 h-5 accent-primary rounded shrink-0" />
            <label htmlFor="consentimiento" className="text-xs text-app-muted leading-relaxed cursor-pointer">
              <strong className="text-app-text">Autorización de tratamiento de datos personales:</strong>{' '}
              Acepto que Cineplex S.A. trate mis datos personales con la finalidad de atender mi
              reclamo o queja, de acuerdo con la Ley N° 29733 — Ley de Protección de Datos Personales del Perú y su reglamento.
              Mis datos solo serán usados para este fin y no serán compartidos con terceros sin mi consentimiento.
            </label>
          </div>
          {errors.consentimiento && (
            <p role="alert" className="text-xs text-accent-crimson mt-2 ml-8">{errors.consentimiento.message}</p>
          )}
        </div>

        <Button type="submit" variante="primary" tamano="lg" fullWidth cargando={enviando}
          icono={<BookOpen size={18} />}>
          {enviando ? 'Registrando...' : 'Registrar reclamo / queja'}
        </Button>
      </form>
    </div>
  );
}

// ── Constancia ────────────────────────────────────────────────
function Constancia({ reclamo, onNuevo }: { reclamo: Reclamo; onNuevo: () => void }) {
  const sede = SEDES_CATALOGO.find((s) => s.id === reclamo.sedeId);
  const motivo = MOTIVOS_RECLAMO.find((m) => m.id === reclamo.motivoId);

  const handleImprimir = () => window.print();

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <div className="bg-green-50 border border-accent-green/30 rounded-2xl p-5 mb-5 flex items-center gap-3">
        <CheckCircle2 size={28} className="text-accent-green shrink-0" />
        <div>
          <p className="font-bold text-accent-green text-base">¡Reclamo registrado exitosamente!</p>
          <p className="text-xs text-app-muted">Se ha enviado una copia al correo {reclamo.consumidor.correo}.</p>
        </div>
      </div>

      {/* Constancia imprimible */}
      <div id="constancia-print" className="bg-white rounded-2xl border border-app-border shadow-sm p-5 sm:p-8 mb-5 print:shadow-none print:border-0">
        {/* Encabezado */}
        <div className="border-b-2 border-primary pb-4 mb-5">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h1 className="text-lg font-extrabold text-primary">LIBRO DE RECLAMACIONES</h1>
              <p className="text-sm font-semibold text-app-text">{DATOS_PROVEEDOR.razonSocial} — {DATOS_PROVEEDOR.nombreComercial}</p>
              <p className="text-xs text-app-muted">RUC: {DATOS_PROVEEDOR.ruc} &nbsp;|&nbsp; {DATOS_PROVEEDOR.domicilio}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-app-muted">N° correlativo</p>
              <p className="text-xl font-extrabold text-primary font-mono">{reclamo.id}</p>
              <p className="text-xs text-app-muted">{formatearFechaHora(reclamo.fechaRegistro)}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs mb-5">
          {/* Sede */}
          <div className="bg-app-bg rounded-xl p-3">
            <p className="font-bold text-app-muted uppercase tracking-wide mb-2">Sede</p>
            {reclamo.esCompraVirtual ? (
              <p className="font-semibold text-app-text">Compra virtual (web, app o tótem)</p>
            ) : (
              <>
                <p className="font-semibold text-app-text">{sede?.nombre ?? reclamo.sedeId}</p>
                <p className="text-app-muted">{sede?.ciudad}, {sede?.departamento}</p>
                <p className="text-app-muted">{sede?.direccionReferencial}</p>
              </>
            )}
          </div>

          {/* Consumidor */}
          <div className="bg-app-bg rounded-xl p-3">
            <p className="font-bold text-app-muted uppercase tracking-wide mb-2">Consumidor</p>
            <p className="font-semibold text-app-text">{reclamo.consumidor.nombreCompleto}</p>
            <p className="text-app-muted">{reclamo.consumidor.tipoDocumento}: {reclamo.consumidor.numeroDocumento}</p>
            <p className="text-app-muted">{reclamo.consumidor.correo}</p>
            <p className="text-app-muted">{reclamo.consumidor.telefono}</p>
          </div>

          {/* Detalle del reclamo */}
          <div className="sm:col-span-2 bg-app-bg rounded-xl p-3">
            <p className="font-bold text-app-muted uppercase tracking-wide mb-2">Detalle del {reclamo.tipo}</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 mb-2">
              <div><span className="text-app-muted">Tipo:</span> <strong>{reclamo.tipo}</strong></div>
              <div><span className="text-app-muted">Bien contratado:</span> <strong>{reclamo.bienContratado}</strong></div>
              {reclamo.montoReclamado && (
                <div><span className="text-app-muted">Monto reclamado:</span> <strong>S/ {reclamo.montoReclamado.toFixed(2)}</strong></div>
              )}
              <div><span className="text-app-muted">Motivo:</span> <strong>{motivo?.descripcion}</strong></div>
            </div>
            <p className="mb-1"><strong>Descripción:</strong> {reclamo.detalle}</p>
            <p><strong>Pedido del consumidor:</strong> {reclamo.pedidoConsumidor}</p>
          </div>
        </div>

        <div className="border-t border-app-border pt-4 text-[10px] text-app-muted">
          <p>El plazo legal para atender este {reclamo.tipo.toLowerCase()} vence el <strong>{formatearFechaHora(reclamo.fechaLimite)}</strong>.</p>
          <p className="mt-1">De acuerdo con el Código de Protección y Defensa del Consumidor (Ley N° 29571).</p>
        </div>
      </div>

      {/* Acciones */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Button variante="primary" tamano="lg" icono={<Printer size={18} />} onClick={handleImprimir} fullWidth>
          Descargar / Imprimir copia
        </Button>
        <Button variante="secondary" tamano="lg" onClick={onNuevo} fullWidth>
          Ver mis reclamaciones
        </Button>
      </div>

      {/* Estilos de impresión */}
      <style>{`
        @media print {
          body > *:not(#constancia-print) { display: none !important; }
          #constancia-print { display: block !important; }
        }
      `}</style>
    </div>
  );
}
