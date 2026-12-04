import { useState } from 'react'
import {
  Box,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import type { Presupuesto } from '../../core/models'
import AccionesFila from '../../shared/AccionesFila'
import ChipCategoria from '../../shared/categorias'
import ConfirmarEliminar from '../../shared/ConfirmarEliminar'
import SoloLector from '../../shared/SoloLector'
import EstadoVacio from '../../shared/EstadoVacio'
import { moneda } from '../../shared/format'
import { IconoPresupuestos } from '../../shared/Iconos'
import TarjetaFila from '../../shared/TarjetaFila'
import { useMovil } from '../../shared/useMovil'
import { useGastosConProyeccion } from '../recurrentes/proyeccion'
import { usePresupuestosStore } from './presupuestosStore'

interface Props {
  mes: string // formato YYYY-MM
  onEditar: (presupuesto: Presupuesto) => void
  onNuevo: () => void
}

function Barra({ pct }: { pct: number }) {
  // un solo color calmo; el rojo queda reservado para cuando el límite se pasó
  const color = pct > 100 ? 'error' : 'primary'
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 140 }}>
      <LinearProgress
        variant="determinate"
        value={Math.min(pct, 100)}
        color={color}
        sx={{
          flexGrow: 1,
          height: 8,
          borderRadius: 4,
          // la barra "crece" al aparecer y al cambiar de valor
          '& .MuiLinearProgress-bar': {
            borderRadius: 4,
            animation: 'crecerBarra 0.9s cubic-bezier(0.2, 0.8, 0.2, 1) backwards',
            transition: 'transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1)',
          },
        }}
      />
      <Typography variant="caption" sx={{ width: 40, textAlign: 'right' }}>
        {Math.round(pct)}%
      </Typography>
    </Box>
  )
}

export default function PresupuestosList({ mes, onEditar, onNuevo }: Props) {
  const presupuestos = usePresupuestosStore((s) => s.presupuestos)
  const eliminar = usePresupuestosStore((s) => s.eliminar)
  const { todos: gastos, proyectados } = useGastosConProyeccion()
  const [confirmando, setConfirmando] = useState<Presupuesto | null>(null)
  const movil = useMovil()

  if (presupuestos.length === 0) {
    return (
      <EstadoVacio
        Icono={IconoPresupuestos}
        titulo="Todavía no definiste límites"
        texto="Elegí una categoría (por ejemplo Alimentos) y cuánto querés gastar como máximo por mes. Te vamos a mostrar cuánto te queda."
        accion={{ texto: 'Definir mi primer límite', onClick: onNuevo }}
      />
    )
  }

  // Gastado en el mes elegido, por categoría
  const gastadoPorCategoria = new Map<string, number>()
  for (const g of gastos) {
    if (!g.fecha.startsWith(mes)) continue
    gastadoPorCategoria.set(g.categoria, (gastadoPorCategoria.get(g.categoria) ?? 0) + g.monto)
  }

  const proyectadoDelMes = proyectados
    .filter((g) => g.fecha.startsWith(mes))
    .reduce((acc, g) => acc + g.monto, 0)

  const datos = presupuestos.map((p) => {
    const gastado = gastadoPorCategoria.get(p.categoria) ?? 0
    const disponible = p.limite - gastado
    return { p, gastado, disponible, pct: (gastado / p.limite) * 100 }
  })
  const textoDisponible = (d: number) => (d < 0 ? `Excedido ${moneda.format(-d)}` : moneda.format(d))

  return (
    <Stack spacing={2}>
      {proyectadoDelMes > 0 && (
        <Typography variant="body2" color="text.secondary">
          Incluye {moneda.format(proyectadoDelMes)} de pagos que se repiten y todavía no se cobraron
          (proyección).
        </Typography>
      )}

      {movil ? (
        <Stack spacing={1.5}>
          {datos.map(({ p, gastado, disponible, pct }) => (
            <TarjetaFila
              key={p.id}
              icono={<ChipCategoria nombre={p.categoria} tam={44} conTexto={false} />}
              titulo={p.categoria}
              detalle={`Gastado ${moneda.format(gastado)} de ${moneda.format(p.limite)}`}
              derecha={
                <Box component="span" sx={{ color: disponible < 0 ? 'error.main' : 'inherit' }}>
                  {textoDisponible(disponible)}
                </Box>
              }
              extra={<Barra pct={pct} />}
              onAbrir={() => onEditar(p)}
              acciones={<AccionesFila compacta onEditar={() => onEditar(p)} onEliminar={() => setConfirmando(p)} />}
            />
          ))}
        </Stack>
      ) : (
        <Paper>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Categoría</TableCell>
                  <TableCell align="right">Gastado</TableCell>
                  <TableCell align="right">Límite</TableCell>
                  <TableCell align="right">Disponible</TableCell>
                  <TableCell sx={{ minWidth: 160 }}>Uso</TableCell>
                  <TableCell>
                    <SoloLector>Acciones</SoloLector>
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {datos.map(({ p, gastado, disponible, pct }) => (
                  <TableRow key={p.id} sx={{ animation: 'fadeIn 0.35s ease backwards' }}>
                    <TableCell>
                      <ChipCategoria nombre={p.categoria} />
                    </TableCell>
                    <TableCell align="right">{moneda.format(gastado)}</TableCell>
                    <TableCell align="right">{moneda.format(p.limite)}</TableCell>
                    <TableCell
                      align="right"
                      sx={{ color: disponible < 0 ? 'error.main' : 'inherit', fontWeight: 600 }}
                    >
                      {textoDisponible(disponible)}
                    </TableCell>
                    <TableCell>
                      <Barra pct={pct} />
                    </TableCell>
                    <TableCell align="right">
                      <AccionesFila onEditar={() => onEditar(p)} onEliminar={() => setConfirmando(p)} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      <ConfirmarEliminar
        abierto={!!confirmando}
        titulo="¿Eliminar este límite?"
        mensaje={confirmando && `Se va a eliminar el límite de ${moneda.format(confirmando.limite)} para ${confirmando.categoria}. Si te equivocás, podés deshacerlo enseguida.`}
        onCancelar={() => setConfirmando(null)}
        onConfirmar={() => {
          if (confirmando) eliminar(confirmando.id)
          setConfirmando(null)
        }}
      />
    </Stack>
  )
}
