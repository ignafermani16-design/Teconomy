import { useState } from 'react'
import {
  Box,
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material'
import { alpha, useTheme } from '@mui/material/styles'
import type { Transferencia } from '../../core/models'
import AccionesFila from '../../shared/AccionesFila'
import ConfirmarEliminar from '../../shared/ConfirmarEliminar'
import SoloLector from '../../shared/SoloLector'
import EstadoVacio from '../../shared/EstadoVacio'
import { hoyISO } from '../../shared/fechas'
import { formatearFecha, moneda } from '../../shared/format'
import { IconoTransferencias } from '../../shared/Iconos'
import TarjetaFila from '../../shared/TarjetaFila'
import { useMovil } from '../../shared/useMovil'
import { useCuentasStore } from '../cuentas/cuentasStore'
import { useTransferenciasStore } from './transferenciasStore'

interface Props {
  onEditar: (t: Transferencia) => void
  onNuevo: () => void
}

export default function TransferenciasList({ onEditar, onNuevo }: Props) {
  const transferencias = useTransferenciasStore((s) => s.transferencias)
  const eliminar = useTransferenciasStore((s) => s.eliminar)
  const cuentas = useCuentasStore((s) => s.cuentas)
  const [confirmando, setConfirmando] = useState<Transferencia | null>(null)
  const movil = useMovil()
  const tema = useTheme()

  if (transferencias.length === 0) {
    return (
      <EstadoVacio
        Icono={IconoTransferencias}
        titulo="Todavía no pasaste dinero entre tus cuentas"
        texto="Por ejemplo, de tu banco a tu billetera virtual. Necesitás al menos dos cuentas."
        accion={{ texto: 'Hacer una transferencia', onClick: onNuevo }}
      />
    )
  }

  const nombre = new Map(cuentas.map((c) => [c.id, c.nombre]))
  const hoy = hoyISO()

  return (
    <>
      {movil ? (
        <Stack spacing={1.5}>
          {transferencias.map((t) => (
            <TarjetaFila
              key={t.id}
              apagada={t.fecha > hoy}
              icono={
                <Box
                  aria-hidden
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    display: 'grid',
                    placeItems: 'center',
                    bgcolor: alpha(tema.palette.primary.main, 0.12),
                    color: 'primary.main',
                  }}
                >
                  <IconoTransferencias />
                </Box>
              }
              titulo={`${nombre.get(t.origenId) ?? '—'} → ${nombre.get(t.destinoId) ?? '—'}`}
              detalle={`${formatearFecha(t.fecha)}${t.descripcion ? ` · ${t.descripcion}` : ''}`}
              derecha={moneda.format(t.monto)}
              extra={t.fecha > hoy && <Chip size="small" variant="outlined" label="Próxima" />}
              onAbrir={() => onEditar(t)}
              acciones={<AccionesFila compacta onEditar={() => onEditar(t)} onEliminar={() => setConfirmando(t)} />}
            />
          ))}
        </Stack>
      ) : (
        <Paper>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Fecha</TableCell>
                  <TableCell>Desde</TableCell>
                  <TableCell>Hacia</TableCell>
                  <TableCell>Descripción</TableCell>
                  <TableCell align="right">Monto</TableCell>
                  <TableCell>
                    <SoloLector>Acciones</SoloLector>
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {transferencias.map((t) => (
                  <TableRow
                    key={t.id}
                    sx={{
                      animation: 'fadeIn 0.35s ease backwards',
                      color: t.fecha > hoy ? 'text.secondary' : undefined,
                    }}
                  >
                    <TableCell>{formatearFecha(t.fecha)}</TableCell>
                    <TableCell>{nombre.get(t.origenId) ?? '—'}</TableCell>
                    <TableCell>{nombre.get(t.destinoId) ?? '—'}</TableCell>
                    <TableCell>
                      {t.descripcion}
                      {t.fecha > hoy && (
                        <Chip
                          size="small"
                          variant="outlined"
                          label="Próxima"
                          sx={{ ml: t.descripcion ? 1 : 0 }}
                        />
                      )}
                    </TableCell>
                    <TableCell align="right">{moneda.format(t.monto)}</TableCell>
                    <TableCell align="right">
                      <AccionesFila onEditar={() => onEditar(t)} onEliminar={() => setConfirmando(t)} />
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
        titulo="¿Eliminar esta transferencia?"
        mensaje={
          confirmando &&
          `${moneda.format(confirmando.monto)} de ${nombre.get(confirmando.origenId) ?? '—'} a ${nombre.get(confirmando.destinoId) ?? '—'}, del ${formatearFecha(confirmando.fecha)}. Si te equivocás, podés deshacerlo enseguida.`
        }
        onCancelar={() => setConfirmando(null)}
        onConfirmar={() => {
          if (confirmando) eliminar(confirmando.id)
          setConfirmando(null)
        }}
      />
    </>
  )
}
