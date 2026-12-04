import { useState } from 'react'
import { Button, Stack, TextField } from '@mui/material'
import type { Presupuesto } from '../../core/models'
import DialogoEdicion from '../../shared/DialogoEdicion'
import { mesActual } from '../../shared/format'
import { IconoMas } from '../../shared/Iconos'
import TituloPagina from '../../shared/TituloPagina'
import PresupuestoForm from './PresupuestoForm'
import PresupuestosList from './PresupuestosList'

export default function PresupuestosPage() {
  const [mes, setMes] = useState(mesActual())
  const [editando, setEditando] = useState<Presupuesto | null>(null)
  const [nuevo, setNuevo] = useState(false)

  return (
    <Stack spacing={3}>
      <TituloPagina
        titulo="Límites de gasto"
        ayuda="Elegí una categoría y cuánto querés gastar como máximo por mes. Abajo ves cuánto llevás gastado y cuánto te queda."
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
          <TextField
            label="Mes"
            type="month"
            size="small"
            value={mes}
            onChange={(e) => e.target.value && setMes(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <Button variant="contained" size="large" startIcon={<IconoMas />} onClick={() => setNuevo(true)}>
          Nuevo límite
        </Button>
        </Stack>
      </TituloPagina>
      <PresupuestosList mes={mes} onEditar={setEditando} onNuevo={() => setNuevo(true)} />

      <DialogoEdicion titulo="Nuevo límite" abierto={nuevo} onCerrar={() => setNuevo(false)}>
        {nuevo && <PresupuestoForm dialogo onTerminar={() => setNuevo(false)} />}
      </DialogoEdicion>
      <DialogoEdicion titulo="Editar límite" abierto={!!editando} onCerrar={() => setEditando(null)}>
        {editando && (
          <PresupuestoForm
            key={editando.id}
            inicial={editando}
            onTerminar={() => setEditando(null)}
          />
        )}
      </DialogoEdicion>
    </Stack>
  )
}
