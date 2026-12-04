// Logo de Teconomy: una T cuya barra es una curva que sube, con un punto naranja en la cima.
// Los colores son fijos (son los de la marca) y se ven bien en modo claro y oscuro.
// Con animado=true, la curva se dibuja, sube el tronco y aparece el punto (una sola vez, ~1 segundo).
const ANIMACION = `
@keyframes lgTrazo { 0% { stroke-dashoffset: 1; opacity: 0; } 1% { opacity: 1; } 100% { stroke-dashoffset: 0; opacity: 1; } }
@keyframes lgPunto { from { transform: scale(0); opacity: 0; } to { transform: scale(1); opacity: 1; } }
.lg-curva { stroke-dasharray: 1; animation: lgTrazo 0.55s ease-out 0.15s backwards; }
.lg-tronco { stroke-dasharray: 1; animation: lgTrazo 0.35s ease-out 0.6s backwards; }
.lg-punto { transform-box: fill-box; transform-origin: center; animation: lgPunto 0.4s cubic-bezier(0.3, 1.6, 0.5, 1) 0.9s backwards; }
@media (prefers-reduced-motion: reduce) { :root:not([data-animar]) .lg-curva, :root:not([data-animar]) .lg-tronco, :root:not([data-animar]) .lg-punto { animation: none; } }
`

// Con cargando=true la secuencia se repite sin fin (pantalla de carga)
const CARGANDO = `
@keyframes lgBCurva { 0% { stroke-dashoffset: 1; opacity: 0; } 4% { opacity: 1; } 30% { stroke-dashoffset: 0; } 82% { stroke-dashoffset: 0; opacity: 1; } 100% { stroke-dashoffset: 0; opacity: 0; } }
@keyframes lgBTronco { 0%, 26% { stroke-dashoffset: 1; opacity: 0; } 28% { opacity: 1; } 46% { stroke-dashoffset: 0; } 82% { stroke-dashoffset: 0; opacity: 1; } 100% { stroke-dashoffset: 0; opacity: 0; } }
@keyframes lgBPunto { 0%, 46% { transform: scale(0); opacity: 0; } 47% { opacity: 1; } 58% { transform: scale(1.15); } 64% { transform: scale(1); } 82% { transform: scale(1); opacity: 1; } 100% { transform: scale(1); opacity: 0; } }
.lg-b-curva { stroke-dasharray: 1; animation: lgBCurva 2.2s ease-in-out infinite; }
.lg-b-tronco { stroke-dasharray: 1; animation: lgBTronco 2.2s ease-in-out infinite; }
.lg-b-punto { transform-box: fill-box; transform-origin: center; animation: lgBPunto 2.2s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { :root:not([data-animar]) .lg-b-curva, :root:not([data-animar]) .lg-b-tronco, :root:not([data-animar]) .lg-b-punto { animation: none; } }
`

export default function Logo({
  size = 36,
  animado = false,
  cargando = false,
}: {
  size?: number
  animado?: boolean
  cargando?: boolean
}) {
  const c = cargando ? 'lg-b-' : animado ? 'lg-' : ''
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="Teconomy"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {animado && <style>{ANIMACION}</style>}
      {cargando && <style>{CARGANDO}</style>}
      <rect width="64" height="64" rx="16" fill="#2a78d6" />
      <path
        className={c ? `${c}curva` : undefined}
        pathLength={1}
        d="M15 31 C24 31 33 27 43 21"
        fill="none"
        stroke="#fff"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        className={c ? `${c}tronco` : undefined}
        pathLength={1}
        d="M31 28 V51"
        fill="none"
        stroke="#fff"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <circle className={c ? `${c}punto` : undefined} cx="52" cy="13.5" r="4.4" fill="#eb6834" />
    </svg>
  )
}
