import { Box, Typography } from '@mui/material'
import { moneda } from '../../shared/format'
import { useColores } from '../../shared/chartTheme'

interface Item {
  name?: string | number
  value?: string | number
  color?: string
}

interface Props {
  active?: boolean
  payload?: readonly Item[]
  label?: string | number
}

// Tooltip compartido por los gráficos: la tinta es de texto, el color solo va en el punto
export default function ChartTooltip({ active, payload, label }: Props) {
  const COLOR = useColores()
  if (!active || !payload || payload.length === 0) return null

  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        border: `1px solid ${COLOR.grilla}`,
        borderRadius: 1,
        boxShadow: 3,
        px: 1.5,
        py: 1,
      }}
    >
      {label !== undefined && (
        <Typography variant="caption" sx={{ color: COLOR.tintaSecundaria, display: 'block' }}>
          {label}
        </Typography>
      )}
      {payload.map((p, i) => (
        <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: p.color }} />
          <Typography variant="body2" sx={{ color: COLOR.tintaPrimaria }}>
            {p.name !== undefined && p.name !== 'total' ? `${p.name}: ` : ''}
            <strong>{moneda.format(Number(p.value))}</strong>
          </Typography>
        </Box>
      ))}
    </Box>
  )
}
