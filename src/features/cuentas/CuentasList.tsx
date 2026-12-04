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
  Typography,
} from '@mui/material'
import { alpha, useTheme } from '@mui/material/styles'
import type { Cuenta, TipoCuenta } from '../../core/models'
import AccionesFila from '../../shared/AccionesFila'
import ConfirmarEliminar from '../../shared/ConfirmarEliminar'
import SoloLector from '../../shared/SoloLector'
import EstadoVacio from '../../shared/EstadoVacio'
import { moneda } from '../../shared/format'
import { useAvisos } from '../../core/avisos'
import { IconoCuentas, IconoEfectivo, IconoPlata, IconoTarjeta } from '../../shared/Iconos'
import TarjetaFila from '../../shared/TarjetaFila'
import { useMovil } from '../../shared/useMovil'
import { useCuentasStore } from './cuentasStore'
import { useSaldos } from './useSaldos'

const ATAJOS: { nombre: string; tipo: TipoCuenta; Icono: typeof IconoPlata }[] = [
  { nombre: 'Efectivo', tipo: 'Efectivo', Icono: IconoEfectivo },
  { nombre: 'Banco', tipo: 'Banco', Icono: IconoCuentas },
  { nombre: 'Mercado Pago', tipo: 'Billetera virtual', Icono: IconoPlata },
]

const iconoDeTipo = (t: TipoCuenta) =>
  t === 'Efectivo' ? IconoEfectivo : t === 'Banco' ? IconoCuentas : t === 'Tarjeta de crédito' ? IconoTarjeta : IconoPlata

interface Props {
  onEditar: (cuenta: Cuenta) => void
  onNuevo: () => void
}

export default function CuentasList({ onEditar, onNuevo }: Props) {
  const cuentas = useCuentasStore((s) => s.cuentas)
  const eliminar = useCuentasStore((s) => s.eliminar)
  const agregar = useCuentasStore((s) => s.agregar)
  const { saldos, usos } = useSaldos()
  const [confirmando, setConfirmando] = useState<Cuenta | null>(null)
  const movil = useMovil()
  const tema = useTheme()

  if (cuentas.length === 0) {
    const crear = (nombre: string, tipo: TipoCuenta) => {
      agregar({ nombre, tipo, saldoInicial: 0 })
      useAvisos.getState().informar(`Listo, creamos "${nombre}". Tocala para cargar cuánto dinero tiene.`, undefined, 'exito')
    }
    return (
      <EstadoVacio
        Icono={IconoCuentas}
        titulo="Contanos dónde tenés tu dinero"
        texto="Una cuenta es cada lugar donde guardás dinero: tu efectivo, un banco o una billetera virtual. Después, cada gasto o ingreso lo anotás en una de ellas. Elegí una para empezar:"
        accion={{ texto: 'Crear con otro nombre', onClick: onNuevo }}
        extra={
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', justifyContent: 'center', mt: 2 }}>
            {ATAJOS.map((a) => (
              <Chip key={a.nombre} label={a.nombre} icon={<a.Icono />} onClick={() => crear(a.nombre, a.tipo)} clickable color="primary" variant="outlined" sx={{ minHeight: 40, fontSize: '0.95rem' }} />
            ))}
          </Stack>
        }
      />
    )
  }

  let total = 0
  saldos.forEach((s) => (total += s))

  const iconoCuenta = (tipo: TipoCuenta) => {
    const I = iconoDeTipo(tipo)
    return (
    <Box
      aria-hidden
      sx={{
        width: 44,
        height: 44,
        flexShrink: 0,
        borderRadius: '50%',
        display: 'grid',
        placeItems: 'center',
        bgcolor: alpha(tema.palette.primary.main, 0.12),
        color: 'primary.main',
      }}
    >
      <I />
    </Box>
    )
  }

  const acciones = (c: Cuenta, compacta = false) => {
    const enUso = (usos.get(c.id) ?? 0) > 0
    return (
      <AccionesFila
        compacta={compacta}
        onEditar={() => onEditar(c)}
        onEliminar={() => setConfirmando(c)}
        eliminarDeshabilitado={enUso}
        ayudaEliminar="Tiene movimientos: eliminá esos gastos primero"
      />
    )
  }

  return (
    <Stack spacing={2}>
      <Typography sx={{ fontWeight: 600 }}>Saldo total: {moneda.format(total)}</Typography>

      {movil ? (
        <Stack spacing={1.5}>
          {cuentas.map((c) => {
            const saldo = saldos.get(c.id) ?? c.saldoInicial
            return (
              <TarjetaFila
                key={c.id}
                icono={iconoCuenta(c.tipo)}
                titulo={c.nombre}
                detalle={`${c.tipo} · inicial ${moneda.format(c.saldoInicial)}`}
                derecha={<Box component="span" sx={{ color: saldo < 0 ? 'error.main' : 'inherit' }}>{moneda.format(saldo)}</Box>}
                onAbrir={() => onEditar(c)}
                acciones={acciones(c, true)}
              />
            )
          })}
        </Stack>
      ) : (
        <Paper>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Nombre</TableCell>
                  <TableCell>Tipo</TableCell>
                  <TableCell align="right">Saldo inicial</TableCell>
                  <TableCell align="right">Saldo actual</TableCell>
                  <TableCell>
                    <SoloLector>Acciones</SoloLector>
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {cuentas.map((c) => {
                  const saldo = saldos.get(c.id) ?? c.saldoInicial
                  return (
                    <TableRow key={c.id} sx={{ animation: 'fadeIn 0.35s ease backwards' }}>
                      <TableCell>{c.nombre}</TableCell>
                      <TableCell>{c.tipo}</TableCell>
                      <TableCell align="right">{moneda.format(c.saldoInicial)}</TableCell>
                      <TableCell
                        align="right"
                        sx={{ color: saldo < 0 ? 'error.main' : 'inherit', fontWeight: 600 }}
                      >
                        {moneda.format(saldo)}
                      </TableCell>
                      <TableCell align="right">{acciones(c)}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      <ConfirmarEliminar
        abierto={!!confirmando}
        titulo="¿Eliminar esta cuenta?"
        mensaje={confirmando && `Se va a eliminar la cuenta "${confirmando.nombre}". Si te equivocás, podés deshacerlo enseguida.`}
        onCancelar={() => setConfirmando(null)}
        onConfirmar={() => {
          if (confirmando) eliminar(confirmando.id)
          setConfirmando(null)
        }}
      />
    </Stack>
  )
}
