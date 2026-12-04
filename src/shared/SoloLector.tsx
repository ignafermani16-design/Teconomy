import type { ReactNode } from 'react'
import { Box } from '@mui/material'

// Texto que no se ve pero sí lo lee un lector de pantalla (ej. el título de una columna de botones)
export default function SoloLector({ children }: { children: ReactNode }) {
  return (
    <Box
      component="span"
      sx={{ position: 'absolute', width: 1, height: 1, p: 0, m: -0.125, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0 }}
    >
      {children}
    </Box>
  )
}
