import { useState, type ReactNode } from 'react'
import { Box, Paper, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'

interface Props {
  titulo: string
  subtitulo?: string
  grafico: ReactNode
  tabla: ReactNode
}

// Tarjeta con título y un interruptor Gráfico / Tabla (la tabla es la alternativa accesible)
export default function ChartCard({ titulo, subtitulo, grafico, tabla }: Props) {
  const [vista, setVista] = useState<'grafico' | 'tabla'>('grafico')

  return (
    <Paper sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
        <Box>
          <Typography variant="h6" component="h2">{titulo}</Typography>
          {subtitulo && (
            <Typography variant="body2" color="text.secondary">
              {subtitulo}
            </Typography>
          )}
        </Box>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={vista}
          onChange={(_, v) => v && setVista(v)}
          aria-label="Tipo de vista"
        >
          <ToggleButton value="grafico">Gráfico</ToggleButton>
          <ToggleButton value="tabla">Tabla</ToggleButton>
        </ToggleButtonGroup>
      </Box>
      <Box key={vista} sx={{ animation: 'fadeIn 0.25s ease backwards' }}>
        {vista === 'grafico' ? grafico : tabla}
      </Box>
    </Paper>
  )
}
