import { Fragment, useState } from 'react'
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
  Typography,
} from '@mui/material'
import type { Ingreso } from '../../core/models'
import AccionesFila from '../../shared/AccionesFila'
import Buscador from '../../shared/Buscador'
import FiltrosMovimiento from '../../shared/FiltrosMovimiento'
import { agruparPorDia, tituloDia } from '../../shared/dias'
import EncabezadoDia from '../../shared/EncabezadoDia'
import { colorIngreso } from '../../shared/estilos'
import { hoyISO } from '../../shared/fechas'
import SelectorMes from '../../shared/SelectorMes'
import ChipCategoria from '../../shared/categorias'
import ConfirmarEliminar from '../../shared/ConfirmarEliminar'
import SoloLector from '../../shared/SoloLector'
import EstadoVacio from '../../shared/EstadoVacio'
import { formatearFecha, mesActual, moneda } from '../../shared/format'
import { IconoIngresos } from '../../shared/Iconos'
import TarjetaFila from '../../shared/TarjetaFila'
import { useMovil } from '../../shared/useMovil'
import { useCuentasStore } from '../cuentas/cuentasStore'
import { useIngresosStore } from './ingresosStore'

interface Props {
  onEditar: (ingreso: Ingreso) => void
  onNuevo: () => void
}

export default function IngresosList({ onEditar, onNuevo }: Props) {
  const ingresos = useIngresosStore((s) => s.ingresos)
  const eliminar = useIngresosStore((s) => s.eliminar)
  const cuentas = useCuentasStore((s) => s.cuentas)
  const [confirmando, setConfirmando] = useState<Ingreso | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [categoria, setCategoria] = useState('')
  const [cuentaF, setCuentaF] = useState('')
  const [mes, setMes] = useState<string | null>(mesActual())
  const movil = useMovil()

  if (ingresos.length === 0) {
    return (
      <EstadoVacio
        Icono={IconoIngresos}
        titulo="Todavía no anotaste ingresos"
        texto="Anotá tu sueldo y cualquier dinero que te entre para ver cuánto te queda cada mes."
        accion={{ texto: 'Anotar mi primer ingreso', onClick: onNuevo }}
      />
    )
  }

  const nombreCuenta = new Map(cuentas.map((c) => [c.id, c.nombre]))
  const q = busqueda.trim().toLowerCase()
  const delMes = (mes ? ingresos.filter((x) => x.fecha.startsWith(mes)) : ingresos).filter(
    (x) => (!categoria || x.categoria === categoria) && (!cuentaF || x.cuentaId === cuentaF),
  )
  const categoriasUsadas = [...new Set(ingresos.map((x) => x.categoria))].sort((a, b) => a.localeCompare(b, 'es'))
  const visibles = q
    ? delMes.filter((i) =>
        `${i.descripcion} ${i.categoria} ${nombreCuenta.get(i.cuentaId) ?? ''}`.toLowerCase().includes(q),
      )
    : delMes
  const hoy = hoyISO()
  const grupos = agruparPorDia([...visibles].sort((a, b) => b.fecha.localeCompare(a.fecha)))
  const conAnio = mes === null
  const total = visibles.reduce((acc, i) => acc + i.monto, 0)

  return (
    <Stack spacing={2}>
      <SelectorMes mes={mes} onCambio={setMes} />
      <FiltrosMovimiento categorias={categoriasUsadas} cuentas={cuentas} categoria={categoria} cuenta={cuentaF} onCategoria={setCategoria} onCuenta={setCuentaF} />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}>
        <Buscador valor={busqueda} onCambio={setBusqueda} placeholder="Buscar ingresos" />
        <Typography sx={{ fontWeight: 600 }}>
          {q || categoria || cuentaF ? `${visibles.length} resultado${visibles.length === 1 ? '' : 's'} · ` : ''}Total: {moneda.format(total)}
        </Typography>
      </Stack>

      {visibles.length === 0 ? (
        <Paper>
          <Typography color="text.secondary" sx={{ p: 2 }}>
            {q ? `No encontramos ingresos que coincidan con "${busqueda}".` : categoria || cuentaF ? 'No hay ingresos con esos filtros en este período.' : 'No hay ingresos en este período.'}
          </Typography>
        </Paper>
      ) : movil ? (
        <Stack spacing={2}>
          {grupos.map((gr) => (
            <Box key={gr.fecha}>
              <EncabezadoDia fecha={gr.fecha} hoy={hoy} conAnio={conAnio} />
              <Stack spacing={1}>
          {gr.items.map((i) => (
            <TarjetaFila
              key={i.id}
              icono={<ChipCategoria nombre={i.categoria} tam={44} conTexto={false} />}
              titulo={i.descripcion || i.categoria}
              detalle={`${i.categoria} · ${nombreCuenta.get(i.cuentaId) ?? '—'}`}
              derecha={<Box component="span" sx={{ color: colorIngreso }}>+{moneda.format(i.monto)}</Box>}
              extra={i.recurrenteId && <Chip size="small" label="Automático" />}
              onAbrir={() => onEditar(i)}
              acciones={<AccionesFila compacta onEditar={() => onEditar(i)} onEliminar={() => setConfirmando(i)} />}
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
                {gr.items.map((i) => (
                  <TableRow key={i.id} sx={{ animation: 'fadeIn 0.35s ease backwards' }}>
                    <TableCell>
                      {i.descripcion}
                      {i.recurrenteId && <Chip size="small" label="Automático" sx={{ ml: i.descripcion ? 1 : 0 }} />}
                    </TableCell>
                    <TableCell>
                      <ChipCategoria nombre={i.categoria} />
                    </TableCell>
                    <TableCell>{nombreCuenta.get(i.cuentaId) ?? '—'}</TableCell>
                    <TableCell align="right" sx={{ color: colorIngreso, fontWeight: 600 }}>+{moneda.format(i.monto)}</TableCell>
                    <TableCell align="right">
                      <AccionesFila onEditar={() => onEditar(i)} onEliminar={() => setConfirmando(i)} />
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
        titulo="¿Eliminar este ingreso?"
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
    </Stack>
  )
}
