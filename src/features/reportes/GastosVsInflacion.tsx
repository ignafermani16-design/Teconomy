import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { FUENTE, useColores } from '../../shared/chartTheme'
import { moneda } from '../../shared/format'
import type { InflacionPorMes } from '../mercado/useInflacion'
import ChartCard from './ChartCard'
import { armarComparacion } from './comparacion'
import { etiquetaMes } from './datos'
import { useReducirMovimiento } from '../../shared/movimiento'

interface Props {
  gastos: { fecha: string; monto: number }[]
  inflacion: InflacionPorMes | null
  cargando: boolean
  error: boolean
  recargar: () => void
  mesTope: string // último mes completo que se puede mostrar
}

const pct = (n: number | null) =>
  n === null ? '—' : `${n > 0 ? '+' : ''}${n.toLocaleString('es-AR', { maximumFractionDigits: 1 })}%`

interface ItemTooltip {
  name?: string | number
  value?: string | number
  color?: string
}

function TooltipPct({ active, payload, label }: { active?: boolean; payload?: readonly ItemTooltip[]; label?: string | number }) {
  const COLOR = useColores()
  if (!active || !payload || payload.length === 0) return null
  return (
    <Box
      sx={{ bgcolor: 'background.paper', border: `1px solid ${COLOR.grilla}`, borderRadius: 1, boxShadow: 3, px: 1.5, py: 1 }}
    >
      <Typography variant="caption" sx={{ color: COLOR.tintaSecundaria, display: 'block' }}>
        {label}
      </Typography>
      {payload.map((p, i) => (
        <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: p.color }} />
          <Typography variant="body2" sx={{ color: COLOR.tintaPrimaria }}>
            {p.name}: <strong>{pct(Number(p.value))}</strong>
          </Typography>
        </Box>
      ))}
    </Box>
  )
}

export default function GastosVsInflacion({ gastos, inflacion, cargando, error, recargar, mesTope }: Props) {
  const COLOR = useColores()
  const reducido = useReducirMovimiento()
  const animacion = { isAnimationActive: !reducido, animationDuration: 800, animationEasing: 'ease-out' as const }

  const subtitulo = 'Cuánto crecieron tus gastos desde el primer mes con datos, contra la inflación del INDEC'

  if (!inflacion) {
    return (
      <ChartCard
        titulo="Tus gastos vs. la inflación"
        subtitulo={subtitulo}
        grafico={
          cargando ? (
            <CircularProgress size={24} />
          ) : (
            <Alert severity="warning" action={<Button onClick={recargar}>Reintentar</Button>}>
              {error ? 'No se pudo cargar la inflación.' : 'Sin datos de inflación.'}
            </Alert>
          )
        }
        tabla={<Typography color="text.secondary">Los datos de inflación no están disponibles.</Typography>}
      />
    )
  }

  const c = armarComparacion(gastos, inflacion, mesTope)
  const datos = c.filas.map((f) => ({
    mes: etiquetaMes(f.mes),
    gastos: f.gastosAcum,
    inflacion: f.inflacionAcum,
  }))

  const hayDatos = c.mesBase !== null && c.filas.filter((f) => f.gastos > 0).length >= 2
  const hayComparacion = c.gastosVar !== null && c.inflacionVar !== null && c.mesFinal !== c.mesBase

  let veredicto = ''
  if (hayComparacion && c.mesBase && c.mesFinal) {
    const dif = (c.gastosVar as number) - (c.inflacionVar as number)
    const periodo = `Entre ${etiquetaMes(c.mesBase, true)} y ${etiquetaMes(c.mesFinal, true)}`
    veredicto =
      Math.abs(dif) < 1
        ? `${periodo}, tus gastos subieron ${pct(c.gastosVar)} y la inflación ${pct(c.inflacionVar)}: fueron parejos.`
        : dif < 0
          ? `${periodo}, tus gastos subieron ${pct(c.gastosVar)} y la inflación ${pct(c.inflacionVar)}: gastás menos en términos reales.`
          : `${periodo}, tus gastos subieron ${pct(c.gastosVar)} y la inflación ${pct(c.inflacionVar)}: tus gastos crecieron más que los precios.`
  }

  const grafico = !hayDatos ? (
    <Typography color="text.secondary">Para comparar necesitás gastos de al menos dos meses cerrados. El mes en curso no cuenta porque todavía está incompleto.</Typography>
  ) : (
    <div
      role="img"
      aria-label={`Variación acumulada de tus gastos y de la inflación. ${veredicto} Ver la vista Tabla para el detalle.`}
      style={{ fontFamily: FUENTE }}
    >
      {veredicto && (
        <Typography variant="body2" sx={{ mb: 1 }}>
          {veredicto}
        </Typography>
      )}
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={datos} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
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
            tickFormatter={(v: number) => `${v}%`}
          />
          <Tooltip content={<TooltipPct />} />
          <Legend
            verticalAlign="top"
            align="left"
            iconType="circle"
            iconSize={10}
            wrapperStyle={{ paddingBottom: 8 }}
            formatter={(value) => <span style={{ color: COLOR.tintaSecundaria }}>{value}</span>}
          />
          <Line
            dataKey="gastos"
            name="Tus gastos"
            stroke={COLOR.serie2}
            strokeWidth={2.5}
            dot={{ r: 4 }}
            connectNulls={false}
            {...animacion}
          />
          <Line
            dataKey="inflacion"
            name="Inflación"
            stroke={COLOR.serie1}
            strokeWidth={2.5}
            dot={{ r: 4 }}
            connectNulls={false}
            {...animacion}
          />
        </LineChart>
      </ResponsiveContainer>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
        Los gastos de un solo mes pueden variar por compras grandes. La inflación se publica con
        retraso, por eso los últimos meses pueden no tener dato todavía.
      </Typography>
    </div>
  )

  const tabla = !hayDatos ? (
    <Typography color="text.secondary">Para comparar necesitás gastos de al menos dos meses cerrados. El mes en curso no cuenta porque todavía está incompleto.</Typography>
  ) : (
    <Paper variant="outlined">
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Mes</TableCell>
            <TableCell align="right">Gastos</TableCell>
            <TableCell align="right">Variación de gastos</TableCell>
            <TableCell align="right">Inflación del mes</TableCell>
            <TableCell align="right">Inflación acumulada</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {c.filas.map((f) => (
            <TableRow key={f.mes}>
              <TableCell>{etiquetaMes(f.mes)}</TableCell>
              <TableCell align="right">{moneda.format(f.gastos)}</TableCell>
              <TableCell align="right">{pct(f.gastosAcum)}</TableCell>
              <TableCell align="right">{f.inflacionMes === null ? '—' : `${f.inflacionMes.toLocaleString('es-AR')}%`}</TableCell>
              <TableCell align="right">{pct(f.inflacionAcum)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Paper>
  )

  return <ChartCard titulo="Tus gastos vs. la inflación" subtitulo={subtitulo} grafico={grafico} tabla={tabla} />
}
