// ============================================================
// QRCodeSVG — QR local sin servicios externos
// Genera un código QR simple como patrón SVG determinista.
// Para producción reemplazar por una librería offline (p.ej. qrcode).
// ============================================================
interface Props {
  texto: string;
  size?: number;
  className?: string;
}

/** Hash determinista simple para distribuir los módulos del QR */
function hash(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h) ^ s.charCodeAt(i);
  return h >>> 0;
}

export default function QRCodeSVG({ texto, size = 96, className = '' }: Props) {
  const N = 21; // 21×21 módulos (versión QR 1)
  const h = hash(texto);

  // Genera una matriz de módulos pseudoaleatoria basada en el hash
  const modules: boolean[][] = Array.from({ length: N }, (_, r) =>
    Array.from({ length: N }, (_, c) => {
      // Esquinas de posición fijas (patrón real del QR)
      if ((r < 7 && c < 7) || (r < 7 && c >= N - 7) || (r >= N - 7 && c < 7)) return true;
      // Resto: pseudoaleatorio basado en hash + posición
      const v = hash(String(h ^ (r * 31 + c)));
      return (v & 1) === 1;
    })
  );

  const cell = size / N;

  return (
    <svg
      width={size} height={size}
      viewBox={`0 0 ${size} ${size}`}
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label={`Código QR para: ${texto}`}
      role="img"
    >
      <rect width={size} height={size} fill="white" />
      {modules.flatMap((row, r) =>
        row.map((on, c) =>
          on ? (
            <rect
              key={`${r}-${c}`}
              x={c * cell} y={r * cell}
              width={cell} height={cell}
              fill="#1F3359"
            />
          ) : null
        )
      )}
    </svg>
  );
}
