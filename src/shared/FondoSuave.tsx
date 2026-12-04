import { Box } from '@mui/material'

// Fondo decorativo para las pantallas de entrada: tres manchas suaves (azul y naranja de la marca)
// que se desplazan muy despacio. No captura clics, no lo lee el lector de pantalla y con
// "reducir movimiento" queda quieto.
const manchas = [
  { color: '#2a78d6', ancho: '60vmax', izq: '-18%', arriba: '-22%', anim: 'derivaA 34s' },
  { color: '#eb6834', ancho: '46vmax', izq: '62%', arriba: '58%', anim: 'derivaB 40s' },
  { color: '#2a78d6', ancho: '38vmax', izq: '70%', arriba: '-18%', anim: 'derivaC 46s' },
]

export default function FondoSuave() {
  return (
    <Box
      aria-hidden
      sx={(t) => {
        const oscuro = t.palette.mode === 'dark'
        return {
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
          pointerEvents: 'none',
          '@keyframes derivaA': { to: { transform: 'translate(12vmax, 8vmax) scale(1.12)' } },
          '@keyframes derivaB': { to: { transform: 'translate(-14vmax, -10vmax) scale(1.18)' } },
          '@keyframes derivaC': { to: { transform: 'translate(-10vmax, 12vmax) scale(0.9)' } },
          '& > span': {
            position: 'absolute',
            borderRadius: '50%',
            aspectRatio: '1',
            willChange: 'transform',
            animationTimingFunction: 'ease-in-out',
            animationIterationCount: 'infinite',
            animationDirection: 'alternate',
            opacity: oscuro ? 0.16 : 0.2,
          },
          '@media (prefers-reduced-motion: reduce)': { ':root:not([data-animar]) & > span': { animation: 'none !important' } },
        }
      }}
    >
      {manchas.map((m, i) => (
        <span
          key={i}
          style={{
            width: m.ancho,
            left: m.izq,
            top: m.arriba,
            background: `radial-gradient(circle, ${m.color} 0%, transparent 68%)`,
            animationName: m.anim.split(' ')[0],
            animationDuration: m.anim.split(' ')[1],
          }}
        />
      ))}
    </Box>
  )
}
