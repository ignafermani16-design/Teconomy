import { Box, Paper, Typography } from '@mui/material'
import { useColores } from '../../shared/chartTheme'
import { moneda } from '../../shared/format'
import { useContador } from '../../shared/useContador'

interface Props {
  ingresos: number
  gastos: number
}

interface TileProps {
  etiqueta: string
  valor: number
  acento: string // color de la franja superior (es una marca, no texto)
  indice: number // para escalonar la entrada de las tarjetas
  nota?: React.ReactNode
}

function Tile({ etiqueta, valor, acento, indice, nota }: TileProps) {
  const animado = useContador(valor)

  return (
    <Paper
      sx={{
        p: 2.5,
        flex: '1 1 200px',
        borderTop: `4px solid ${acento}`,
        animation: 'fadeUp 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) backwards',
        animationDelay: `${indice * 80}ms`,
        transition:
          'transform 0.2s ease, box-shadow 0.2s ease, background-color 0.3s ease, border-color 0.3s ease',
        '&:hover': { transform: 'translateY(-2px)', boxShadow: 3 },
      }}
    >
      <Typography variant="body2" color="text.secondary">
        {etiqueta}
      </Typography>
      <Typography variant="h5" component="p" sx={{ mt: 0.5 }}>
        {moneda.format(animado)}
      </Typography>
      {nota}
    </Paper>
  )
}

export default function ResumenKpis({ ingresos, gastos }: Props) {
  const COLOR = useColores()
  const balance = ingresos - gastos

  return (
    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
      <Tile etiqueta="Ingresos del mes" valor={ingresos} acento={COLOR.serie1} indice={0} />
      <Tile etiqueta="Gastos del mes" valor={gastos} acento={COLOR.serie2} indice={1} />
      <Tile
        etiqueta="Balance del mes"
        valor={balance}
        indice={2}
        acento={balance < 0 ? COLOR.negativo : balance > 0 ? COLOR.positivo : COLOR.base}
        nota={
          balance !== 0 && (
            <Typography
              variant="caption"
              sx={{ color: balance > 0 ? COLOR.positivo : COLOR.negativo, fontWeight: 600 }}
            >
              {balance > 0 ? '▲ Superávit' : '▼ Déficit'}
            </Typography>
          )
        }
      />
    </Box>
  )
}
