import type { ReactNode } from 'react'
import { Box, ButtonBase, Paper, Stack, Typography } from '@mui/material'

interface Props {
  icono?: ReactNode // círculo de categoría, etc.
  titulo: ReactNode
  detalle?: ReactNode // línea chica debajo del título
  derecha?: ReactNode // monto
  extra?: ReactNode // barra de progreso, chips…
  acciones?: ReactNode
  apagada?: boolean // para lo que todavía no ocurrió
  onAbrir?: () => void // tocar la tarjeta abre la edición; las acciones quedan en un solo botón ⋮ al costado
}

// Cada elemento de una lista en el celular: una tarjeta liviana en vez de una fila de tabla
export default function TarjetaFila({ icono, titulo, detalle, derecha, extra, acciones, apagada, onAbrir }: Props) {
  const contenido = (
    <>
      {icono}
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{titulo}</Typography>
        {detalle && (
          <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
            {detalle}
          </Typography>
        )}
      </Box>
      {derecha && (
        <Typography sx={{ fontWeight: 700, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
          {derecha}
        </Typography>
      )}
    </>
  )

  if (onAbrir) {
    // versión compacta: toda la tarjeta es un botón y el ⋮ queda aparte
    return (
      <Paper sx={{ animation: 'fadeIn 0.35s ease backwards', opacity: apagada ? 0.75 : 1, overflow: 'hidden', transition: 'transform 0.1s ease', '&:active': { transform: 'scale(0.99)' } }}>
        <Stack direction="row" sx={{ alignItems: 'center' }}>
          <ButtonBase
            onClick={onAbrir}
            aria-label={`Editar ${typeof titulo === 'string' ? titulo : ''}`.trim()}
            sx={{ flexGrow: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 1.5, p: 1.5, pr: 0.5, textAlign: 'left', justifyContent: 'flex-start' }}
          >
            {contenido}
          </ButtonBase>
          {acciones && <Box sx={{ pr: 0.5 }}>{acciones}</Box>}
        </Stack>
        {extra && <Box sx={{ px: 1.5, pb: 1.5 }}>{extra}</Box>}
      </Paper>
    )
  }

  return (
    <Paper sx={{ p: 2, animation: 'fadeIn 0.35s ease backwards', opacity: apagada ? 0.75 : 1 }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        {contenido}
      </Stack>
      {extra && <Box sx={{ mt: 1.5 }}>{extra}</Box>}
      {acciones && <Box sx={{ mt: 1, mx: -0.5 }}>{acciones}</Box>}
    </Paper>
  )
}
