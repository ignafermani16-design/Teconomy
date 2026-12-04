import type { ElementType, ReactNode } from 'react'
import { Box, Button, Chip, Paper, Stack, Typography } from '@mui/material'
import { alpha, useTheme } from '@mui/material/styles'
import { useNavigate } from 'react-router-dom'
import { IconoEstrella } from '../../shared/Iconos'
import { usePlan } from './plan'

// Etiqueta chica "Pro" para el menú y los botones
export function EtiquetaPro() {
  return (
    <Chip
      label="Pro"
      size="small"
      color="primary"
      variant="outlined"
      sx={{ height: 20, fontSize: '0.7rem', fontWeight: 700, '& .MuiChip-label': { px: 0.75 } }}
    />
  )
}

interface Props {
  titulo: string
  texto: string // qué hace la función, en una frase
  Icono?: ElementType
  compacto?: boolean // dentro de una página (ej. un gráfico de Reportes)
  children: ReactNode
}

// Muestra la función si el plan es Pro; si no, cuenta qué hace y cómo activarla. Sin bloqueos bruscos.
export default function SoloPro({ titulo, texto, Icono = IconoEstrella, compacto, children }: Props) {
  const { esPro } = usePlan()
  const navegar = useNavigate()
  const tema = useTheme()
  if (esPro) return <>{children}</>
  const c = tema.palette.primary.main

  return (
    <Paper
      component="section"
      aria-label={`${titulo} (parte de Pro)`}
      sx={{ p: compacto ? { xs: 2.5, sm: 3 } : { xs: 3, sm: 5 }, textAlign: compacto ? 'left' : 'center' }}
    >
      <Stack
        direction={compacto ? { xs: 'column', sm: 'row' } : 'column'}
        spacing={compacto ? 2 : 0}
        sx={{ alignItems: compacto ? { xs: 'flex-start', sm: 'center' } : 'center' }}
      >
        <Box
          aria-hidden
          sx={{
            width: compacto ? 56 : 96,
            height: compacto ? 56 : 96,
            mb: compacto ? 0 : 2.5,
            flexShrink: 0,
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            bgcolor: alpha(c, 0.1),
            border: `2px dashed ${alpha(c, 0.35)}`,
            color: c,
          }}
        >
          <Icono sx={{ fontSize: compacto ? 28 : 44 }} />
        </Box>
        <Box sx={{ flexGrow: 1 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: compacto ? 'flex-start' : 'center', mb: 0.5 }}>
            <Typography variant="h6" component="h2">
              {titulo}
            </Typography>
            <EtiquetaPro />
          </Stack>
          <Typography color="text.secondary" sx={{ maxWidth: 480, mx: compacto ? 0 : 'auto' }}>
            {texto}
          </Typography>
        </Box>
        <Button
          variant={compacto ? 'outlined' : 'contained'}
          size={compacto ? 'medium' : 'large'}
          startIcon={<IconoEstrella />}
          onClick={() => navegar('/suscripcion')}
          sx={{ minHeight: 44, mt: compacto ? 0 : 2.5, flexShrink: 0 }}
        >
          Conocer Pro
        </Button>
      </Stack>
    </Paper>
  )
}
