// ============================================================
// LoginPage — Iniciar sesión + Registrarse
// ============================================================
import { useEffect, useState, forwardRef, type InputHTMLAttributes } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ChevronRight, AlertCircle, UserPlus, LogIn, Eye, EyeOff,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  loginSchema, registroSchema,
  type LoginValues, type RegistroValues,
} from '../../utils/validators';
import { registrarCliente } from '../../services/usuarioService';
import Button from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import DecorativeBanner from '../../components/layout/DecorativeBanner';
import LogoCineplanet from '../../components/layout/LogoCineplanet';

// ── Usuarios demo ─────────────────────────────────────────────
const USUARIOS_DEMO = [
  { correo: 'cliente@demo.com',  rol: 'Cliente Final' },
  { correo: 'sede@demo.com',     rol: 'Responsable de sede' },
  { correo: 'admin@demo.com',    rol: 'Administrador' },
  { correo: 'empleado@demo.com', rol: 'Empleado (Taquilla)' },
];

// ── Campo de contraseña con ojo — FUERA del componente padre ──
// Usar forwardRef es obligatorio para que react-hook-form pueda
// registrar el ref del input sin desmontar el elemento al re-render.
interface CampoPasswordProps extends InputHTMLAttributes<HTMLInputElement> {
  etiqueta: string;
  mostrarPassword: boolean;
  onToggleVer: () => void;
  errorMsg?: string;
}

