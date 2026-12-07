// ============================================================
// UserMenu — Menú de usuario (dropdown) accesible
// Para clientes: Mis Beneficios | Mis Compras | Mis Datos | Configuraciones | Cerrar sesión
// Para otros roles: Mi perfil | Ayuda | Cerrar sesión
// ============================================================
import { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ChevronDown, LogOut, UserCircle2, HelpCircle,
  Gift, ShoppingBag, Settings, User, FileText, Ticket,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const ROL_INFO: Record<string, { label: string; clase: string }> = {
  cliente:          { label: 'Cliente',             clase: 'bg-primary/10 text-primary border-primary/20' },
  responsable_sede: { label: 'Responsable de sede', clase: 'bg-teal-50 text-accent-teal border-accent-teal/30' },
  administrador:    { label: 'Administrador',        clase: 'bg-amber-50 text-accent-orange border-accent-orange/30' },
  empleado:         { label: 'Empleado (Taquilla)',  clase: 'bg-purple-50 text-accent-purple border-accent-purple/30' },
};

function iniciales(nombre: string): string {
  return nombre.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}

interface Props {
  variante?: 'clara' | 'oscura';
}

export default function UserMenu({ variante = 'clara' }: Props) {
  const { usuario, rol, logout } = useAuth();
  const { mostrar } = useToast();
  const navigate = useNavigate();

  const [abierto, setAbierto] = useState(false);
  const contenedorRef = useRef<HTMLDivElement>(null);
  const botonRef      = useRef<HTMLButtonElement>(null);
  const menuRef       = useRef<HTMLDivElement>(null);

  if (!usuario) return null;

  const info        = ROL_INFO[rol ?? 'cliente'] ?? ROL_INFO.cliente;
  const nombreCorto = usuario.nombre.split(' ').slice(0, 2).join(' ');
  const esOscuro    = variante === 'oscura';
  const esCliente   = rol === 'cliente';

  // Opciones según rol
  const opcionesCliente = [
    { label: 'Mis Beneficios',  href: '/cliente/mis-beneficios',  Icon: Gift },
    { label: 'Mis Compras',     href: '/cliente/mis-compras',     Icon: ShoppingBag },
    { label: 'Mis Entradas',    href: '/cliente/mis-entradas',    Icon: Ticket },
    { label: 'Mis Datos',       href: '/cliente/mis-datos',       Icon: User },
    { label: 'Mis Reportes',    href: '/cliente/mis-reportes',    Icon: FileText },
    { label: 'Configuraciones', href: '/cliente/configuraciones',  Icon: Settings },
  ];

  const opcionesOtros = [
    { label: 'Mi perfil', Icon: UserCircle2,
      href: rol === 'administrador'    ? '/admin/perfil'    :
            rol === 'responsable_sede' ? '/sede/perfil'     :
            rol === 'empleado'         ? '/empleado/perfil' : '/cliente/perfil' },
    ...(rol !== 'administrador' ? [{ label: 'Ayuda / FAQ', href: '/cliente/faq', Icon: HelpCircle }] : []),
  ];

  const opciones = esCliente ? opcionesCliente : opcionesOtros;

  // Cerrar con clic fuera
  useEffect(() => {
    if (!abierto) return;
    const h = (e: MouseEvent) => {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target as Node))
        setAbierto(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [abierto]);

  // Cerrar con Escape
  useEffect(() => {
    if (!abierto) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setAbierto(false); botonRef.current?.focus(); }
    };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [abierto]);

  // Navegación con flechas
  const onTeclaMenu = (e: React.KeyboardEvent) => {
    const items = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]');
    if (!items) return;
    const arr = Array.from(items);
    const idx = arr.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); arr[(idx + 1) % arr.length]?.focus(); }
    if (e.key === 'ArrowUp')   { e.preventDefault(); arr[(idx - 1 + arr.length) % arr.length]?.focus(); }
  };

  const cerrarSesion = async () => {
    setAbierto(false);
    await logout();
    mostrar('Sesión cerrada correctamente.', 'info');
    navigate('/', { replace: true });
  };

  return (
    <div ref={contenedorRef} className="relative">
      {/* ── Botón disparador ───────────────────────────── */}
      <button
        ref={botonRef}
        onClick={() => setAbierto((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-label={`Menú de usuario: ${usuario.nombre}`}
        className={`flex items-center gap-2 rounded-xl px-1.5 py-1 sm:px-2 min-h-[44px] min-w-[44px]
          transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2
          ${esOscuro
            ? 'hover:bg-white/10 focus-visible:ring-white text-white'
            : 'hover:bg-primary/5 focus-visible:ring-primary text-app-text'}`}
      >
        <span
          className="w-9 h-9 rounded-full bg-accent-yellow text-primary-dark font-extrabold text-xs
            flex items-center justify-center shrink-0 border border-primary-dark/10"
          aria-hidden="true"
        >
          {iniciales(usuario.nombre)}
        </span>
        <span className="hidden md:flex flex-col items-start leading-tight">
          <span className={`text-xs font-bold ${esOscuro ? 'text-white' : 'text-app-text'}`}>
            {nombreCorto}
          </span>
          <span className={`text-[10px] ${esOscuro ? 'text-white/60' : 'text-app-muted'}`}>
            {info.label}
          </span>
        </span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`shrink-0 transition-transform duration-200 ${abierto ? 'rotate-180' : ''}
            ${esOscuro ? 'text-white/70' : 'text-app-muted'}`}
        />
      </button>

      {/* ── Dropdown ───────────────────────────────────── */}
      <div
        ref={menuRef}
        role="menu"
        aria-label="Opciones de usuario"
        onKeyDown={onTeclaMenu}
        className={`absolute right-0 top-full mt-2 w-52 rounded-xl border border-app-border
          bg-white shadow-lg origin-top-right transition-all duration-150 ease-out z-50
          ${abierto
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 -translate-y-1 pointer-events-none'}`}
      >
        {/* Cabecera — solo para roles no-cliente */}
        {!esCliente && (
          <div className="flex items-center gap-3 p-3.5 border-b border-app-border">
            <span
              className="w-10 h-10 rounded-full bg-accent-yellow text-primary-dark font-extrabold text-sm
                flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              {iniciales(usuario.nombre)}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-app-text truncate">{usuario.nombre}</p>
              <span className={`inline-block mt-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full border ${info.clase}`}>
                {info.label}
              </span>
            </div>
          </div>
        )}

        {/* Opciones */}
        <div className="p-1">
          {opciones.map(({ label, href, Icon }) => (
            <Link
              key={label}
              to={href}
              onClick={() => setAbierto(false)}
              role="menuitem"
              tabIndex={abierto ? 0 : -1}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold
                text-app-text hover:bg-primary/5 hover:text-primary transition-colors min-h-[44px]"
            >
              <Icon size={17} className="text-app-muted shrink-0" aria-hidden="true" />
              {label}
            </Link>
          ))}
        </div>

        {/* Cerrar sesión */}
        <div className="border-t border-app-border p-1">
          <button
            onClick={cerrarSesion}
            role="menuitem"
            tabIndex={abierto ? 0 : -1}
            className="flex items-center gap-3 w-full text-left px-3 py-2.5 rounded-lg text-sm
              font-semibold text-accent-crimson hover:bg-red-50 transition-colors min-h-[44px]"
          >
            <LogOut size={17} className="shrink-0" aria-hidden="true" />
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  );
}
