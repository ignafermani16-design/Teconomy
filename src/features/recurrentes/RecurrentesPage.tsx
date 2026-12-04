import { useState } from 'react'
import { Button, Stack, Typography } from '@mui/material'
import type { Recurrente } from '../../core/models'
import DialogoEdicion from '../../shared/DialogoEdicion'
import { IconoMas } from '../../shared/Iconos'
import TituloPagina from '../../shared/TituloPagina'
import RecurrenteForm from './RecurrenteForm'
import RecurrentesList from './RecurrentesList'

export default function RecurrentesPage() {
  const [editando, setEditando] = useState<Recurrente | null>(null)
  const [nuevo, setNuevo] = useState(false)

  return (
    <Stack spacing={3}>
      <div>
        <TituloPagina
          titulo="Pagos que se repiten"
          ayuda="Por ejemplo: alquiler, internet, Netflix o el gimnasio. Cargalo una sola vez y se anota solo cada mes."
        >
          <Button variant="contained" size="large" startIcon={<IconoMas />} onClick={() => setNuevo(true)}>
          Nuevo pago
        </Button>
        </TituloPagina>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Gastos fijos que se repiten todos los meses (suscripciones, alquiler, servicios). Se
          cargan solos en Gastos el día indicado; si ponés una fecha pasada en "Desde", se cargan
          también los meses anteriores. Al editar uno, el cambio vale para los próximos cobros.
        </Typography>
      </div>
      <RecurrentesList onEditar={setEditando} onNuevo={() => setNuevo(true)} />

      <DialogoEdicion titulo="Nuevo pago que se repite" abierto={nuevo} onCerrar={() => setNuevo(false)}>
        {nuevo && <RecurrenteForm dialogo onTerminar={() => setNuevo(false)} />}
      </DialogoEdicion>
      <DialogoEdicion
        titulo="Editar pago que se repite"
        abierto={!!editando}
        onCerrar={() => setEditando(null)}
      >
        {editando && (
          <RecurrenteForm
            key={editando.id}
            inicial={editando}
            onTerminar={() => setEditando(null)}
          />
        )}
      </DialogoEdicion>
    </Stack>
  )
}
