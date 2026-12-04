import { Button, Typography } from '@mui/material'
import { IconoMas } from './Iconos'
import { useInstalar } from './useInstalar'

// Ofrece instalar Teconomy como app (ícono propio y ventana aparte). Si ya está instalada, no muestra nada.
export default function InstalarApp() {
  const { instalada, puede, recien, ios, instalar } = useInstalar()
  if (instalada) return null

  if (recien)
    return (
      <Typography variant="body2" color="text.secondary">
        ¡Listo! Ya podés abrir Teconomy desde su ícono.
      </Typography>
    )

  if (puede)
    return (
      <Button variant="contained" startIcon={<IconoMas />} onClick={() => void instalar()} sx={{ minHeight: 44 }}>
        Instalar Teconomy
      </Button>
    )

  return (
    <Typography variant="body2" color="text.secondary">
      {ios
        ? 'En iPhone: tocá el botón Compartir (el cuadrado con la flecha) y elegí «Agregar a inicio».'
        : 'Abrí el menú del navegador (los tres puntos) y elegí «Instalar Teconomy» o «Agregar a la pantalla de inicio».'}
    </Typography>
  )
}
