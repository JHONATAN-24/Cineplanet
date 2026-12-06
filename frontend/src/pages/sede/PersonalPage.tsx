// ============================================================
// Personal de la sede — Responsable de sede
// Permite añadir, editar y eliminar trabajadores
// ============================================================
import { useEffect, useState } from 'react';
import {
  Users, Search, SlidersHorizontal, ChevronLeft, ChevronRight,
  X, UserPlus, Pencil, Trash2, AlertTriangle,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  listarTrabajadores, agregarTrabajador,
  eliminarTrabajador, actualizarTrabajador,
} from '../../services/sedeService';
import type { Trabajador, FuncionTrabajador } from '../../types';
import { SkeletonCard, SkeletonRow } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { useSede } from '../../context/SedeContext';

const FUNCIONES: FuncionTrabajador[] = [
  'Limpieza', 'Cajero/a', 'Portero/a',
  'Dependiente de confitería', 'Colaborador multifuncional',
];
const TURNOS: Trabajador['turno'][] = ['Mañana', 'Tarde', 'Noche', 'Rotativo'];

const TURNO_CLASES: Record<string, string> = {
  'Mañana':   'bg-yellow-50 text-yellow-700 border-yellow-200',
  'Tarde':    'bg-orange-50 text-orange-700 border-orange-200',
  'Noche':    'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Rotativo': 'bg-purple-50 text-accent-purple border-accent-purple/30',
};

const POR_PAGINA = 10;

// Esquema de validación del formulario de trabajador
const schema = z.object({
  nombreCompleto: z.string().trim().min(5, 'Nombre completo requerido (mín. 5 caracteres).'),
  dni:            z.string().trim().regex(/^\d{8}$/, 'DNI debe tener exactamente 8 dígitos.'),
  funcion:        z.enum(['Limpieza','Cajero/a','Portero/a','Dependiente de confitería','Colaborador multifuncional'] as [FuncionTrabajador, ...FuncionTrabajador[]], {
    errorMap: () => ({ message: 'Selecciona una función.' }),
  }),
  turno:          z.enum(['Mañana','Tarde','Noche','Rotativo'] as [Trabajador['turno'], ...Trabajador['turno'][]], {
    errorMap: () => ({ message: 'Selecciona un turno.' }),
  }),
  activo:         z.boolean().optional(),
});
type FormValues = z.infer<typeof schema>;

