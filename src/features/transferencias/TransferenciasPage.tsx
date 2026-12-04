import { useState } from 'react'
import { Button, Stack, Typography } from '@mui/material'
import type { Transferencia } from '../../core/models'
import DialogoEdicion from '../../shared/DialogoEdicion'
import { IconoMas } from '../../shared/Iconos'
import TituloPagina from '../../shared/TituloPagina'
import TransferenciaForm from './TransferenciaForm'
import TransferenciasList from './TransferenciasList'

export default function TransferenciasPage() {
  const [editando, setEditando] = useState<Transferencia | null>(null)
  const [nuevo, setNuevo] = useState(false)

  return (
    <Stack spacing={3}>
      <div>
        <TituloPagina
          titulo="Transferencias"
          ayuda="Sirve para cuando pasás dinero de una de tus cuentas a otra, por ejemplo de tu banco a tu billetera virtual."
        >
          <Button variant="contained" size="large" startIcon={<IconoMas />} onClick={() => setNuevo(true)}>
          Nueva transferencia
        </Button>
        </TituloPagina>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Pasá dinero de una cuenta a otra. No cuenta como gasto ni como ingreso, así que no ensucia
          los reportes: solo cambia el saldo de las dos cuentas.
        </Typography>
      </div>
      <TransferenciasList onEditar={setEditando} onNuevo={() => setNuevo(true)} />

      <DialogoEdicion titulo="Nueva transferencia" abierto={nuevo} onCerrar={() => setNuevo(false)}>
        {nuevo && <TransferenciaForm dialogo onTerminar={() => setNuevo(false)} />}
      </DialogoEdicion>
      <DialogoEdicion
        titulo="Editar transferencia"
        abierto={!!editando}
        onCerrar={() => setEditando(null)}
      >
        {editando && (
          <TransferenciaForm
            key={editando.id}
            inicial={editando}
            onTerminar={() => setEditando(null)}
          />
        )}
      </DialogoEdicion>
    </Stack>
  )
}
