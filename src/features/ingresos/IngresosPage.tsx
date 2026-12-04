import { useState } from 'react'
import { Button, Stack } from '@mui/material'
import type { Ingreso } from '../../core/models'
import DialogoEdicion from '../../shared/DialogoEdicion'
import { IconoMas } from '../../shared/Iconos'
import TituloPagina from '../../shared/TituloPagina'
import IngresoForm from './IngresoForm'
import IngresosFijosSeccion from './IngresosFijosSeccion'
import IngresosList from './IngresosList'

export default function IngresosPage() {
  const [editando, setEditando] = useState<Ingreso | null>(null)
  const [nuevo, setNuevo] = useState(false)

  return (
    <Stack spacing={3}>
      <TituloPagina titulo="Ingresos" ayuda="Anotá el dinero que te entra: sueldo, ventas, regalos, etc.">
        <Button variant="contained" size="large" startIcon={<IconoMas />} onClick={() => setNuevo(true)}>
          Nuevo ingreso
        </Button>
      </TituloPagina>
      <IngresosFijosSeccion />
      <IngresosList onEditar={setEditando} onNuevo={() => setNuevo(true)} />

      <DialogoEdicion titulo="Nuevo ingreso" abierto={nuevo} onCerrar={() => setNuevo(false)}>
        {nuevo && <IngresoForm dialogo onTerminar={() => setNuevo(false)} />}
      </DialogoEdicion>
      <DialogoEdicion titulo="Editar ingreso" abierto={!!editando} onCerrar={() => setEditando(null)}>
        {editando && (
          <IngresoForm key={editando.id} inicial={editando} onTerminar={() => setEditando(null)} />
        )}
      </DialogoEdicion>
    </Stack>
  )
}
