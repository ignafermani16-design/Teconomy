import { useState } from 'react'
import { Button, Stack } from '@mui/material'
import type { Gasto } from '../../core/models'
import DialogoEdicion from '../../shared/DialogoEdicion'
import { IconoMas } from '../../shared/Iconos'
import TituloPagina from '../../shared/TituloPagina'
import GastoForm from './GastoForm'
import GastosList from './GastosList'

export default function GastosPage() {
  const [editando, setEditando] = useState<Gasto | null>(null)
  const [nuevo, setNuevo] = useState(false)

  return (
    <Stack spacing={3}>
      <TituloPagina
        titulo="Gastos"
        ayuda="Anotá cada vez que gastás dinero. Si pagás en cuotas, elegí cuántas y el total se reparte mes a mes."
      >
        <Button variant="contained" size="large" startIcon={<IconoMas />} onClick={() => setNuevo(true)}>
          Nuevo gasto
        </Button>
      </TituloPagina>
      <GastosList onEditar={setEditando} onNuevo={() => setNuevo(true)} />

      <DialogoEdicion titulo="Nuevo gasto" abierto={nuevo} onCerrar={() => setNuevo(false)}>
        {nuevo && <GastoForm dialogo onTerminar={() => setNuevo(false)} />}
      </DialogoEdicion>
      <DialogoEdicion titulo="Editar gasto" abierto={!!editando} onCerrar={() => setEditando(null)}>
        {editando && (
          <GastoForm key={editando.id} inicial={editando} onTerminar={() => setEditando(null)} />
        )}
      </DialogoEdicion>
    </Stack>
  )
}
