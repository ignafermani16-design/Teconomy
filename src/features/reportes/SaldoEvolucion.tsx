import { Paper, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { FUENTE, compacto, useColores } from '../../shared/chartTheme'
import { moneda } from '../../shared/format'
import ChartCard from './ChartCard'
import ChartTooltip from './ChartTooltip'
import { useReducirMovimiento } from '../../shared/movimiento'

interface Props {
  datos: { mes: string; saldo: number }[]
}

export default function SaldoEvolucion({ datos }: Props) {
  const COLOR = useColores()
  const reducido = useReducirMovimiento()
  const hayDatos = datos.some((d) => d.saldo !== 0)
  const vacio = <Typography color="text.secondary">Todavía no hay saldo para mostrar. Cargá tus cuentas y movimientos.</Typography>

  const grafico = !hayDatos ? (
    vacio
  ) : (
    <div role="img" aria-label="Saldo total al cierre de cada mes. Ver la vista Tabla para el detalle." style={{ fontFamily: FUENTE }}>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={datos} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={COLOR.grilla} />
          <XAxis dataKey="mes" tickLine={false} axisLine={{ stroke: COLOR.base }} tick={{ fill: COLOR.tintaSecundaria, fontSize: 13 }} />
          <YAxis tickLine={false} axisLine={false} width={56} tick={{ fill: COLOR.tintaSecundaria, fontSize: 12 }} tickFormatter={(v: number) => compacto.format(v)} />
          <Tooltip content={<ChartTooltip />} />
          <Line type="monotone" dataKey="saldo" name="Saldo total" stroke={COLOR.serie1} strokeWidth={2.5} dot={{ r: 4 }} isAnimationActive={!reducido} animationDuration={800} />
        </LineChart>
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
            <TableCell>Cierre de</TableCell>
            <TableCell align="right">Saldo total</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {datos.map((d) => (
            <TableRow key={d.mes}>
              <TableCell>{d.mes}</TableCell>
              <TableCell align="right" sx={{ fontWeight: 600, color: d.saldo < 0 ? COLOR.negativo : 'inherit' }}>{moneda.format(d.saldo)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Paper>
  )

  return <ChartCard titulo="Evolución del saldo" subtitulo="Saldo total de tus cuentas al cierre de cada mes (últimos 6 meses)" grafico={grafico} tabla={tabla} />
}
