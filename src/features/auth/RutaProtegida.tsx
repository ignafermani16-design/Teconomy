import { Alert, Box, Button, Stack } from '@mui/material'
import { Navigate, Outlet } from 'react-router-dom'
import Esqueleto from '../../shared/Esqueleto'
import { cargarTodo, useDatos } from '../../core/datosNube'
import { useAuth } from './authContext'

// Deja pasar solo a quien inició sesión y ya tiene sus datos cargados
export default function RutaProtegida() {
  const { configurado, cargando, session, user, cerrarSesion } = useAuth()
  const { estado, error } = useDatos()

  if (!configurado) return <Navigate to="/login" replace />
  if (!cargando && !session) return <Navigate to="/login" replace />

  if (cargando || (estado !== 'listo' && estado !== 'error')) return <Esqueleto />

  if (estado !== 'listo') {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '100vh', p: 2 }}>
        <Stack spacing={2} sx={{ maxWidth: 420 }}>
          <Alert severity="info">No pudimos cargar tus datos ahora. No te preocupes: siguen guardados. {error}</Alert>
          <Button variant="contained" onClick={() => user && void cargarTodo(user.id, true)}>
            Reintentar
          </Button>
          <Button onClick={cerrarSesion}>Cerrar sesión</Button>
        </Stack>
      </Box>
    )
  }

  return <Outlet />
}
