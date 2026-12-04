import { Box, Button, IconButton, Stack, Typography } from '@mui/material'
import { mesActual } from './format'
import { IconoFlechaDerecha, IconoFlechaIzquierda } from './Iconos'

// "2026-10", -1 -> "2026-09"
function moverMes(mes: string, delta: number): string {
  const [y, m] = mes.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function etiqueta(mes: string): string {
  const [y, m] = mes.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
}

interface Props {
  mes: string | null // null = todos los meses
  onCambio: (mes: string | null) => void
}

// ‹ octubre de 2026 ›   [Todos]: para no ver todo el historial junto
export default function SelectorMes({ mes, onCambio }: Props) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
      {mes ? (
        <>
          <IconButton aria-label="Mes anterior" onClick={() => onCambio(moverMes(mes, -1))} sx={{ border: 1, borderColor: 'divider' }}>
            <IconoFlechaIzquierda />
          </IconButton>
          <Box sx={{ minWidth: '10.5rem', textAlign: 'center' }}>
            <Typography sx={{ fontWeight: 600, '&::first-letter': { textTransform: 'uppercase' } }}>
              {etiqueta(mes)}
            </Typography>
          </Box>
          <IconButton aria-label="Mes siguiente" onClick={() => onCambio(moverMes(mes, 1))} sx={{ border: 1, borderColor: 'divider' }}>
            <IconoFlechaDerecha />
          </IconButton>
          {mes !== mesActual() && (
            <Button size="small" onClick={() => onCambio(mesActual())}>
              Este mes
            </Button>
          )}
          <Button size="small" color="inherit" sx={{ color: 'text.secondary' }} onClick={() => onCambio(null)}>
            Ver todos
          </Button>
        </>
      ) : (
        <>
          <Typography sx={{ fontWeight: 600 }}>Todos los meses</Typography>
          <Button size="small" onClick={() => onCambio(mesActual())}>
            Ver solo este mes
          </Button>
        </>
      )}
    </Stack>
  )
}
