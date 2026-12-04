import { useState } from 'react'
import { Divider, LinearProgress, Paper, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import { nivelDeLimite, usoDeLimites } from '../../core/calculos'
import { hoyISO } from '../../shared/fechas'
import { moneda } from '../../shared/format'
import { useGastosStore } from '../gastos/gastosStore'
import { useIngresosFijosStore } from '../ingresos/ingresosFijosStore'
import { useIngresosStore } from '../ingresos/ingresosStore'
import { usePresupuestosStore } from '../presupuestos/presupuestosStore'
import { aproximarPorDia, aproximarRestante, inicioDeCiclo, nombreMes } from './periodo'

const CLAVE = 'teconomy-periodo'

function leerModo(): 'mes' | 'ciclo' {
  try {
    return localStorage.getItem(CLAVE) === 'ciclo' ? 'ciclo' : 'mes'
  } catch {
    return 'mes'
  }
}

// "Este mes": lo gastado (todo) y, abajo, lo gastado dentro de los límites
export default function TarjetaEsteMes() {
  const gastos = useGastosStore((s) => s.gastos)
  const ingresos = useIngresosStore((s) => s.ingresos)
  const presupuestos = usePresupuestosStore((s) => s.presupuestos)
  const fijo = useIngresosFijosStore((s) => s.fijos.find((f) => f.activa && f.categoria === 'Sueldo') ?? s.fijos.find((f) => f.activa))
  const [modo, setModo] = useState<'mes' | 'ciclo'>(leerModo)

  const hoy = hoyISO()
  const mes = hoy.slice(0, 7)
  const usaCiclo = modo === 'ciclo' && !!fijo
  const desde = usaCiclo ? inicioDeCiclo(fijo.dia, hoy) : `${mes}-01`
  const enPeriodo = (f: string) => f >= desde && f <= hoy

  const gastado = gastos.filter((g) => enPeriodo(g.fecha)).reduce((a, g) => a + g.monto, 0)
  const ingresado = ingresos.filter((i) => enPeriodo(i.fecha)).reduce((a, i) => a + i.monto, 0)

  // Los límites son por mes calendario; solo cuentan las categorías que tienen límite
  const { limiteTotal, gastadoConLimite, pctTotal: pct } = usoDeLimites(presupuestos, gastos, hoy)
  const nivel = nivelDeLimite(pct)
  const colorBarra = nivel === 'excedido' ? 'warning' : 'primary'
  const restanteAprox = aproximarRestante(limiteTotal - gastadoConLimite)
  const porDia = aproximarPorDia(restanteAprox, hoy)

  const cambiarModo = (nuevo: 'mes' | 'ciclo' | null) => {
    if (!nuevo) return
    setModo(nuevo)
    try {
      localStorage.setItem(CLAVE, nuevo)
    } catch {
      /* vale solo para esta sesión */
    }
  }

  const diaCobro = fijo ? new Date(Number(desde.slice(0, 4)), Number(desde.slice(5, 7)) - 1, Number(desde.slice(8))) : null

  return (
    <Paper sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 1, mb: 0.5 }}>
        <Typography color="text.secondary">
          {usaCiclo ? 'Desde que cobraste' : 'Este mes'}
          {usaCiclo && diaCobro && ` (${diaCobro.toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })})`}
        </Typography>
        {fijo && (
          <ToggleButtonGroup exclusive size="small" value={modo} onChange={(_, v) => cambiarModo(v)} aria-label="Período">
            <ToggleButton value="mes">Mes</ToggleButton>
            <ToggleButton value="ciclo">Desde que cobré</ToggleButton>
          </ToggleButtonGroup>
        )}
      </Stack>

      <Typography variant="h5" component="p" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
        Gastaste {moneda.format(gastado)}
        {limiteTotal === 0 && (
          <Typography component="span" color="text.secondary" sx={{ fontWeight: 400, fontSize: '1rem' }}>
            {' '}· Ingresaste {moneda.format(ingresado)}
          </Typography>
        )}
      </Typography>

      {limiteTotal > 0 && (
        <>
          <Divider sx={{ my: 2 }} />
          <Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
            De tus límites de {nombreMes(mes)}: {moneda.format(gastadoConLimite)} de {moneda.format(limiteTotal)}
          </Typography>
          <LinearProgress
            variant="determinate"
            value={Math.min(pct, 100)}
            color={colorBarra}
            aria-label="Uso de los límites de gasto del mes"
            sx={{ height: 10, borderRadius: 5, my: 1.5, '& .MuiLinearProgress-bar': { borderRadius: 5 } }}
          />
          <Typography color="text.secondary">
            {pct > 100
              ? `Pasaste tus límites por ${moneda.format(gastadoConLimite - limiteTotal)}.`
              : restanteAprox > 0
                ? `Te quedan unos ${moneda.format(restanteAprox)} para el resto del mes${porDia > 0 ? ` (unos ${moneda.format(porDia)} por día)` : ''}.`
                : 'Ya casi llegás a tus límites del mes.'}
          </Typography>
          {pct <= 100 && restanteAprox > 0 && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Es aproximado, con un margen chico a tu favor.
            </Typography>
          )}
        </>
      )}
    </Paper>
  )
}
