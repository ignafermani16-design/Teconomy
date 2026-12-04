import type { ReactNode } from 'react'
import { Dialog, DialogContent, DialogTitle } from '@mui/material'

interface Props {
  titulo: string
  abierto: boolean
  onCerrar: () => void
  children: ReactNode
}

// Ventana emergente para editar un registro con su formulario
export default function DialogoEdicion({ titulo, abierto, onCerrar, children }: Props) {
  return (
    <Dialog open={abierto} onClose={onCerrar} fullWidth maxWidth="sm">
      <DialogTitle>{titulo}</DialogTitle>
      <DialogContent sx={{ pt: '8px !important' }}>{children}</DialogContent>
    </Dialog>
  )
}
