import { Alert, Button, Stack } from '@mui/material'
import { useAvisoCerrado } from '../../shared/avisosCerrados'
import { hoyISO } from '../../shared/fechas'
import { useGastosStore } from '../gastos/gastosStore'
import { useIngresosStore } from '../ingresos/ingresosStore'

function diasEntre(desde: string, hasta: string): number {
  const [y1, m1, d1] = desde.split('-').map(Number)
  const [y2, m2, d2] = hasta.split('-').map(Number)
  return Math.round((new Date(y2, m2 - 1, d2).getTime() - new Date(y1, m1 - 1, d1).getTime()) / 86_400_000)
}

interface Props {
  onAnotarGasto: () => void
  onAnotarIngreso: () => void
}

// Recordatorios amables dentro de la app (sin culpas ni rachas)
export default function AvisosSuaves({ onAnotarGasto, onAnotarIngreso }: Props) {
  const gastos = useGastosStore((s) => s.gastos)
  const ingresos = useIngresosStore((s) => s.ingresos)
  const hoy = hoyISO()
  const mes = hoy.slice(0, 7)
  const [cerradoInactividad, cerrarInactividad] = useAvisoCerrado(`inactividad-${hoy}`)
  const [cerradoAguinaldo, cerrarAguinaldo] = useAvisoCerrado(`aguinaldo-${mes}`)

  // Gastos que anotó la persona (no los automáticos ni las cuotas)
  const manuales = gastos.filter((g) => !g.recurrenteId && !g.cuotaGrupo && g.fecha <= hoy)
  const ultimo = manuales.reduce((max, g) => (g.fecha > max ? g.fecha : max), '')
  const dias = ultimo ? diasEntre(ultimo, hoy) : 0
  const mostrarInactividad = !cerradoInactividad && !!ultimo && dias >= 4

  // Aguinaldo: junio (desde el 20) y diciembre (desde el 10)
  const m = Number(mes.slice(5))
  const d = Number(hoy.slice(8))
  const epocaAguinaldo = (m === 6 && d >= 20) || (m === 12 && d >= 10)
  const yaAnotado = ingresos.some((i) => i.fecha.startsWith(mes) && /aguinaldo/i.test(`${i.descripcion} ${i.categoria}`))
  const mostrarAguinaldo = !cerradoAguinaldo && epocaAguinaldo && !yaAnotado

  if (!mostrarInactividad && !mostrarAguinaldo) return null

  return (
    <Stack spacing={1}>
      {mostrarAguinaldo && (
        <Alert
          severity="info"
          onClose={cerrarAguinaldo}
          action={
            <Button color="inherit" size="small" sx={{ whiteSpace: 'nowrap' }} onClick={onAnotarIngreso}>
              Anotar aguinaldo
            </Button>
          }
        >
          ¿Ya cobraste el aguinaldo? Anotalo como ingreso para que tus números del mes sean reales.
        </Alert>
      )}
      {mostrarInactividad && (
        <Alert
          severity="info"
          onClose={cerrarInactividad}
          action={
            <Button color="inherit" size="small" sx={{ whiteSpace: 'nowrap' }} onClick={onAnotarGasto}>
              Anotar gasto
            </Button>
          }
        >
          Hace {dias} días que no anotás ningún gasto. Si gastaste algo, anotalo ahora y no se te pasa.
        </Alert>
      )}
    </Stack>
  )
}
