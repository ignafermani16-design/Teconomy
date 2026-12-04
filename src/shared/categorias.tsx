import type { ElementType } from 'react'
import { Box, Typography } from '@mui/material'
import { alpha, useTheme } from '@mui/material/styles'
import {
  IconoAuto,
  IconoBolsa,
  IconoCarrito,
  IconoDinero,
  IconoEducacion,
  IconoInicio,
  IconoMaletin,
  IconoOcio,
  IconoOtros,
  IconoRegalo,
  IconoSalud,
  IconoServicios,
  IconoTendencia,
} from './Iconos'

// Cada categoría tiene un ícono y un color apagado (se usa muy suave, como fondo)
const CATEGORIAS: Record<string, { Icono: ElementType; color: string }> = {
  Alimentos: { Icono: IconoCarrito, color: '#d9822b' },
  Transporte: { Icono: IconoAuto, color: '#3f7fd1' },
  Vivienda: { Icono: IconoInicio, color: '#7a6bc9' },
  Servicios: { Icono: IconoServicios, color: '#2f9a8f' },
  Salud: { Icono: IconoSalud, color: '#cc5a6a' },
  Educación: { Icono: IconoEducacion, color: '#8a6d3b' },
  Ocio: { Icono: IconoOcio, color: '#b8589a' },
  Ropa: { Icono: IconoBolsa, color: '#4f8f5a' },
  Sueldo: { Icono: IconoMaletin, color: '#3f7fd1' },
  Freelance: { Icono: IconoMaletin, color: '#2f9a8f' },
  Ventas: { Icono: IconoDinero, color: '#4f8f5a' },
  Inversiones: { Icono: IconoTendencia, color: '#7a6bc9' },
  Regalos: { Icono: IconoRegalo, color: '#b8589a' },
  Otros: { Icono: IconoOtros, color: '#7b8794' },
}

const POR_DEFECTO = CATEGORIAS.Otros

interface Props {
  nombre: string
  tam?: number // diámetro del círculo
  conTexto?: boolean
}

// Círculo pastel con el ícono de la categoría (y su nombre al lado)
export default function ChipCategoria({ nombre, tam = 32, conTexto = true }: Props) {
  const tema = useTheme()
  const { Icono, color } = CATEGORIAS[nombre] ?? POR_DEFECTO
  const oscuro = tema.palette.mode === 'dark'
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
      <Box
        aria-hidden
        sx={{
          width: tam,
          height: tam,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
          bgcolor: alpha(color, oscuro ? 0.22 : 0.14),
          color: oscuro ? alpha(color, 1) : color,
        }}
      >
        <Icono sx={{ fontSize: tam * 0.55 }} />
      </Box>
      {conTexto && (
        <Typography component="span" noWrap sx={{ fontSize: 'inherit' }}>
          {nombre}
        </Typography>
      )}
    </Box>
  )
}
