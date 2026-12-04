import { useState } from 'react'
import { Box, Button, FormControlLabel, Paper, Stack, Switch, Typography } from '@mui/material'
import type { IngresoRecurrente } from '../../core/models'
import AccionesFila from '../../shared/AccionesFila'
import ChipCategoria from '../../shared/categorias'
import ConfirmarEliminar from '../../shared/ConfirmarEliminar'
import DialogoEdicion from '../../shared/DialogoEdicion'
import { moneda } from '../../shared/format'
import { IconoMas } from '../../shared/Iconos'
import { useCuentasStore } from '../cuentas/cuentasStore'
import IngresoFijoForm from './IngresoFijoForm'
import { useIngresosFijosStore } from './ingresosFijosStore'

// "Mi sueldo": ingresos que se anotan solos todos los meses
export default function IngresosFijosSeccion() {
  const fijos = useIngresosFijosStore((s) => s.fijos)
  const actualizar = useIngresosFijosStore((s) => s.actualizar)
  const eliminar = useIngresosFijosStore((s) => s.eliminar)
  const cuentas = useCuentasStore((s) => s.cuentas)
  const [nuevo, setNuevo] = useState(false)
  const [editando, setEditando] = useState<IngresoRecurrente | null>(null)
  const [confirmando, setConfirmando] = useState<IngresoRecurrente | null>(null)
  const nombreCuenta = new Map(cuentas.map((c) => [c.id, c.nombre]))

  const alternar = (r: IngresoRecurrente) => {
    const { id, ...datos } = r
    actualizar(id, { ...datos, activa: !r.activa })
  }

  return (
    <Paper sx={{ p: { xs: 2, sm: 2.5 } }}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 1 }}>
        <Box sx={{ minWidth: '14rem', flex: 1 }}>
          <Typography variant="h6" component="h2">
            Mi sueldo
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Cargalo una vez y se anota solo cada mes. Si cambia, tus meses anteriores no se modifican.
          </Typography>
        </Box>
        <Button variant={fijos.length === 0 ? 'contained' : 'outlined'} startIcon={<IconoMas />} onClick={() => setNuevo(true)}>
          {fijos.length === 0 ? 'Cargar mi sueldo' : 'Agregar otro'}
        </Button>
      </Stack>

      {fijos.length > 0 && (
        <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />} sx={{ mt: 1.5 }}>
          {fijos.map((r) => (
            <Stack
              key={r.id}
              direction="row"
              spacing={1.5}
              sx={{ alignItems: 'center', py: 1.5, flexWrap: 'wrap', rowGap: 1, opacity: r.activa ? 1 : 0.6 }}
            >
              <ChipCategoria nombre={r.categoria} tam={40} conTexto={false} />
              <Box sx={{ flex: 1, minWidth: '10rem' }}>
                <Typography sx={{ fontWeight: 600 }}>{r.descripcion}</Typography>
                <Typography variant="body2" color="text.secondary">
                  Día {r.dia} de cada mes · {nombreCuenta.get(r.cuentaId) ?? '—'}
                </Typography>
              </Box>
              <Typography sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                {moneda.format(r.monto)}
              </Typography>
              <FormControlLabel
                control={
                  <Switch
                    size="small"
                    checked={r.activa}
                    onChange={() => alternar(r)}
                    slotProps={{ input: { 'aria-label': `Activar ${r.descripcion}` } }}
                  />
                }
                label={r.activa ? 'Activo' : 'Pausado'}
                sx={{ ml: 0, color: 'text.secondary' }}
              />
              <AccionesFila onEditar={() => setEditando(r)} onEliminar={() => setConfirmando(r)} />
            </Stack>
          ))}
        </Stack>
      )}

      <DialogoEdicion titulo="Cargar mi sueldo" abierto={nuevo} onCerrar={() => setNuevo(false)}>
        {nuevo && <IngresoFijoForm onTerminar={() => setNuevo(false)} />}
      </DialogoEdicion>
      <DialogoEdicion titulo="Editar mi sueldo" abierto={!!editando} onCerrar={() => setEditando(null)}>
        {editando && <IngresoFijoForm key={editando.id} inicial={editando} onTerminar={() => setEditando(null)} />}
      </DialogoEdicion>
      <ConfirmarEliminar
        abierto={!!confirmando}
        titulo="¿Eliminar este ingreso fijo?"
        mensaje={
          confirmando &&
          `Se va a eliminar "${confirmando.descripcion}" y no se anota más. Los ingresos que ya se anotaron en meses anteriores se mantienen. Esta acción no se puede deshacer.`
        }
        onCancelar={() => setConfirmando(null)}
        onConfirmar={() => {
          if (confirmando) eliminar(confirmando.id)
          setConfirmando(null)
        }}
      />
    </Paper>
  )
}
