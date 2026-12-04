import { useState } from 'react'
import { Stack, TextField, Typography } from '@mui/material'
import TituloPagina from '../../shared/TituloPagina'
import { useGastosConProyeccion } from '../recurrentes/proyeccion'
import { mesActual, moneda } from '../../shared/format'
import { useInflacion } from '../mercado/useInflacion'
import { useIngresosStore } from '../ingresos/ingresosStore'
import { useCuentasStore } from '../cuentas/cuentasStore'
import { useGastosStore } from '../gastos/gastosStore'
import { useTransferenciasStore } from '../transferencias/transferenciasStore'
import { hoyISO } from '../../shared/fechas'
import { etiquetaMes, evolucionSaldo, gastosPorCategoria, totalDelMes, ultimosMeses } from './datos'
import GastosChicos from './GastosChicos'
import GastosPorCategoria from './GastosPorCategoria'
import GastosVsInflacion from './GastosVsInflacion'
import IngresosVsGastos from './IngresosVsGastos'
import ResumenKpis from './ResumenKpis'
import SaldoEvolucion from './SaldoEvolucion'
import SoloPro from '../suscripcion/SoloPro'
import { IconoTendencia } from '../../shared/Iconos'

export default function ReportesPage() {
  const [mes, setMes] = useState(mesActual())
  const { todos: gastos, proyectados } = useGastosConProyeccion()
  const ingresos = useIngresosStore((s) => s.ingresos)
  const cuentas = useCuentasStore((s) => s.cuentas)
  const gastosReales = useGastosStore((s) => s.gastos)
  const transferencias = useTransferenciasStore((s) => s.transferencias)
  const inflacion = useInflacion()
  // el mes en curso está incompleto: la comparación llega hasta el último mes cerrado
  const mesTope = mes < mesActual() ? mes : ultimosMeses(mesActual(), 2)[0]

  const porMes = ultimosMeses(mes, 6).map((m) => ({
    mes: etiquetaMes(m),
    ingresos: totalDelMes(ingresos, m),
    gastos: totalDelMes(gastos, m),
  }))

  const proyectadoDelMes = totalDelMes(proyectados, mes)

  return (
    <Stack spacing={3}>
      <TituloPagina
        titulo="Reportes"
        ayuda="Gráficos que muestran en qué gastás, cuánto entra y cuánto sale cada mes, y cómo se comparan tus gastos con la inflación."
      >
        <TextField
          label="Mes"
          type="month"
          size="small"
          value={mes}
          onChange={(e) => e.target.value && setMes(e.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />
      </TituloPagina>

      {proyectadoDelMes > 0 && (
        <Typography variant="body2" color="text.secondary">
          Incluye {moneda.format(proyectadoDelMes)} de pagos que se repiten y todavía no se cobraron
          (proyección).
        </Typography>
      )}

      <ResumenKpis ingresos={totalDelMes(ingresos, mes)} gastos={totalDelMes(gastos, mes)} />
      <GastosPorCategoria datos={gastosPorCategoria(gastos, mes)} mesTexto={etiquetaMes(mes, true)} />
      <SoloPro
        compacto
        titulo="Más reportes"
        texto="Tus gastos comparados con la inflación, ingresos y gastos de los últimos 6 meses, cómo evolucionó tu saldo y los gastos chicos que suman mucho."
        Icono={IconoTendencia}
      >
        <GastosChicos gastos={gastos} mes={mes} mesTexto={etiquetaMes(mes, true)} />
        <IngresosVsGastos datos={porMes} />
        <SaldoEvolucion datos={evolucionSaldo(cuentas, gastosReales, ingresos, transferencias, ultimosMeses(mes, 6), hoyISO())} />
        <GastosVsInflacion
          gastos={gastos}
          inflacion={inflacion.datos}
          cargando={inflacion.cargando}
          error={inflacion.error}
          recargar={inflacion.recargar}
          mesTope={mesTope}
        />
      </SoloPro>
    </Stack>
  )
}
