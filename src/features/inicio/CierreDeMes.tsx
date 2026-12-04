import { Box, Button, Paper, Stack, Typography } from '@mui/material'
import { useAvisoCerrado } from '../../shared/avisosCerrados'
import { hoyISO, sumarMeses } from '../../shared/fechas'
import { moneda } from '../../shared/format'
import { useGastosStore } from '../gastos/gastosStore'
import { useIngresosStore } from '../ingresos/ingresosStore'
import { usePresupuestosStore } from '../presupuestos/presupuestosStore'
import { nombreMes, nombreMesCorto } from './periodo'

// Los primeros días del mes: un resumen del mes anterior, destacando lo que salió bien
export default function CierreDeMes() {
  const gastos = useGastosStore((s) => s.gastos)
  const ingresos = useIngresosStore((s) => s.ingresos)
  const presupuestos = usePresupuestosStore((s) => s.presupuestos)
  const hoy = hoyISO()
  const anterior = sumarMeses(`${hoy.slice(0, 7)}-01`, -1).slice(0, 7)
  const [cerrado, cerrar] = useAvisoCerrado(`cierre-${anterior}`)

  if (cerrado || Number(hoy.slice(8)) > 7) return null

  const gastosMes = gastos.filter((g) => g.fecha.startsWith(anterior))
  const gastado = gastosMes.reduce((a, g) => a + g.monto, 0)
  const ingresado = ingresos.filter((i) => i.fecha.startsWith(anterior)).reduce((a, i) => a + i.monto, 0)
  if (gastado === 0 && ingresado === 0) return null

  const cumplidos = presupuestos
    .map((p) => {
      const usado = gastosMes.filter((g) => g.categoria === p.categoria).reduce((a, g) => a + g.monto, 0)
      return { categoria: p.categoria, pct: Math.round((usado / p.limite) * 100) }
    })
    .filter((x) => x.pct <= 100)
    .slice(0, 3)

  const balance = ingresado - gastado

  return (
    <Paper sx={{ p: { xs: 2, sm: 3 } }}>
      <Typography variant="h6" component="h2" sx={{ '&::first-letter': { textTransform: 'uppercase' } }}>
        Cómo te fue en {nombreMes(anterior)}
      </Typography>
      <Stack spacing={0.5} sx={{ mt: 1 }}>
        <Typography>
          Gastaste {moneda.format(gastado)}
          {ingresado > 0 && ` e ingresaste ${moneda.format(ingresado)}`}.
        </Typography>
        {ingresado > 0 && (
          <Typography sx={{ fontWeight: 600, color: balance >= 0 ? 'success.main' : 'text.primary' }}>
            {balance >= 0
              ? `¡Te sobraron ${moneda.format(balance)} en ${nombreMesCorto(anterior)}!`
              : `Gastaste ${moneda.format(-balance)} más de lo que entró: mirá qué pesó más en Reportes.`}
          </Typography>
        )}
        {cumplidos.length > 0 && (
          <Typography color="text.secondary">
            Respetaste tu límite en {cumplidos.map((c) => `${c.categoria} (usaste el ${c.pct}%)`).join(', ')}.
          </Typography>
        )}
      </Stack>
      <Box sx={{ textAlign: 'right' }}>
        <Button size="small" onClick={cerrar}>
          Entendido
        </Button>
      </Box>
    </Paper>
  )
}
