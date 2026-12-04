import type { ReactNode } from 'react'
import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material'
import { IconoEliminar } from './Iconos'

interface Props {
  abierto: boolean
  titulo: string
  mensaje: ReactNode
  onConfirmar: () => void
  onCancelar: () => void
}

// Pregunta antes de borrar. "Cancelar" queda como botón principal para evitar toques por error.
export default function ConfirmarEliminar({ abierto, titulo, mensaje, onConfirmar, onCancelar }: Props) {
  return (
    <Dialog open={abierto} onClose={onCancelar} fullWidth maxWidth="xs">
      <DialogTitle>{titulo}</DialogTitle>
      <DialogContent>
        <DialogContentText>{mensaje}</DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
        <Button variant="contained" onClick={onCancelar} autoFocus sx={{ minHeight: 44 }}>
          No, cancelar
        </Button>
        <Button color="error" startIcon={<IconoEliminar />} onClick={onConfirmar} sx={{ minHeight: 44 }}>
          Sí, eliminar
        </Button>
      </DialogActions>
    </Dialog>
  )
}