export default function PersonalPage() {
  const { usuario } = useAuth();
  const { mostrar } = useToast();
  const { sedeActivaId } = useSede();
  const sedeId = sedeActivaId;

  const [todos,         setTodos]         = useState<Trabajador[]>([]);
  const [cargando,      setCargando]      = useState(true);
  const [busqueda,      setBusqueda]      = useState('');
  const [funcion,       setFuncion]       = useState<FuncionTrabajador | ''>('');
  const [pagina,        setPagina]        = useState(1);
  const [filtrosOpen,   setFiltrosOpen]   = useState(false);
  // Modales
  const [modalForm,     setModalForm]     = useState(false);
  const [modalEliminar, setModalEliminar] = useState<Trabajador | null>(null);
  const [editando,      setEditando]      = useState<Trabajador | null>(null);
  const [guardando,     setGuardando]     = useState(false);
  const [eliminando,    setEliminando]    = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const cargar = () => {
    if (!sedeId) return;
    listarTrabajadores(sedeId).then(setTodos).finally(() => setCargando(false));
  };
  useEffect(cargar, [sedeId]);
  useEffect(() => { setPagina(1); }, [busqueda, funcion]);

  const filtrados = todos
    .filter((t) => !funcion  || t.funcion === funcion)
    .filter((t) => !busqueda || t.nombreCompleto.toLowerCase().includes(busqueda.toLowerCase()));

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const pagActual    = filtrados.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);
  const hayFiltros   = !!(busqueda || funcion);

  // Abrir modal para añadir
  const abrirAgregar = () => {
    setEditando(null);
    reset({ nombreCompleto: '', dni: '', funcion: 'Cajero/a', turno: 'Mañana' });
    setModalForm(true);
  };

  // Abrir modal para editar
  const abrirEditar = (t: Trabajador) => {
    setEditando(t);
    reset({ nombreCompleto: t.nombreCompleto, dni: t.dni, funcion: t.funcion, turno: t.turno, activo: t.activo });
    setModalForm(true);
  };

  // Guardar (nuevo o edición)
  const onGuardar = async (values: FormValues) => {
    setGuardando(true);
    try {
      if (editando) {
        const actualizado: Trabajador = {
          ...editando,
          nombreCompleto: values.nombreCompleto,
          dni:            values.dni,
          funcion:        values.funcion,
          turno:          values.turno,
          activo:         values.activo ?? editando.activo,
        };
        await actualizarTrabajador(actualizado);
        setTodos((p) => p.map((t) => t.id === actualizado.id ? actualizado : t));
        mostrar('Trabajador actualizado correctamente.', 'exito');
      } else {
        const nuevo: Trabajador = {
          id:             `trab-${sedeId}-${Date.now()}`,
          sedeId,
          nombreCompleto: values.nombreCompleto,
          dni:            values.dni,
          funcion:        values.funcion,
          turno:          values.turno,
          activo:         true,
        };
        await agregarTrabajador(nuevo);
        setTodos((p) => [...p, nuevo]);
        mostrar('Trabajador añadido correctamente.', 'exito');
      }
      setModalForm(false);
    } catch {
      mostrar('Error al guardar el trabajador.', 'error');
    } finally {
      setGuardando(false);
    }
  };

  // Eliminar
  const confirmarEliminar = async () => {
    if (!modalEliminar) return;
    setEliminando(true);
    try {
      await eliminarTrabajador(modalEliminar.id);
      setTodos((p) => p.filter((t) => t.id !== modalEliminar.id));
      mostrar('Trabajador eliminado.', 'exito');
      setModalEliminar(null);
    } catch {
      mostrar('Error al eliminar el trabajador.', 'error');
    } finally {
      setEliminando(false);
    }
  };

  // ── Render tarjeta móvil ──────────────────────────────
  const TarjetaMobile = ({ t }: { t: Trabajador }) => (
    <div className="bg-white rounded-2xl border border-app-border shadow-sm p-4">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0 font-bold text-primary text-sm">
          {t.nombreCompleto.charAt(0)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-app-text text-sm truncate">{t.nombreCompleto}</p>
          <p className="text-xs text-app-muted">DNI: {t.dni}</p>
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-semibold">{t.funcion}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-semibold border ${TURNO_CLASES[t.turno]}`}>{t.turno}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-semibold border
              ${t.activo ? 'bg-green-50 text-accent-green border-accent-green/30' : 'bg-red-50 text-accent-crimson border-accent-crimson/30'}`}>
              {t.activo ? 'Activo' : 'Inactivo'}
            </span>
          </div>
        </div>
        {/* Acciones */}
        <div className="flex flex-col gap-1 shrink-0">
          <button onClick={() => abrirEditar(t)}
            className="p-2 rounded-lg text-primary-light hover:bg-primary/10 transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center"
            aria-label={`Editar ${t.nombreCompleto}`}>
            <Pencil size={15} />
          </button>
          <button onClick={() => setModalEliminar(t)}
            className="p-2 rounded-lg text-accent-crimson hover:bg-red-50 transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center"
            aria-label={`Eliminar ${t.nombreCompleto}`}>
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="animate-fade-in">
      {/* Encabezado */}
      <div className="mb-5 flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-app-text flex items-center gap-2">
            <Users size={22} className="text-primary shrink-0" />
            Personal de la sede
          </h1>
          <p className="text-app-muted text-sm mt-0.5">{todos.length} trabajadores registrados</p>
        </div>
        <Button variante="primary" icono={<UserPlus size={16} />} onClick={abrirAgregar}>
          <span className="hidden sm:inline">Añadir trabajador</span>
          <span className="sm:hidden">Añadir</span>
        </Button>
      </div>

      {/* Barra de búsqueda + filtros */}
      <div className="bg-white rounded-2xl border border-app-border shadow-sm p-3 sm:p-4 mb-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted" />
            <input type="search" placeholder="Buscar por nombre…"
              value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 text-sm border-2 border-app-border rounded-xl
                focus:outline-none focus:border-primary min-h-[44px]"
              aria-label="Buscar trabajadores" />
          </div>
          <button onClick={() => setFiltrosOpen((v) => !v)} aria-expanded={filtrosOpen}
            className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border-2 text-sm
              font-semibold transition-colors min-h-[44px] min-w-[44px]
              ${filtrosOpen || hayFiltros ? 'border-primary bg-primary/5 text-primary' : 'border-app-border text-app-muted hover:border-primary/40'}`}>
            <SlidersHorizontal size={16} />
            <span className="hidden sm:inline">Filtros</span>
          </button>
        </div>

        <div className={`overflow-hidden transition-all duration-200 ${filtrosOpen ? 'max-h-32 mt-3' : 'max-h-0'}`}>
          <div className="flex flex-col sm:flex-row gap-2">
            <select value={funcion} onChange={(e) => setFuncion(e.target.value as FuncionTrabajador | '')}
              className="flex-1 text-sm border-2 border-app-border rounded-xl px-3 py-2.5
                focus:outline-none focus:border-primary bg-white min-h-[44px]">
              <option value="">Todas las funciones</option>
              {FUNCIONES.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
            {hayFiltros && (
              <button onClick={() => { setBusqueda(''); setFuncion(''); }}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-semibold
                  text-accent-crimson border-2 border-accent-crimson/30 rounded-xl hover:bg-red-50 min-h-[44px]">
                <X size={15} /> Limpiar
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="text-xs text-app-muted mb-3 font-medium px-1">
        {filtrados.length} resultado{filtrados.length !== 1 ? 's' : ''}
      </p>

      {/* Vista MÓVIL — cards */}
      <div className="md:hidden flex flex-col gap-3">
        {cargando
          ? [1,2,3].map((i) => <SkeletonCard key={i} />)
          : pagActual.length === 0
            ? <div className="bg-white rounded-2xl border border-app-border shadow-sm">
                <EmptyState icono={Users} titulo="Sin resultados" descripcion="Ajusta los filtros o añade un trabajador." />
              </div>
            : pagActual.map((t) => <TarjetaMobile key={t.id} t={t} />)}
      </div>

      {/* Vista ESCRITORIO — tabla */}
      <div className="hidden md:block bg-white rounded-2xl border border-app-border shadow-sm overflow-x-auto">
        <table className="w-full text-sm" role="table">
          <thead>
            <tr className="border-b border-app-border bg-app-bg text-xs font-bold text-app-muted uppercase tracking-wide">
              {['Nombre completo','DNI','Función','Turno','Estado','Acciones'].map((h) => (
                <th key={h} className="px-4 py-3 text-left whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cargando
              ? [1,2,3,4,5].map((i) => <SkeletonRow key={i} columnas={6} />)
              : pagActual.length === 0
                ? <tr><td colSpan={6}>
                    <EmptyState icono={Users} titulo="Sin resultados" descripcion="Ajusta los filtros o añade un trabajador." />
                  </td></tr>
                : pagActual.map((t) => (
                  <tr key={t.id} className="border-b border-app-border hover:bg-primary/5 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 font-bold text-primary text-xs">
                          {t.nombreCompleto.charAt(0)}
                        </div>
                        <span className="font-semibold text-app-text text-sm">{t.nombreCompleto}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-app-muted font-mono">{t.dni}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-semibold whitespace-nowrap">{t.funcion}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold border whitespace-nowrap ${TURNO_CLASES[t.turno]}`}>{t.turno}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold border
                        ${t.activo ? 'bg-green-50 text-accent-green border-accent-green/30' : 'bg-red-50 text-accent-crimson border-accent-crimson/30'}`}>
                        {t.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button onClick={() => abrirEditar(t)}
                          className="p-1.5 rounded-lg text-primary-light hover:bg-primary/10 transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center"
                          aria-label={`Editar ${t.nombreCompleto}`}>
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => setModalEliminar(t)}
                          className="p-1.5 rounded-lg text-accent-crimson hover:bg-red-50 transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center"
                          aria-label={`Eliminar ${t.nombreCompleto}`}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      {/* Paginación */}
      {totalPaginas > 1 && (
        <div className="flex items-center justify-between mt-4 flex-wrap gap-2">
          <p className="text-xs text-app-muted">Página {pagina} de {totalPaginas}</p>
          <div className="flex gap-2">
            <button onClick={() => setPagina((p) => Math.max(1, p - 1))} disabled={pagina <= 1}
              className="flex items-center gap-1 px-3 py-2 rounded-xl border-2 border-app-border text-sm font-semibold
                text-app-muted hover:border-primary disabled:opacity-40 min-h-[44px]">
              <ChevronLeft size={15} /> <span className="hidden sm:inline">Anterior</span>
            </button>
            <button onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))} disabled={pagina >= totalPaginas}
              className="flex items-center gap-1 px-3 py-2 rounded-xl border-2 border-app-border text-sm font-semibold
                text-app-muted hover:border-primary disabled:opacity-40 min-h-[44px]">
              <span className="hidden sm:inline">Siguiente</span> <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* ── Modal: Añadir / Editar trabajador ──────────── */}
      <Modal
        abierto={modalForm}
        onCerrar={() => setModalForm(false)}
        titulo={editando ? 'Editar trabajador' : 'Añadir trabajador'}
        tamano="sm"
      >
        <form onSubmit={handleSubmit(onGuardar)} noValidate className="flex flex-col gap-4">
          <Input etiqueta="Nombre completo" placeholder="María García López" requerido
            error={errors.nombreCompleto?.message} {...register('nombreCompleto')} />
          <Input etiqueta="DNI" inputMode="numeric" placeholder="12345678"
            maxLength={8} ayuda="8 dígitos numéricos" requerido
            onKeyDown={(e) => { if (!/[\d]/.test(e.key) && !['Backspace','Delete','Tab','ArrowLeft','ArrowRight','Home','End'].includes(e.key)) e.preventDefault(); }}
            onPaste={(e) => { e.preventDefault(); const t = e.clipboardData.getData('text').replace(/\D/g,'').slice(0,8); (e.target as HTMLInputElement).value = t; }}
            error={errors.dni?.message} {...register('dni', { onChange: (e) => { e.target.value = e.target.value.replace(/\D/g,'').slice(0,8); } })} />
          <Select etiqueta="Función" requerido
            opciones={FUNCIONES.map((f) => ({ valor: f, texto: f }))}
            error={errors.funcion?.message} {...register('funcion')} />
          <Select etiqueta="Turno" requerido
            opciones={TURNOS.map((t) => ({ valor: t, texto: t }))}
            error={errors.turno?.message} {...register('turno')} />
          {/* Campo estado solo visible al editar */}
          {editando && (
            <div className="flex items-center gap-3">
              <label className="text-sm font-semibold text-app-text">Estado</label>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" {...register('activo')} className="sr-only peer"
                  defaultChecked={editando.activo} />
                <div className="w-11 h-6 bg-app-border rounded-full peer
                  peer-checked:bg-accent-green
                  after:content-[''] after:absolute after:top-[2px] after:left-[2px]
                  after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all
                  peer-checked:after:translate-x-full" />
                <span className="ml-2 text-sm text-app-muted">Activo</span>
              </label>
            </div>
          )}
          <div className="flex gap-3 justify-end flex-wrap pt-1">
            <Button variante="ghost" tamano="sm" type="button" onClick={() => setModalForm(false)}>
              Cancelar
            </Button>
            <Button variante="primary" tamano="sm" type="submit" cargando={guardando}
              icono={editando ? <Pencil size={15} /> : <UserPlus size={15} />}>
              {editando ? 'Guardar cambios' : 'Añadir trabajador'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Modal: Confirmar eliminación ───────────────── */}
      <Modal
        abierto={!!modalEliminar}
        onCerrar={() => setModalEliminar(null)}
        titulo="Eliminar trabajador"
        tamano="sm"
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3 p-3 bg-red-50 border border-accent-crimson/20 rounded-xl">
            <AlertTriangle size={20} className="text-accent-crimson shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-accent-crimson mb-1">¿Eliminar este trabajador?</p>
              <p className="text-xs text-app-muted">
                <strong className="text-app-text">{modalEliminar?.nombreCompleto}</strong> —
                DNI: {modalEliminar?.dni} — {modalEliminar?.funcion}
              </p>
              <p className="text-xs text-app-muted mt-1">Esta acción no se puede deshacer.</p>
            </div>
          </div>
          <div className="flex gap-3 justify-end flex-wrap">
            <Button variante="ghost" tamano="sm" onClick={() => setModalEliminar(null)}>
              Cancelar
            </Button>
            <Button variante="danger" tamano="sm" cargando={eliminando} onClick={confirmarEliminar}
              icono={<Trash2 size={15} />}>
              Eliminar
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
