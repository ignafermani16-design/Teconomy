import { useState } from 'react'
import { Box, Paper, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import type { Gasto } from '../../core/models'
import ChipCategoria from '../../shared/categorias'
import { hoyISO } from '../../shared/fechas'
import { moneda } from '../../shared/format'

const UMBRALES = [5_000, 10_000, 20_000, 50_000]

interface Props {
  gastos: Gasto[]
  mes: string // YYYY-MM
  mesTexto: string
}

// "Gastos hormiga": las compras chicas que se repiten y, juntas, pesan más de lo que parece
export default function GastosChicos({ gastos, mes, mesTexto }: Props) {
  const [umbral, setUmbral] = useState(10_000)
  const hoy = hoyISO()

  // Solo compras sueltas: sin pagos automáticos ni cuotas, y que ya ocurrieron
  const chicos = gastos.filter(
    (g) => g.fecha.startsWith(mes) && g.fecha <= hoy && !g.recurrenteId && !g.cuotaGrupo && g.monto <= umbral,
  )
  const total = chicos.reduce((a, g) => a + g.monto, 0)
  const totalMes = gastos.filter((g) => g.fecha.startsWith(mes) && g.fecha <= hoy).reduce((a, g) => a + g.monto, 0)
  const pct = totalMes > 0 ? Math.round((total / totalMes) * 100) : 0

  const porCategoria = new Map<string, { total: number; cantidad: number }>()
  for (const g of chicos) {
    const x = porCategoria.get(g.categoria) ?? { total: 0, cantidad: 0 }
    porCategoria.set(g.categoria, { total: x.total + g.monto, cantidad: x.cantidad + 1 })
  }
  const top = [...porCategoria].sort((a, b) => b[1].total - a[1].total).slice(0, 3)

  return (
    <Paper sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
        <Box>
          <Typography variant="h6" component="h2">
            Gastos chicos
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Compras sueltas de hasta {moneda.format(umbral)}. Cada una es poco dinero, pero se acumulan.
          </Typography>
        </Box>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={umbral}
          onChange={(_, v) => v && setUmbral(v)}
          aria-label="Monto máximo de un gasto chico"
        >
          {UMBRALES.map((u) => (
            <ToggleButton key={u} value={u}>
              {moneda.format(u).replace(/,00$/, '')}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>

      {chicos.length === 0 ? (
        <Typography color="text.secondary" sx={{ mt: 2 }}>
          No hay gastos chicos en {mesTexto}.
        </Typography>
      ) : (
        <>
          <Typography variant="h5" component="p" sx={{ mt: 2, fontWeight: 700, overflowWrap: 'anywhere' }}>
            {moneda.format(total)}
            <Typography component="span" color="text.secondary" sx={{ fontWeight: 400, fontSize: '1rem' }}>
              {' '}
              en {chicos.length} compra{chicos.length === 1 ? '' : 's'} ({pct}% de lo que gastaste en {mesTexto})
            </Typography>
          </Typography>
          <Stack spacing={1} sx={{ mt: 1.5 }}>
            {top.map(([cat, x]) => (
              <Stack key={cat} direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                <ChipCategoria nombre={cat} />
                <Typography color="text.secondary" sx={{ flex: 1 }}>
                  {x.cantidad} compra{x.cantidad === 1 ? '' : 's'}
                </Typography>
                <Typography sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{moneda.format(x.total)}</Typography>
              </Stack>
            ))}
          </Stack>
        </>
      )}
    </Paper>
  )
}
