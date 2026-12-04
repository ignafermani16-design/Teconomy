import { Box, Button, LinearProgress, Paper, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { useAvisoCerrado } from '../../shared/avisosCerrados'
import { IconoHecho, IconoPendiente } from '../../shared/Iconos'
import { useCuentasStore } from '../cuentas/cuentasStore'
import { useGastosStore } from '../gastos/gastosStore'
import { useIngresosFijosStore } from '../ingresos/ingresosFijosStore'
import { useIngresosStore } from '../ingresos/ingresosStore'
import { usePresupuestosStore } from '../presupuestos/presupuestosStore'

// Lista corta para quien recién empieza. Se va sola cuando está todo hecho (o si la cerrás).
export default function PrimerosPasos() {
  const cuentas = useCuentasStore((s) => s.cuentas.length)
  const gastos = useGastosStore((s) => s.gastos.length)
  const ingresos = useIngresosStore((s) => s.ingresos.length)
  const fijos = useIngresosFijosStore((s) => s.fijos.length)
  const limites = usePresupuestosStore((s) => s.presupuestos.length)
  const [cerrado, cerrar] = useAvisoCerrado('primeros-pasos')

  const pasos = [
    { texto: 'Creá tu primera cuenta (efectivo, banco o billetera)', ruta: '/cuentas', hecho: cuentas > 0 },
    { texto: 'Cargá tu sueldo para que se anote solo cada mes', ruta: '/ingresos', hecho: fijos > 0 || ingresos > 0 },
    { texto: 'Anotá tu primer gasto', ruta: '/gastos', hecho: gastos > 0 },
    { texto: 'Ponete un límite de gasto (opcional)', ruta: '/presupuestos', hecho: limites > 0 },
  ]
  const hechos = pasos.filter((p) => p.hecho).length
  if (cerrado || hechos === pasos.length) return null

  return (
    <Paper sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between', mb: 1 }}>
        <Typography variant="h6" component="h2">
          Primeros pasos
        </Typography>
        <Typography color="text.secondary">
          {hechos} de {pasos.length}
        </Typography>
      </Stack>
      <LinearProgress variant="determinate" value={(hechos / pasos.length) * 100} sx={{ height: 8, borderRadius: 4, mb: 1 }} />
      <Stack>
        {pasos.map((p) => (
          <Stack key={p.ruta} direction="row" spacing={1.5} sx={{ alignItems: 'center', py: 1 }}>
            {p.hecho ? <IconoHecho color="success" /> : <IconoPendiente color="disabled" />}
            <Typography sx={{ flex: 1, textDecoration: p.hecho ? 'line-through' : 'none', color: p.hecho ? 'text.secondary' : 'text.primary' }}>
              {p.texto}
            </Typography>
            {!p.hecho && (
              <Button size="small" component={RouterLink} to={p.ruta}>
                Ir
              </Button>
            )}
          </Stack>
        ))}
      </Stack>
      <Box sx={{ textAlign: 'right' }}>
        <Button size="small" color="inherit" sx={{ color: 'text.secondary' }} onClick={cerrar}>
          Ocultar esta lista
        </Button>
      </Box>
    </Paper>
  )
}
