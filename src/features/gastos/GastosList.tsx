import { Fragment, useState } from 'react'
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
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
import type { Gasto } from '../../core/models'
import AccionesFila from '../../shared/AccionesFila'
import Buscador from '../../shared/Buscador'
import FiltrosMovimiento from '../../shared/FiltrosMovimiento'
import SelectorMes from '../../shared/SelectorMes'
import ChipCategoria from '../../shared/categorias'
import ConfirmarEliminar from '../../shared/ConfirmarEliminar'
import SoloLector from '../../shared/SoloLector'
import EstadoVacio from '../../shared/EstadoVacio'
import { agruparPorDia } from '../../shared/dias'
import EncabezadoDia from '../../shared/EncabezadoDia'
import { tituloDia } from '../../shared/dias'
import { hoyISO } from '../../shared/fechas'
import { formatearFecha, mesActual, moneda } from '../../shared/format'
import { IconoGastos } from '../../shared/Iconos'
import TarjetaFila from '../../shared/TarjetaFila'
import { useMovil } from '../../shared/useMovil'
import { useCuentasStore } from '../cuentas/cuentasStore'
import { useGastosStore } from './gastosStore'

interface Props {
  onEditar: (gasto: Gasto) => void
  onNuevo: () => void
}

export default function GastosList({ onEditar, onNuevo }: Props) {
  const gastos = useGastosStore((s) => s.gastos)
  const eliminar = useGastosStore((s) => s.eliminar)
  const eliminarCuotas = useGastosStore((s) => s.eliminarCuotas)
  const [borrando, setBorrando] = useState<Gasto | null>(null) // compra en cuotas: pregunta cuáles
  const [confirmando, setConfirmando] = useState<Gasto | null>(null) // gasto común
  const [busqueda, setBusqueda] = useState('')
  const [categoria, setCategoria] = useState('')
  const [cuentaF, setCuentaF] = useState('')
  const [mes, setMes] = useState<string | null>(mesActual())
  const cuentas = useCuentasStore((s) => s.cuentas)
  const movil = useMovil()

  if (gastos.length === 0) {
    return (
      <EstadoVacio
        Icono={IconoGastos}
        titulo="Todavía no anotaste gastos"
        texto="Anotá lo que gastás y vas a ver en qué se va tu dinero. Si pagás en cuotas, también lo podés cargar."
        accion={{ texto: 'Anotar mi primer gasto', onClick: onNuevo }}
      />
    )
  }

  const nombreCuenta = new Map(cuentas.map((c) => [c.id, c.nombre]))
  const hoy = hoyISO()
  const q = busqueda.trim().toLowerCase()
  const delMes = (mes ? gastos.filter((x) => x.fecha.startsWith(mes)) : gastos).filter(
    (x) => (!categoria || x.categoria === categoria) && (!cuentaF || x.cuentaId === cuentaF),
  )
  const categoriasUsadas = [...new Set(gastos.map((x) => x.categoria))].sort((a, b) => a.localeCompare(b, 'es'))
  const visibles = q
    ? delMes.filter((g) =>
        `${g.descripcion} ${g.categoria} ${nombreCuenta.get(g.cuentaId) ?? ''}`.toLowerCase().includes(q),
      )
    : delMes
  const total = visibles.filter((g) => g.fecha <= hoy).reduce((acc, g) => acc + g.monto, 0)
  const proximos = visibles.filter((g) => g.fecha > hoy)
  const totalProximos = proximos.reduce((acc, g) => acc + g.monto, 0)

  const grupos = agruparPorDia([...visibles].sort((a, b) => b.fecha.localeCompare(a.fecha)))
  const conAnio = mes === null

  const eliminarGasto = (g: Gasto) => (g.cuotaGrupo ? setBorrando(g) : setConfirmando(g))

  const etiquetas = (g: Gasto) => (
    <>
      {g.cuotaGrupo && <Chip size="small" label={`Cuota ${g.cuotaNro}/${g.cuotaTotal}`} />}
      {g.recurrenteId && <Chip size="small" label="Se repite" />}
      {g.fecha > hoy && <Chip size="small" variant="outlined" label="Próximo" />}
    </>
  )

  const resumen = (
    <Typography sx={{ fontWeight: 600 }}>
      {q || categoria || cuentaF ? `${visibles.length} resultado${visibles.length === 1 ? '' : 's'} · ` : ''}Total: {moneda.format(total)}
      {proximos.length > 0 && (
        <Typography component="span" color="text.secondary" sx={{ ml: 1.5, fontSize: '0.875rem', fontWeight: 400 }}>
          + {moneda.format(totalProximos)} en {proximos.length} pagos próximos
        </Typography>
      )}
    </Typography>
  )

  const sinResultados = (
    <Typography color="text.secondary" sx={{ p: 2 }}>
      {q ? `No encontramos gastos que coincidan con "${busqueda}".` : 'No hay gastos en este período.'}
    </Typography>
  )

  return (
    <Stack spacing={2}>
      <SelectorMes mes={mes} onCambio={setMes} />
      <FiltrosMovimiento categorias={categoriasUsadas} cuentas={cuentas} categoria={categoria} cuenta={cuentaF} onCategoria={setCategoria} onCuenta={setCuentaF} />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}>
        <Buscador valor={busqueda} onCambio={setBusqueda} placeholder="Buscar gastos" />
        {resumen}
      </Stack>

      {visibles.length === 0 ? (
        <Paper>{sinResultados}</Paper>
      ) : movil ? (
        <Stack spacing={2}>
          {grupos.map((gr) => (
            <Box key={gr.fecha}>
              <EncabezadoDia fecha={gr.fecha} hoy={hoy} conAnio={conAnio} />
              <Stack spacing={1}>
          {gr.items.map((g) => (
            <TarjetaFila
              key={g.id}
              apagada={g.fecha > hoy}
              icono={<ChipCategoria nombre={g.categoria} tam={44} conTexto={false} />}
              titulo={g.descripcion || g.categoria}
              detalle={`${g.categoria} · ${nombreCuenta.get(g.cuentaId) ?? '—'}`}
              derecha={`−${moneda.format(g.monto)}`}
              extra={
                (g.cuotaGrupo || g.recurrenteId || g.fecha > hoy) && (
                  <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                    {etiquetas(g)}
                  </Stack>
                )
              }
              onAbrir={() => onEditar(g)}
              acciones={<AccionesFila compacta onEditar={() => onEditar(g)} onEliminar={() => eliminarGasto(g)} />}
            />
          ))}
              </Stack>
            </Box>
          ))}
        </Stack>
      ) : (
        <Paper>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Descripción</TableCell>
                  <TableCell>Categoría</TableCell>
                  <TableCell>Cuenta</TableCell>
                  <TableCell align="right">Monto</TableCell>
                  <TableCell>
                    <SoloLector>Acciones</SoloLector>
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {grupos.map((gr) => (
                  <Fragment key={gr.fecha}>
                    <TableRow>
                      <TableCell colSpan={5} sx={{ bgcolor: 'action.hover', fontWeight: 700, py: 1 }}>
                        {tituloDia(gr.fecha, hoy, conAnio)}
                      </TableCell>
                    </TableRow>
                {gr.items.map((g) => (
                  <TableRow
                    key={g.id}
                    sx={{
                      animation: 'fadeIn 0.35s ease backwards',
                      color: g.fecha > hoy ? 'text.secondary' : undefined,
                    }}
                  >
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
                        {g.descripcion}
                        {etiquetas(g)}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <ChipCategoria nombre={g.categoria} />
                    </TableCell>
                    <TableCell>{nombreCuenta.get(g.cuentaId) ?? '—'}</TableCell>
                    <TableCell align="right">−{moneda.format(g.monto)}</TableCell>
                    <TableCell align="right">
                      <AccionesFila onEditar={() => onEditar(g)} onEliminar={() => eliminarGasto(g)} />
                    </TableCell>
                  </TableRow>
                ))}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      <ConfirmarEliminar
        abierto={!!confirmando}
        titulo="¿Eliminar este gasto?"
        mensaje={
          confirmando &&
          `${moneda.format(confirmando.monto)} en ${confirmando.categoria}${confirmando.descripcion ? ` (${confirmando.descripcion})` : ''}, del ${formatearFecha(confirmando.fecha)}. Si te equivocás, podés deshacerlo enseguida.`
        }
        onCancelar={() => setConfirmando(null)}
        onConfirmar={() => {
          if (confirmando) eliminar(confirmando.id)
          setConfirmando(null)
        }}
      />

      <Dialog open={!!borrando} onClose={() => setBorrando(null)} fullWidth maxWidth="xs">
        <DialogTitle>Eliminar cuota</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Esta compra está en {borrando?.cuotaTotal} cuotas. ¿Qué querés eliminar?
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, flexWrap: 'wrap', gap: 1 }}>
          <Button variant="contained" onClick={() => setBorrando(null)} autoFocus sx={{ minHeight: 44 }}>
            No, cancelar
          </Button>
          <Button
            color="error"
            onClick={() => {
              if (borrando) eliminar(borrando.id)
              setBorrando(null)
            }}
            sx={{ minHeight: 44 }}
          >
            Solo esta cuota
          </Button>
          <Button
            color="error"
            variant="outlined"
            onClick={() => {
              if (borrando?.cuotaGrupo) eliminarCuotas(borrando.cuotaGrupo)
              setBorrando(null)
            }}
            sx={{ minHeight: 44 }}
          >
            Todas las cuotas
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
