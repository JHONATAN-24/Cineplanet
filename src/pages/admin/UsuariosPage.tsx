// ============================================================
// Gestión de Usuarios — Admin: solo Responsable de sede
// ============================================================
import { useEffect, useState } from 'react';
import { Users, UserPlus, Shield, ToggleLeft, ToggleRight, Loader2, Edit2 } from 'lucide-react';
import {
  listarUsuarios, crearUsuario, toggleActivoUsuario,
} from '../../services/usuarioService';
import { listarSedes } from '../../services/sedeService';
import { KEYS, leerLS, actualizarItemEnLS } from '../../services/storageService';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { Input, Select } from '../../components/ui/Input';
import type { Usuario, Sede } from '../../types';
import { formatearFecha } from '../../utils/format';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

// Solo responsables_sede
const schema = z.object({
  nombre:   z.string().trim().min(5, 'Nombre completo requerido.'),
  dni:      z.string().trim().regex(/^\d{8}$/, 'DNI de 8 dígitos.'),
  correo:   z.string().trim().email('Correo inválido.'),
  telefono: z.string().trim().regex(/^9\d{8}$/, '9 dígitos, inicia con 9.'),
  password: z.string().min(6, 'Mínimo 6 caracteres.'),
  sedeId:   z.string().min(1, 'Selecciona la sede asignada.'),
});
type FormValues = z.infer<typeof schema>;

