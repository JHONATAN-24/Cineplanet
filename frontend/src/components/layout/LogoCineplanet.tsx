// ============================================================
// LogoCineplanet — logo.jpg con fallback de texto
// ============================================================
import { useState } from 'react';
import logoUrl from '../../assets/logo.jpg';

interface Props {
  dark?: boolean;   // fondo oscuro (sidebar / navbar)
  size?: 'sm' | 'md' | 'lg';
}

const alturas: Record<string, string> = {
  sm: 'h-8',
  md: 'h-9',
  lg: 'h-12',
};

export default function LogoCineplanet({ dark = false, size = 'md' }: Props) {
  const [error, setError] = useState(false);

  if (error) {
    // Fallback de texto si la imagen no carga
    return (
      <span className="inline-flex items-center select-none" aria-label="Cineplanet">
        <span className={`font-extrabold tracking-tight text-${size === 'sm' ? 'lg' : size === 'md' ? '2xl' : '3xl'} ${dark ? 'text-white' : 'text-primary-dark'}`}>
          cine<span className={dark ? 'text-accent-yellow' : 'text-primary'}>planet</span>
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center select-none" aria-label="Cineplanet">
      <img
        src={logoUrl}
        alt="Cineplanet"
        className={`${alturas[size]} w-auto object-contain`}
        // Sin filter: el logo se muestra tal cual sobre cualquier fondo
        // El logo.jpg de Cineplanet tiene fondo transparente/blanco y se ve
        // correctamente sobre el fondo azul marino del navbar/sidebar.
        onError={() => setError(true)}
        draggable={false}
      />
    </span>
  );
}
