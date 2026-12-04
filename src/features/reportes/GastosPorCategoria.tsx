import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { FUENTE, useColores } from '../../shared/chartTheme'
import { moneda } from '../../shared/format'
import ChartCard from './ChartCard'
import ChartTooltip from './ChartTooltip'
import { useReducirMovimiento } from '../../shared/movimiento'

interface Props {
  datos: { categoria: string; total: number }[]
  mesTexto: string
}

export default function GastosPorCategoria({ datos, mesTexto }: Props) {
  const COLOR = useColores()
  const reducido = useReducirMovimiento()
  const total = datos.reduce((acc, d) => acc + d.total, 0)

  const vacio = <Typography color="text.secondary">No hay gastos en este mes.</Typography>

  const grafico =
    datos.length === 0 ? (
      vacio
    ) : (
      <div
        role="img"
        aria-label={`Gastos por categoría en ${mesTexto}. Ver la vista Tabla para el detalle.`}
        style={{ fontFamily: FUENTE }}
      >
        <ResponsiveContainer width="100%" height={datos.length * 40 + 24}>
          <BarChart data={datos} layout="vertical" margin={{ top: 4, right: 110, bottom: 4, left: 0 }}>
            <XAxis type="number" hide />
            <YAxis
              type="category"
              dataKey="categoria"
              width={100}
              tickLine={false}
              axisLine={{ stroke: COLOR.base }}
              tick={{ fill: COLOR.tintaSecundaria, fontSize: 13 }}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: COLOR.hover }} />
            <Bar
              dataKey="total"
              name="total"
              fill={COLOR.serie1}
              barSize={20}
              radius={[0, 4, 4, 0]}
              isAnimationActive={!reducido}
              animationDuration={800}
              animationEasing="ease-out"
            >
              <LabelList
                dataKey="total"
                position="right"
                fill={COLOR.tintaPrimaria}
                fontSize={12}
                formatter={(v: unknown) => moneda.format(Number(v))}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    )

  const tabla =
    datos.length === 0 ? (
      vacio
    ) : (
      <Paper variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Categoría</TableCell>
              <TableCell align="right">Gastado</TableCell>
              <TableCell align="right">% del total</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {datos.map((d) => (
              <TableRow key={d.categoria}>
                <TableCell>{d.categoria}</TableCell>
                <TableCell align="right">{moneda.format(d.total)}</TableCell>
                <TableCell align="right">{Math.round((d.total / total) * 100)}%</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
    )

  return (
    <ChartCard
      titulo="Gastos por categoría"
      subtitulo={`${mesTexto} · de mayor a menor`}
      grafico={grafico}
      tabla={tabla}
    />
  )
}
