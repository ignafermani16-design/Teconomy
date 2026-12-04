import { useMediaQuery } from '@mui/material'
import { useTheme } from '@mui/material/styles'

// true en celulares y pantallas angostas: las listas se muestran como tarjetas
export function useMovil() {
  const tema = useTheme()
  return useMediaQuery(tema.breakpoints.down('md'))
}