export default function UsuariosPage() {
  const { mostrar } = useToast();
  const { usuario: yo } = useAuth();
  const [responsables, setResponsables] = useState<Usuario[]>([]);
  const [sedes,        setSedes]        = useState<Sede[]>([]);
  const [cargando,     setCargando]     = useState(true);
  const [modalNuevo,   setModalNuevo]   = useState(false);
  const [modalSede,    setModalSede]    = useState<{ usuario: Usuario } | null>(null);
  const [nuevaSedeId,  setNuevaSedeId]  = useState('');
  const [procesando,   setProcesando]   = useState<string | null>(null);
  const [errCrear,     setErrCrear]     = useState<string | null>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const cargar = async () => {
    setCargando(true);
    const [usuarios, s] = await Promise.all([listarUsuarios(), listarSedes()]);
    setResponsables(usuarios.filter((u) => u.rol === 'responsable_sede'));
    setSedes(s);
    setCargando(false);
  };
  useEffect(() => { cargar(); }, []);

  const sedePorId = (id?: string) => sedes.find((s) => s.id === id);
  const tieneResponsable = (sedeId: string) =>
    responsables.some((u) => u.sedeId === sedeId && u.activo);

  const onCrear = async (values: FormValues) => {
    setErrCrear(null);
    // Verificar sede con responsable activo
    if (tieneResponsable(values.sedeId)) {
      setErrCrear('Esa sede ya tiene un responsable activo. Desactívalo antes de asignar uno nuevo.');
      return;
    }
    try {
      const nuevo = await crearUsuario({
        nombre: values.nombre, correo: values.correo,
        passwordHash: values.password, rol: 'responsable_sede',
        sedeId: values.sedeId, activo: true,
      });
      setResponsables((p) => [...p, nuevo]);
      mostrar(`Responsable "${nuevo.nombre}" creado.`, 'exito');
      setModalNuevo(false); reset();
    } catch (err) {
      setErrCrear(err instanceof Error ? err.message : 'Error al crear.');
    }
  };

  const handleToggle = async (u: Usuario) => {
    setProcesando(u.id);
    try {
      const act = await toggleActivoUsuario(u.id);
      setResponsables((p) => p.map((x) => x.id === act.id ? act : x));
      mostrar(`"${act.nombre}" ${act.activo ? 'activado' : 'desactivado'}.`, 'exito');
    } catch { mostrar('Error.', 'error'); }
    finally { setProcesando(null); }
  };

  const handleEditarSede = async () => {
    if (!modalSede || !nuevaSedeId) return;
    const u = modalSede.usuario;
    // Verificar conflicto
    if (tieneResponsable(nuevaSedeId) && responsables.find((r) => r.sedeId === nuevaSedeId && r.id !== u.id)) {
      mostrar('Esa sede ya tiene un responsable activo.', 'error');
      return;
    }
    const actualizado: Usuario = { ...u, sedeId: nuevaSedeId };
    actualizarItemEnLS<Usuario>(KEYS.usuarios, actualizado);
    setResponsables((p) => p.map((x) => x.id === actualizado.id ? actualizado : x));
    mostrar('Sede asignada actualizada.', 'exito');
    setModalSede(null);
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-5 flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-app-text flex items-center gap-2">
            <Users size={22} className="text-primary shrink-0" /> Gestión de usuarios
          </h1>
          <p className="text-app-muted text-sm mt-0.5">{responsables.length} responsables de sede</p>
        </div>
        <Button variante="primary" icono={<UserPlus size={16} />} onClick={() => { setErrCrear(null); setModalNuevo(true); }}>
          <span className="hidden sm:inline">Nuevo responsable</span>
          <span className="sm:hidden">Nuevo</span>
        </Button>
      </div>

      {/* Vista MÓVIL */}
      <div className="md:hidden flex flex-col gap-3">
        {cargando ? <p className="text-center py-8 text-app-muted text-sm">Cargando…</p> :
          responsables.length === 0 ? (
            <div className="bg-white rounded-2xl border border-app-border shadow-sm p-10 text-center">
              <p className="text-app-muted text-sm">No hay responsables de sede registrados aún.</p>
            </div>
          ) : responsables.map((u) => {
            const sede = sedePorId(u.sedeId);
            return (
              <div key={u.id} className="bg-white rounded-2xl border border-app-border shadow-sm p-4">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-9 h-9 rounded-full bg-teal-100 flex items-center justify-center shrink-0 font-bold text-accent-teal text-sm">
                    {u.nombre.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-app-text text-sm truncate">{u.nombre}</p>
                    <p className="text-xs text-app-muted truncate">{u.correo}</p>
                    <p className="text-xs text-primary-light font-semibold mt-0.5">{sede?.nombre ?? '—'}</p>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border shrink-0
                    ${u.activo ? 'bg-green-50 text-accent-green border-accent-green/30' : 'bg-red-50 text-accent-crimson border-accent-crimson/30'}`}>
                    {u.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <button onClick={() => { setModalSede({ usuario: u }); setNuevaSedeId(u.sedeId ?? ''); }}
                    className="flex items-center gap-1.5 text-xs font-semibold text-primary-light hover:underline min-h-[36px]">
                    <Edit2 size={13} /> Cambiar sede
                  </button>
                  <button onClick={() => handleToggle(u)} disabled={!!procesando}
                    className="flex items-center gap-1.5 text-xs font-semibold text-app-muted hover:text-primary-light min-h-[36px] disabled:opacity-40">
                    {procesando === u.id ? <Loader2 size={14} className="animate-spin" /> :
                      u.activo ? <ToggleRight size={16} className="text-accent-green" /> : <ToggleLeft size={16} />}
                    {u.activo ? 'Desactivar' : 'Activar'}
                  </button>
                </div>
              </div>
            );
          })}
      </div>

      {/* Vista ESCRITORIO */}
      <div className="hidden md:block bg-white rounded-2xl border border-app-border shadow-sm overflow-x-auto">
        <table className="w-full text-sm" role="table">
          <thead>
            <tr className="border-b border-app-border bg-app-bg text-xs font-bold text-app-muted uppercase tracking-wide">
              {['Responsable','Sede asignada','Estado','Desde','Acciones'].map((h) => (
                <th key={h} className="px-5 py-3 text-left whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cargando ? (
              <tr><td colSpan={5} className="text-center py-8 text-app-muted text-sm">Cargando…</td></tr>
            ) : responsables.length === 0 ? (
              <tr><td colSpan={5} className="text-center py-8 text-app-muted text-sm">Sin responsables registrados.</td></tr>
            ) : responsables.map((u) => {
              const sede = sedePorId(u.sedeId);
              return (
                <tr key={u.id} className="border-b border-app-border hover:bg-app-bg">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center shrink-0 font-bold text-accent-teal text-xs">
                        {u.nombre.charAt(0)}
                      </div>
                      <div>
                        <p className="font-semibold text-app-text text-sm">{u.nombre}</p>
                        <p className="text-xs text-app-muted">{u.correo}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-sm font-semibold text-primary-light">{sede?.nombre ?? '—'}</p>
                    <p className="text-xs text-app-muted">{sede?.ciudad}, {sede?.departamento}</p>
                  </td>
                  <td className="px-5 py-4">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border
                      ${u.activo ? 'bg-green-50 text-accent-green border-accent-green/30' : 'bg-red-50 text-accent-crimson border-accent-crimson/30'}`}>
                      {u.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-xs text-app-muted">{formatearFecha(u.fechaCreacion)}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <button onClick={() => { setModalSede({ usuario: u }); setNuevaSedeId(u.sedeId ?? ''); }}
                        className="flex items-center gap-1.5 text-xs font-semibold text-primary-light hover:underline min-h-[44px]">
                        <Edit2 size={14} /> Sede
                      </button>
                      <button onClick={() => handleToggle(u)} disabled={!!procesando}
                        className="flex items-center gap-1.5 text-xs font-semibold text-app-muted hover:text-primary-light min-h-[44px] disabled:opacity-40">
                        {procesando === u.id ? <Loader2 size={16} className="animate-spin" /> :
                          u.activo ? <ToggleRight size={18} className="text-accent-green" /> : <ToggleLeft size={18} />}
                        {u.activo ? 'Desactivar' : 'Activar'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal nuevo responsable */}
      <Modal abierto={modalNuevo} onCerrar={() => { setModalNuevo(false); reset(); setErrCrear(null); }}
        titulo="Nuevo Responsable de sede" tamano="md">
        <form onSubmit={handleSubmit(onCrear)} noValidate className="flex flex-col gap-4">
          {errCrear && (
            <div role="alert" className="p-3 bg-red-50 border border-accent-crimson/30 rounded-xl text-xs text-accent-crimson flex items-center gap-2">
              <Shield size={14} className="shrink-0" /> {errCrear}
            </div>
          )}
          <Input etiqueta="Nombre completo" placeholder="Ana García López" requerido
            error={errors.nombre?.message} {...register('nombre')} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input etiqueta="DNI" inputMode="numeric" placeholder="12345678" requerido
              maxLength={8} ayuda="8 dígitos numéricos"
              onKeyDown={(e) => { if (!/[\d]/.test(e.key) && !['Backspace','Delete','Tab','ArrowLeft','ArrowRight','Home','End'].includes(e.key)) e.preventDefault(); }}
              onPaste={(e) => { e.preventDefault(); const t = e.clipboardData.getData('text').replace(/\D/g,'').slice(0,8); (e.target as HTMLInputElement).value = t; }}
              error={errors.dni?.message} {...register('dni', { onChange: (e) => { e.target.value = e.target.value.replace(/\D/g,'').slice(0,8); } })} />
            <Input etiqueta="Teléfono" type="tel" inputMode="numeric" placeholder="987654321" requerido
              maxLength={9} ayuda="9 dígitos, inicia con 9"
              onKeyDown={(e) => { if (!/[\d]/.test(e.key) && !['Backspace','Delete','Tab','ArrowLeft','ArrowRight','Home','End'].includes(e.key)) e.preventDefault(); }}
              onPaste={(e) => { e.preventDefault(); const t = e.clipboardData.getData('text').replace(/\D/g,'').slice(0,9); (e.target as HTMLInputElement).value = t; }}
              error={errors.telefono?.message} {...register('telefono', { onChange: (e) => { e.target.value = e.target.value.replace(/\D/g,'').slice(0,9); } })} />
          </div>
          <Input etiqueta="Correo electrónico" type="email" inputMode="email" placeholder="responsable@correo.com" requerido
            error={errors.correo?.message} {...register('correo')} />
          <Input etiqueta="Contraseña temporal" type="password" placeholder="Mínimo 6 caracteres" requerido
            error={errors.password?.message} {...register('password')} />
          <Select etiqueta="Sede asignada" placeholder="Selecciona la sede" requerido
            error={errors.sedeId?.message}
            opciones={sedes.map((s) => ({
              valor: s.id,
              texto: `${s.nombre}${tieneResponsable(s.id) ? ' ⚠ Ya tiene responsable' : ''}`,
            }))}
            {...register('sedeId')} />
          <div className="flex gap-3 justify-end flex-wrap pt-1">
            <Button variante="ghost" tamano="sm" type="button" onClick={() => { setModalNuevo(false); reset(); }}>Cancelar</Button>
            <Button variante="primary" tamano="sm" type="submit" icono={<UserPlus size={15} />}>Crear responsable</Button>
          </div>
        </form>
      </Modal>

      {/* Modal editar sede */}
      <Modal abierto={!!modalSede} onCerrar={() => setModalSede(null)} titulo="Cambiar sede asignada" tamano="sm">
        <div className="flex flex-col gap-4">
          <p className="text-sm text-app-muted">
            Cambia la sede asignada a <strong className="text-app-text">{modalSede?.usuario.nombre}</strong>.
          </p>
          <Select etiqueta="Nueva sede" value={nuevaSedeId} onChange={(e) => setNuevaSedeId(e.target.value)}
            opciones={sedes.map((s) => ({
              valor: s.id,
              texto: `${s.nombre}${tieneResponsable(s.id) && s.id !== modalSede?.usuario.sedeId ? ' ⚠ Tiene responsable' : ''}`,
            }))} />
          <div className="flex gap-3 justify-end">
            <Button variante="ghost" tamano="sm" onClick={() => setModalSede(null)}>Cancelar</Button>
            <Button variante="primary" tamano="sm" onClick={handleEditarSede} disabled={!nuevaSedeId}>Guardar</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