const CampoPassword = forwardRef<HTMLInputElement, CampoPasswordProps>(
  ({ etiqueta, mostrarPassword, onToggleVer, errorMsg, ...rest }, ref) => (
    <div className="w-full">
      <label className="block text-sm font-semibold text-app-text mb-1.5">
        {etiqueta} <span className="text-accent-crimson ml-1">*</span>
      </label>
      <div className="relative">
        <input
          ref={ref}
          type={mostrarPassword ? 'text' : 'password'}
          aria-invalid={!!errorMsg}
          className={`w-full rounded-xl border-2 px-4 py-2.5 pr-11 text-sm text-app-text
            placeholder:text-app-muted/60 bg-white transition-colors
            focus:outline-none focus:ring-2 focus:ring-primary/30
            ${errorMsg ? 'border-accent-crimson' : 'border-app-border focus:border-primary'}`}
          {...rest}
        />
        <button
          type="button"
          onClick={onToggleVer}
          aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-app-muted hover:text-app-text transition-colors p-1"
        >
          {mostrarPassword ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
      {errorMsg && (
        <p role="alert" className="text-xs text-accent-crimson mt-1 flex items-center gap-1">
          <AlertCircle size={13} /> {errorMsg}
        </p>
      )}
    </div>
  )
);
CampoPassword.displayName = 'CampoPassword';

// ── Tipos de tab ──────────────────────────────────────────────
type Tab = 'login' | 'registro';

// ── Componente principal ──────────────────────────────────────
export default function LoginPage() {
  const { login, sesion, cargando, error, limpiarError } = useAuth();
  const { mostrar } = useToast();
  const navigate = useNavigate();
  // Permite llegar con ?tab=registro desde el botón "Únete" del landing
  const [searchParams] = useSearchParams();
  const [tab,          setTab]          = useState<Tab>(
    searchParams.get('tab') === 'registro' ? 'registro' : 'login'
  );
  const [registrando,  setRegistrando]  = useState(false);
  const [errorReg,     setErrorReg]     = useState<string | null>(null);
  // Estado de visibilidad de contraseñas — solo controla type="text/password"
  const [verPass,      setVerPass]      = useState(false);
  const [verPassReg,   setVerPassReg]   = useState(false);
  const [verConfirmar, setVerConfirmar] = useState(false);

  const {
    register: regLogin, handleSubmit: handleLogin, setValue,
    formState: { errors: errLogin },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  const {
    register: regReg, handleSubmit: handleReg, reset: resetReg,
    formState: { errors: errReg },
  } = useForm<RegistroValues>({ resolver: zodResolver(registroSchema) });

  // Redirigir según rol
  // Los clientes vuelven al LandingPage; otros roles van a su panel
  useEffect(() => {
    if (!sesion) return;
    const destinos: Record<string, string> = {
      cliente: '/', responsable_sede: '/sede', administrador: '/admin', empleado: '/empleado',
    };
    navigate(destinos[sesion.usuario.rol] ?? '/', { replace: true });
  }, [sesion, navigate]);

  const onLogin = async (v: LoginValues) => { limpiarError(); await login(v); };

  const onRegistro = async (v: RegistroValues) => {
    setErrorReg(null); setRegistrando(true);
    try {
      await registrarCliente({ nombre: v.nombre, correo: v.correo, password: v.password });
      mostrar('¡Cuenta creada! Ahora puedes iniciar sesión.', 'exito');
      resetReg(); setTab('login'); setValue('correo', v.correo);
    } catch (err) {
      setErrorReg(err instanceof Error ? err.message : 'Error al crear la cuenta.');
    } finally { setRegistrando(false); }
  };

  const usarDemo = (correo: string) => {
    setTab('login'); setValue('correo', correo); setValue('password', '123456');
  };

  const cambiarTab = (t: Tab) => { limpiarError(); setErrorReg(null); setTab(t); };

  return (
    <div className="min-h-screen bg-app-bg flex flex-col lg:flex-row">

      {/* ── Panel decorativo lg+ ──────────────────────────── */}
      <div className="hidden lg:flex flex-col justify-between bg-primary-dark w-[45%] xl:w-[42%] p-10 xl:p-14 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
          {Array.from({ length: 6 }).map((_, r) =>
            Array.from({ length: 4 }).map((_, c) => (
              <div key={`${r}-${c}`} className="absolute rounded-2xl opacity-10"
                style={{
                  width: 90, height: 90, left: c * 130 - 30, top: r * 110 - 20,
                  backgroundColor: ['#B5127F','#CB2054','#D1592B','#DE9430','#FAE93F','#9CC450','#30A67D','#15A9B8'][(r + c) % 8],
                  transform: 'skewX(-10deg)',
                }} />
            ))
          )}
        </div>

        <LogoCineplanet dark size="lg" />

        <div className="relative z-10">
          <h1 className="text-3xl xl:text-4xl font-extrabold text-white mb-4 leading-tight">
            Mesa de Servicios<br />
            <span className="text-accent-yellow">Cineplanet</span>
          </h1>
          <p className="text-white/70 text-base xl:text-lg mb-8 leading-relaxed">
            Gestiona incidencias de cobros no reflejados y sigue el estado en tiempo real.
          </p>
          <ul className="flex flex-col gap-3">
            {[
              '✓ Conciliación automática en < 15 minutos',
              '✓ Seguimiento en tiempo real del ticket',
              '✓ Reembolso o reemisión de entrada + QR',
            ].map((t) => (
              <li key={t} className="text-white/80 text-sm font-medium">{t}</li>
            ))}
          </ul>
        </div>

        <DecorativeBanner className="h-8 mt-6 relative z-10" />
      </div>

      {/* ── Panel del formulario ──────────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 lg:p-10 min-h-screen lg:min-h-0">

        {/* Logo + franja solo en móvil */}
        <div className="flex flex-col items-center mb-6 lg:hidden">
          <LogoCineplanet size="lg" />
          <DecorativeBanner className="h-5 mt-3 w-40" />
          <p className="text-app-muted text-xs mt-2 font-medium">Mesa de Servicios</p>
        </div>

        <div className="w-full max-w-sm sm:max-w-md">

          {/* Tabs */}
          <div className="flex bg-white rounded-2xl border border-app-border shadow-sm mb-4 p-1 gap-1">
            {(['login', 'registro'] as Tab[]).map((t) => (
              <button key={t} onClick={() => cambiarTab(t)}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold
                  transition-all min-h-[44px]
                  ${tab === t ? 'bg-primary text-white shadow-sm' : 'text-app-muted hover:text-app-text hover:bg-app-bg'}`}
                aria-selected={tab === t} role="tab">
                {t === 'login' ? <LogIn size={16} /> : <UserPlus size={16} />}
                {t === 'login' ? 'Iniciar sesión' : 'Registrarse'}
              </button>
            ))}
          </div>

          {/* ── Tab: Iniciar sesión ───────────────────────── */}
          {tab === 'login' && (
            <div className="animate-fade-in space-y-4">
              <div className="bg-white rounded-2xl border border-app-border shadow-sm p-6 sm:p-8">
                <h2 className="text-xl sm:text-2xl font-extrabold text-app-text mb-1">Iniciar sesión</h2>
                <p className="text-app-muted text-sm mb-5">Accede al portal de servicios de Cineplanet</p>

                {error && (
                  <div role="alert" className="mb-4 p-3 bg-red-50 border border-accent-crimson/30 rounded-xl flex items-start gap-2 text-sm text-accent-crimson">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" /><span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleLogin(onLogin)} noValidate className="flex flex-col gap-4">
                  <Input
                    etiqueta="Correo electrónico"
                    type="email" inputMode="email"
                    autoComplete="email"
                    placeholder="tu@correo.com"
                    requerido
                    error={errLogin.correo?.message}
                    {...regLogin('correo')}
                  />

                  <CampoPassword
                    etiqueta="Contraseña"
                    placeholder="••••••"
                    autoComplete="current-password"
                    mostrarPassword={verPass}
                    onToggleVer={() => setVerPass((v) => !v)}
                    errorMsg={errLogin.password?.message}
                    {...regLogin('password')}
                  />

                  <Button type="submit" variante="primary" tamano="lg" fullWidth cargando={cargando}
                    iconoDerecha={!cargando ? <ChevronRight size={18} /> : undefined}
                    className="mt-1">
                    {cargando ? 'Verificando...' : 'Ingresar'}
                  </Button>
                </form>

                <p className="text-center text-xs text-app-muted mt-4">
                  ¿Aún no tienes cuenta?{' '}
                  <button onClick={() => cambiarTab('registro')} className="text-primary-light font-bold hover:underline">
                    Regístrate gratis
                  </button>
                </p>
              </div>

              {/* Usuarios demo */}
              <div className="bg-white rounded-2xl border border-app-border shadow-sm p-4 sm:p-5">
                <p className="text-xs font-bold text-app-muted uppercase tracking-wide mb-3 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-accent-yellow inline-block" />
                  Usuarios de demostración — contraseña: 123456
                </p>
                <div className="flex flex-col gap-2">
                  {USUARIOS_DEMO.map((u) => (
                    <button key={u.correo} type="button" onClick={() => usarDemo(u.correo)}
                      className="flex items-center justify-between p-3 rounded-xl border border-app-border
                        hover:border-primary hover:bg-primary/5 transition-all text-left group min-h-[44px]">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-app-text truncate">{u.correo}</p>
                        <p className="text-xs text-app-muted">{u.rol}</p>
                      </div>
                      <ChevronRight size={14} className="text-app-muted group-hover:text-primary shrink-0 ml-2" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── Tab: Registrarse ─────────────────────────── */}
          {tab === 'registro' && (
            <div className="animate-fade-in">
              <div className="bg-white rounded-2xl border border-app-border shadow-sm p-6 sm:p-8">
                <h2 className="text-xl sm:text-2xl font-extrabold text-app-text mb-1">Crear cuenta</h2>
                <p className="text-app-muted text-sm mb-5">Regístrate para gestionar tus reclamos</p>

                {errorReg && (
                  <div role="alert" className="mb-4 p-3 bg-red-50 border border-accent-crimson/30 rounded-xl flex items-start gap-2 text-sm text-accent-crimson">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" /><span>{errorReg}</span>
                  </div>
                )}

                <form onSubmit={handleReg(onRegistro)} noValidate className="flex flex-col gap-4">
                  <Input
                    etiqueta="Nombre completo"
                    placeholder="Juan Pérez García"
                    autoComplete="name"
                    requerido
                    error={errReg.nombre?.message}
                    {...regReg('nombre')}
                  />
                  <Input
                    etiqueta="Correo electrónico"
                    type="email" inputMode="email"
                    autoComplete="email"
                    placeholder="tu@correo.com"
                    requerido
                    error={errReg.correo?.message}
                    {...regReg('correo')}
                  />

                  <CampoPassword
                    etiqueta="Contraseña"
                    placeholder="Mínimo 6 caracteres"
                    autoComplete="new-password"
                    mostrarPassword={verPassReg}
                    onToggleVer={() => setVerPassReg((v) => !v)}
                    errorMsg={errReg.password?.message}
                    {...regReg('password')}
                  />

                  <CampoPassword
                    etiqueta="Confirmar contraseña"
                    placeholder="Repite tu contraseña"
                    autoComplete="new-password"
                    mostrarPassword={verConfirmar}
                    onToggleVer={() => setVerConfirmar((v) => !v)}
                    errorMsg={errReg.confirmar?.message}
                    {...regReg('confirmar')}
                  />

                  <Button type="submit" variante="cta" tamano="lg" fullWidth cargando={registrando}
                    icono={<UserPlus size={18} />} className="mt-1">
                    {registrando ? 'Creando cuenta...' : 'Crear cuenta'}
                  </Button>
                </form>

                <p className="text-center text-xs text-app-muted mt-4">
                  ¿Ya tienes cuenta?{' '}
                  <button onClick={() => cambiarTab('login')} className="text-primary-light font-bold hover:underline">
                    Inicia sesión
                  </button>
                </p>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
