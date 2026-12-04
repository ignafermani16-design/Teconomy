import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { FUENTE, compacto, useColores } from '../../shared/chartTheme'
import { moneda } from '../../shared/format'
import ChartCard from './ChartCard'
import ChartTooltip from './ChartTooltip'
import { useReducirMovimiento } from '../../shared/movimiento'

interface Props {
  datos: { mes: string; ingresos: number; gastos: number }[]
}

export default function IngresosVsGastos({ datos }: Props) {
  const COLOR = useColores()
  const reducido = useReducirMovimiento()
  const animacion = { isAnimationActive: !reducido, animationDuration: 800, animationEasing: 'ease-out' as const }
  const hayDatos = datos.some((d) => d.ingresos > 0 || d.gastos > 0)

  const vacio = <Typography color="text.secondary">Todavía no hay movimientos en estos meses.</Typography>

  const grafico = !hayDatos ? (
    vacio
  ) : (
    <div
      role="img"
      aria-label="Ingresos y gastos de los últimos 6 meses. Ver la vista Tabla para el detalle."
      style={{ fontFamily: FUENTE }}
    >
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={datos} barGap={2} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={COLOR.grilla} />
          <XAxis
            dataKey="mes"
            tickLine={false}
            axisLine={{ stroke: COLOR.base }}
            tick={{ fill: COLOR.tintaSecundaria, fontSize: 13 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={56}
            tick={{ fill: COLOR.tintaSecundaria, fontSize: 12 }}
            tickFormatter={(v: number) => compacto.format(v)}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: COLOR.hover }} />
          <Legend
            verticalAlign="top"
            align="left"
            iconType="circle"
            iconSize={10}
            itemSorter={null}
            wrapperStyle={{ paddingBottom: 8 }}
            formatter={(value) => <span style={{ color: COLOR.tintaSecundaria }}>{value}</span>}
          />
          <Bar dataKey="ingresos" name="Ingresos" fill={COLOR.serie1} barSize={18} radius={[4, 4, 0, 0]} {...animacion} />
          <Bar dataKey="gastos" name="Gastos" fill={COLOR.serie2} barSize={18} radius={[4, 4, 0, 0]} {...animacion} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )

  const tabla = !hayDatos ? (
    vacio
  ) : (
    <Paper variant="outlined">
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Mes</TableCell>
            <TableCell align="right">Ingresos</TableCell>
            <TableCell align="right">Gastos</TableCell>
            <TableCell align="right">Balance</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {datos.map((d) => {
            const balance = d.ingresos - d.gastos
            return (
              <TableRow key={d.mes}>
                <TableCell>{d.mes}</TableCell>
                <TableCell align="right">{moneda.format(d.ingresos)}</TableCell>
                <TableCell align="right">{moneda.format(d.gastos)}</TableCell>
                <TableCell
                  align="right"
                  sx={{ color: balance < 0 ? COLOR.negativo : 'inherit', fontWeight: 600 }}
                >
                  {moneda.format(balance)}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </Paper>
  )

  return (
    <ChartCard
      titulo="Ingresos vs. gastos"
      subtitulo="Últimos 6 meses"
      grafico={grafico}
      tabla={tabla}
    />
  )
}
