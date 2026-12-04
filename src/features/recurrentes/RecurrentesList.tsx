import { useState } from 'react'
import {
  FormControlLabel,
  Paper,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import type { Recurrente } from '../../core/models'
import AccionesFila from '../../shared/AccionesFila'
import ChipCategoria from '../../shared/categorias'
import ConfirmarEliminar from '../../shared/ConfirmarEliminar'
import SoloLector from '../../shared/SoloLector'
import EstadoVacio from '../../shared/EstadoVacio'
import { moneda } from '../../shared/format'
import { IconoSuscripciones } from '../../shared/Iconos'
import TarjetaFila from '../../shared/TarjetaFila'
import { useMovil } from '../../shared/useMovil'
import { useCuentasStore } from '../cuentas/cuentasStore'
import { useRecurrentesStore } from './recurrentesStore'

interface Props {
  onEditar: (r: Recurrente) => void
  onNuevo: () => void
}

export default function RecurrentesList({ onEditar, onNuevo }: Props) {
  const recurrentes = useRecurrentesStore((s) => s.recurrentes)
  const actualizar = useRecurrentesStore((s) => s.actualizar)
  const eliminar = useRecurrentesStore((s) => s.eliminar)
  const cuentas = useCuentasStore((s) => s.cuentas)
  const [confirmando, setConfirmando] = useState<Recurrente | null>(null)
  const movil = useMovil()

  if (recurrentes.length === 0) {
    return (
      <EstadoVacio
        Icono={IconoSuscripciones}
        titulo="Todavía no cargaste pagos que se repiten"
        texto="Alquiler, internet, Netflix, el gimnasio… Cargalo una sola vez y aparece solo en Gastos cada mes."
        accion={{ texto: 'Cargar mi primer pago', onClick: onNuevo }}
      />
    )
  }

  const nombreCuenta = new Map(cuentas.map((c) => [c.id, c.nombre]))
  const totalMensual = recurrentes.filter((r) => r.activa).reduce((acc, r) => acc + r.monto, 0)

  const alternar = (r: Recurrente) => {
    const { id, ...datos } = r
    actualizar(id, { ...datos, activa: !r.activa })
  }

  const interruptor = (r: Recurrente) => (
    <Switch
      size="small"
      checked={r.activa}
      onChange={() => alternar(r)}
      slotProps={{ input: { 'aria-label': `Activar ${r.descripcion}` } }}
    />
  )

  return (
    <Stack spacing={2}>
      <Typography sx={{ fontWeight: 600 }}>
        Total mensual: {moneda.format(totalMensual)}
        <Typography component="span" color="text.secondary" sx={{ ml: 1.5, fontSize: '0.875rem', fontWeight: 400 }}>
          (solo los activos)
        </Typography>
      </Typography>

      {movil ? (
        <Stack spacing={1.5}>
          {recurrentes.map((r) => (
            <TarjetaFila
              key={r.id}
              apagada={!r.activa}
              icono={<ChipCategoria nombre={r.categoria} tam={44} conTexto={false} />}
              titulo={r.descripcion}
              detalle={`${r.categoria} · ${nombreCuenta.get(r.cuentaId) ?? '—'} · día ${r.dia}`}
              derecha={moneda.format(r.monto)}
              extra={
                <FormControlLabel
                  control={interruptor(r)}
                  label={r.activa ? 'Activo' : 'Pausado'}
                  sx={{ ml: 0, color: 'text.secondary' }}
                />
              }
              onAbrir={() => onEditar(r)}
              acciones={<AccionesFila compacta onEditar={() => onEditar(r)} onEliminar={() => setConfirmando(r)} />}
            />
          ))}
        </Stack>
      ) : (
        <Paper>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Nombre</TableCell>
                  <TableCell>Categoría</TableCell>
                  <TableCell>Cuenta</TableCell>
                  <TableCell>Día</TableCell>
                  <TableCell align="right">Monto</TableCell>
                  <TableCell align="center">Activa</TableCell>
                  <TableCell>
                    <SoloLector>Acciones</SoloLector>
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {recurrentes.map((r) => (
                  <TableRow
                    key={r.id}
                    sx={{
                      animation: 'fadeIn 0.35s ease backwards',
                      color: r.activa ? undefined : 'text.secondary',
                    }}
                  >
                    <TableCell>{r.descripcion}</TableCell>
                    <TableCell>
                      <ChipCategoria nombre={r.categoria} />
                    </TableCell>
                    <TableCell>{nombreCuenta.get(r.cuentaId) ?? '—'}</TableCell>
                    <TableCell>{r.dia}</TableCell>
                    <TableCell align="right">{moneda.format(r.monto)}</TableCell>
                    <TableCell align="center">{interruptor(r)}</TableCell>
                    <TableCell align="right">
                      <AccionesFila onEditar={() => onEditar(r)} onEliminar={() => setConfirmando(r)} />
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
        titulo="¿Eliminar este pago que se repite?"
        mensaje={
          confirmando &&
          `Se va a eliminar "${confirmando.descripcion}" y no se va a cobrar más. Los gastos que ya se cargaron en meses anteriores se mantienen. Esta acción no se puede deshacer.`
        }
        onCancelar={() => setConfirmando(null)}
        onConfirmar={() => {
          if (confirmando) eliminar(confirmando.id)
          setConfirmando(null)
        }}
      />
    </Stack>
  )
}
