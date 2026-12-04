import { Typography } from '@mui/material'
import { tituloDia } from './dias'

// Título de cada grupo de la lista: el día completo, para no tener que calcular qué día fue
export default function EncabezadoDia({ fecha, hoy, conAnio }: { fecha: string; hoy: string; conAnio: boolean }) {
  return (
    <Typography variant="subtitle2" component="h2" color="text.secondary" sx={{ fontWeight: 700, px: 0.5, mb: 1, mt: 0.5 }}>
      {tituloDia(fecha, hoy, conAnio)}
    </Typography>
  )
}
