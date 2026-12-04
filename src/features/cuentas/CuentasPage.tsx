import { useState } from 'react'
import { Button, Stack } from '@mui/material'
import type { Cuenta } from '../../core/models'
import DialogoEdicion from '../../shared/DialogoEdicion'
import { IconoMas } from '../../shared/Iconos'
import TituloPagina from '../../shared/TituloPagina'
import CuentaForm from './CuentaForm'
import CuentasList from './CuentasList'

export default function CuentasPage() {
  const [editando, setEditando] = useState<Cuenta | null>(null)
  const [nuevo, setNuevo] = useState(false)

  return (
    <Stack spacing={3}>
      <TituloPagina
        titulo="Cuentas"
        ayuda="Una cuenta es un lugar donde tenés dinero: efectivo, un banco o una billetera virtual. Acá ves cuánto hay en cada una."
      >
        <Button variant="contained" size="large" startIcon={<IconoMas />} onClick={() => setNuevo(true)}>
          Nueva cuenta
        </Button>
      </TituloPagina>
      <CuentasList onEditar={setEditando} onNuevo={() => setNuevo(true)} />

      <DialogoEdicion titulo="Nueva cuenta" abierto={nuevo} onCerrar={() => setNuevo(false)}>
        {nuevo && <CuentaForm dialogo onTerminar={() => setNuevo(false)} />}
      </DialogoEdicion>
      <DialogoEdicion titulo="Editar cuenta" abierto={!!editando} onCerrar={() => setEditando(null)}>
        {editando && (
          <CuentaForm key={editando.id} inicial={editando} onTerminar={() => setEditando(null)} />
        )}
      </DialogoEdicion>
    </Stack>
  )
}
