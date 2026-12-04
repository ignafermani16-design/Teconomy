import { IconButton, Tooltip } from '@mui/material'
import { IconoAyuda } from './Iconos'

// Ícono "?" que explica algo en lenguaje simple (al pasar el mouse, tocar o con el teclado)
export default function Ayuda({ texto }: { texto: string }) {
  return (
    <Tooltip
      title={texto}
      arrow
      enterTouchDelay={0}
      leaveTouchDelay={8000}
      slotProps={{ tooltip: { sx: { fontSize: '0.95rem', lineHeight: 1.45, p: 1.5, maxWidth: 320 } } }}
    >
      <IconButton aria-label="Ayuda" size="small" sx={{ color: 'text.secondary' }}>
        <IconoAyuda fontSize="small" />
      </IconButton>
    </Tooltip>
  )
}
