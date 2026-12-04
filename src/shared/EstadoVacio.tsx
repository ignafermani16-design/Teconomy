import type { ElementType, ReactNode } from 'react'
import { Box, Button, Paper, Typography } from '@mui/material'
import { alpha, useTheme } from '@mui/material/styles'
import { IconoMas } from './Iconos'

interface Props {
  Icono: ElementType
  titulo: string
  texto: string
  accion?: { texto: string; onClick: () => void }
  extra?: ReactNode
}

// Pantalla vacía amable: un dibujo simple, qué es esto y un botón para empezar
export default function EstadoVacio({ Icono, titulo, texto, accion, extra }: Props) {
  const tema = useTheme()
  const c = tema.palette.primary.main
  return (
    <Paper sx={{ p: { xs: 3, sm: 5 }, textAlign: 'center', animation: 'fadeIn 0.35s ease backwards' }}>
      <Box
        aria-hidden
        sx={{
          width: 96,
          height: 96,
          mx: 'auto',
          mb: 2.5,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          bgcolor: alpha(c, 0.1),
          border: `2px dashed ${alpha(c, 0.35)}`,
          color: c,
        }}
      >
        <Icono sx={{ fontSize: 44 }} />
      </Box>
      <Typography variant="h6" component="h2" sx={{ mb: 0.5 }}>
        {titulo}
      </Typography>
      <Typography color="text.secondary" sx={{ maxWidth: 440, mx: 'auto', mb: accion ? 2.5 : 0 }}>
        {texto}
      </Typography>
      {accion && (
        <Button variant="contained" size="large" startIcon={<IconoMas />} onClick={accion.onClick} sx={{ minHeight: 48 }}>
          {accion.texto}
        </Button>
      )}
      {extra}
    </Paper>
  )
}
