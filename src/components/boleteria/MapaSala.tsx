// ============================================================
// MapaSala — Mapa interactivo de butacas
// Accesible: teclado (flechas, Enter/Espacio), aria-labels
// Sin scroll horizontal de página
// ============================================================
import { useEffect, useRef } from 'react';
import type { Sala } from '../../types/boleteria';

export type EstadoButacaVista = 'libre' | 'ocupada' | 'bloqueada' | 'seleccionada' | 'accesibilidad';

interface Props {
  sala: Sala;
  butacasOcupadas: string[];
  butacasBloqueadas: string[];        // bloqueadas por otra sesión
  butacasSeleccionadas: string[];     // seleccionadas por esta sesión
  onToggle: (id: string) => void;
  limiteSeleccion?: number;
  disabled?: boolean;
}

const ESTADO_COLOR: Record<EstadoButacaVista, { bg: string; border: string; texto: string; label: string }> = {
  libre:         { bg: '#30A67D',  border: '#228B6A', texto: 'white',    label: 'Libre' },
  ocupada:       { bg: '#5B6B85',  border: '#4A5A74', texto: 'white',    label: 'Ocupada' },
  bloqueada:     { bg: '#DE9430',  border: '#C07A18', texto: 'white',    label: 'Reservada' },
  seleccionada:  { bg: '#FAE93F',  border: '#C9BA28', texto: '#1F3359',  label: 'Seleccionada' },
  accesibilidad: { bg: '#15A9B8',  border: '#0E8A97', texto: 'white',    label: 'Accesibilidad' },
};

const ESTADO_SIMBOLO: Record<EstadoButacaVista, string> = {
  libre:         '',
  ocupada:       '×',
  bloqueada:     '⊘',
  seleccionada:  '✓',
  accesibilidad: '♿',
};

function estadoButaca(
  id: string,
  sala: Sala,
  ocupadas: string[],
  bloqueadas: string[],
  seleccionadas: string[]
): EstadoButacaVista {
  if (seleccionadas.includes(id)) return 'seleccionada';
  if (ocupadas.includes(id))      return 'ocupada';
  if (bloqueadas.includes(id))    return 'bloqueada';
  if (sala.butacasAccesibilidad.includes(id)) return 'accesibilidad';
  return 'libre';
}

export default function MapaSala({
  sala, butacasOcupadas, butacasBloqueadas,
  butacasSeleccionadas, onToggle, limiteSeleccion = 10, disabled = false,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Foco por teclado — flechas entre butacas
  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, fila: string, col: number) => {
    const filaIdx = sala.filas.indexOf(fila);
    let nFila = filaIdx, nCol = col;
    if (e.key === 'ArrowDown')  { e.preventDefault(); nFila = Math.min(sala.filas.length - 1, filaIdx + 1); }
    if (e.key === 'ArrowUp')    { e.preventDefault(); nFila = Math.max(0, filaIdx - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); nCol  = Math.min(sala.columnas, col + 1); }
    if (e.key === 'ArrowLeft')  { e.preventDefault(); nCol  = Math.max(1, col - 1); }
    if (nFila !== filaIdx || nCol !== col) {
      const id = `butaca-${sala.filas[nFila]}${nCol}`;
      (containerRef.current?.querySelector(`#${id}`) as HTMLElement)?.focus();
    }
  };

  return (
    <div className="w-full" role="group" aria-label={`Mapa de sala ${sala.nombre}`}>
      {/* Pantalla */}
      <div className="flex justify-center mb-4">
        <div className="bg-primary/20 text-primary text-xs font-bold px-8 py-1.5 rounded-full tracking-widest uppercase">
          PANTALLA
        </div>
      </div>

      {/* Contenedor con scroll interno solo si el mapa es muy ancho */}
      <div ref={containerRef} className="overflow-x-auto pb-2">
        <div style={{ minWidth: `${sala.columnas * 32 + 40}px` }}>
          {sala.filas.map(fila => (
            <div key={fila} className="flex items-center gap-0.5 mb-0.5">
              {/* Etiqueta de fila */}
              <span className="w-7 text-center text-[10px] font-bold text-app-muted shrink-0">{fila}</span>
              {/* Butacas y pasillos */}
              {Array.from({ length: sala.columnas }, (_, i) => i + 1).map(col => {
                if (sala.pasillos.includes(col)) {
                  return <div key={`pasillo-${col}`} className="w-3 shrink-0" aria-hidden="true" />;
                }
                const id    = `${fila}${col}`;
                const est   = estadoButaca(id, sala, butacasOcupadas, butacasBloqueadas, butacasSeleccionadas);
                const c     = ESTADO_COLOR[est];
                const sim   = ESTADO_SIMBOLO[est];
                const inter = est === 'libre' || est === 'seleccionada' || (est === 'accesibilidad' && !butacasOcupadas.includes(id));
                const limAlc = butacasSeleccionadas.length >= limiteSeleccion && est === 'libre';

                return (
                  <button
                    key={id}
                    id={`butaca-${id}`}
                    type="button"
                    disabled={disabled || !inter || limAlc}
                    onClick={() => inter && !limAlc && onToggle(id)}
                    onKeyDown={e => handleKeyDown(e, fila, col)}
                    aria-label={`Fila ${fila}, butaca ${col}, ${c.label}${limAlc ? ', límite alcanzado' : ''}`}
                    aria-pressed={est === 'seleccionada'}
                    style={{
                      backgroundColor: c.bg,
                      borderColor:     c.border,
                      color:           c.texto,
                      opacity: (disabled || limAlc) && est !== 'seleccionada' ? 0.45 : 1,
                      cursor:  (!inter || limAlc) ? 'not-allowed' : 'pointer',
                    }}
                    className="w-7 h-7 text-[9px] font-bold rounded-sm border-2 flex items-center justify-center shrink-0
                      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-primary
                      transition-transform active:scale-95"
                  >
                    {sim || col}
                  </button>
                );
              })}
              <span className="w-7 text-center text-[10px] font-bold text-app-muted shrink-0">{fila}</span>
            </div>
          ))}
          {/* Numeración de columnas */}
          <div className="flex items-center gap-0.5 mt-1">
            <div className="w-7 shrink-0" />
            {Array.from({ length: sala.columnas }, (_, i) => i + 1).map(col =>
              sala.pasillos.includes(col)
                ? <div key={col} className="w-3 shrink-0" />
                : <div key={col} className="w-7 text-center text-[9px] text-app-muted shrink-0">{col}</div>
            )}
          </div>
        </div>
      </div>

      {/* Leyenda */}
      <div className="flex flex-wrap gap-3 mt-4 justify-center">
        {(Object.entries(ESTADO_COLOR) as [EstadoButacaVista, typeof ESTADO_COLOR[EstadoButacaVista]][]).map(([est, c]) => (
          <div key={est} className="flex items-center gap-1.5 text-xs text-app-muted">
            <div className="w-5 h-5 rounded-sm border-2 flex items-center justify-center text-[9px] font-bold"
              style={{ backgroundColor: c.bg, borderColor: c.border, color: c.texto }}>
              {ESTADO_SIMBOLO[est] || ''}
            </div>
            <span>{c.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
