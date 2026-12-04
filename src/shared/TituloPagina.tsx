import type { ReactNode } from 'react'
import { Stack, Typography } from '@mui/material'
import Ayuda from './Ayuda'

interface Props {
  titulo: string
  ayuda?: string
  children?: ReactNode // controles a la derecha (ej. selector de mes)
}

export default function TituloPagina({ titulo, ayuda, children }: Props) {
  return (
    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 0.5 }}>
        <Typography variant="h4" component="h1">
          {titulo}
        </Typography>
        {ayuda && <Ayuda texto={ayuda} />}
      </Stack>
      {children}
    </Stack>
  )
}
