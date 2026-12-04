// Cuando un formulario se muestra dentro de un diálogo, no lleva su propia tarjeta
export const SIN_CAJA = { p: 0, border: 0, boxShadow: 'none', bgcolor: 'transparent' }

import type { Theme } from '@mui/material/styles'
// Verde legible para los ingresos (texto): más oscuro en modo claro, más claro en modo oscuro
export const colorIngreso = (t: Theme) => (t.palette.mode === 'dark' ? '#6fd36f' : '#1b6e1b')
