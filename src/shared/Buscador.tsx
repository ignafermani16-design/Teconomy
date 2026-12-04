import { IconButton, InputAdornment, TextField } from '@mui/material'
import { IconoBuscar, IconoCerrar } from './Iconos'

interface Props {
  valor: string
  onCambio: (v: string) => void
  placeholder?: string
}

export default function Buscador({ valor, onCambio, placeholder = 'Buscar' }: Props) {
  return (
    <TextField
      value={valor}
      onChange={(e) => onCambio(e.target.value)}
      placeholder={placeholder}
      size="small"
      fullWidth
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <IconoBuscar fontSize="small" />
            </InputAdornment>
          ),
          endAdornment: valor ? (
            <InputAdornment position="end">
              <IconButton size="small" aria-label="Borrar búsqueda" onClick={() => onCambio('')}>
                <IconoCerrar fontSize="small" />
              </IconButton>
            </InputAdornment>
          ) : undefined,
        },
        htmlInput: { 'aria-label': placeholder },
      }}
      sx={{ maxWidth: { sm: 420 } }}
    />
  )
}
