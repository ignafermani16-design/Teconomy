import { useEffect, useRef, useState } from 'react'
import { Button, type ButtonProps } from '@mui/material'

const DEMORA_CIERRE = 500 // ms que se ve el tilde antes de cerrar la ventana
const DURACION_TILDE = 1100 // ms que el botón queda en verde antes de volver a la normalidad

// Maneja el estado "recién guardado" de un formulario.
// confirmar(cerrar): muestra el tilde y, si viene "cerrar", lo ejecuta medio segundo después.
// ocupado(): sirve para ignorar un segundo toque mientras se ve el tilde (evita guardar dos veces).
export function useGuardado() {
  const [hecho, setHecho] = useState(false)
  const ocupadoRef = useRef(false)
  const timers = useRef<number[]>([])

  useEffect(() => {
    const t = timers.current
    return () => t.forEach((id) => window.clearTimeout(id))
  }, [])

  const confirmar = (cerrar?: () => void) => {
    ocupadoRef.current = true
    setHecho(true)
    if (cerrar) timers.current.push(window.setTimeout(cerrar, DEMORA_CIERRE))
    timers.current.push(
      window.setTimeout(() => {
        ocupadoRef.current = false
        setHecho(false)
      }, DURACION_TILDE),
    )
  }

  return { hecho, confirmar, ocupado: () => ocupadoRef.current }
}

type Props = Omit<ButtonProps, 'type' | 'variant' | 'color'> & { hecho: boolean }

// Botón de guardar: al guardar se pone verde y dibuja un tilde ("Guardado").
// El ancho no cambia (los dos textos ocupan el mismo lugar) y con "reducir movimiento" no hay animación.
export default function BotonGuardar({ hecho, children, sx, ...resto }: Props) {
  return (
    <Button
      type="submit"
      variant="contained"
      {...resto}
      sx={[
        {
          transition: 'background-color 0.2s',
          pointerEvents: hecho ? 'none' : undefined,
          '@keyframes dibujarTilde': { from: { strokeDashoffset: 24 }, to: { strokeDashoffset: 0 } },
          '& .animar path': { strokeDasharray: 24, strokeDashoffset: 0, animation: 'dibujarTilde 0.35s ease-out' },
          '@media (prefers-reduced-motion: reduce)': { ':root:not([data-animar]) & .animar path': { animation: 'none' } },
        },
        // verde oscuro con letra blanca (modo claro) o verde claro con letra oscura (modo oscuro): buen contraste
        hecho
          ? (t) => {
              const oscuro = t.palette.mode === 'dark'
              const fondo = oscuro ? '#7fd67f' : '#166016'
              return { bgcolor: fondo, color: oscuro ? '#0a260a' : '#ffffff', '&:hover': { bgcolor: fondo } }
            }
          : {},
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <span style={{ display: 'inline-grid' }}>
        <span style={{ gridArea: '1 / 1', visibility: hecho ? 'hidden' : 'visible' }}>{children}</span>
        <span
          aria-hidden
          style={{
            gridArea: '1 / 1',
            visibility: hecho ? 'visible' : 'hidden',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          <svg
            className={hecho ? 'animar' : undefined}
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
          Guardado
        </span>
      </span>
      <span
        role="status"
        style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}
      >
        {hecho ? 'Guardado' : ''}
      </span>
    </Button>
  )
}
