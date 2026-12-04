import { MenuItem, Stack, TextField } from '@mui/material'

interface Props {
  categorias: string[]
  cuentas: { id: string; nombre: string }[]
  categoria: string
  cuenta: string
  onCategoria: (v: string) => void
  onCuenta: (v: string) => void
}

// Dos selectores chicos para acotar la lista por categoría y/o cuenta ('' = todas)
export default function FiltrosMovimiento({ categorias, cuentas, categoria, cuenta, onCategoria, onCuenta }: Props) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', rowGap: 1.5 }} useFlexGap>
      <TextField select size="small" label="Categoría" value={categoria} onChange={(e) => onCategoria(e.target.value)} sx={{ minWidth: 170, flex: { xs: 1, sm: '0 0 auto' } }}>
        <MenuItem value="">Todas</MenuItem>
        {categorias.map((c) => (
          <MenuItem key={c} value={c}>{c}</MenuItem>
        ))}
      </TextField>
      <TextField select size="small" label="Cuenta" value={cuenta} onChange={(e) => onCuenta(e.target.value)} sx={{ minWidth: 170, flex: { xs: 1, sm: '0 0 auto' } }}>
        <MenuItem value="">Todas</MenuItem>
        {cuentas.map((c) => (
          <MenuItem key={c.id} value={c.id}>{c.nombre}</MenuItem>
        ))}
      </TextField>
    </Stack>
  )
}
