import { Box, Paper, Skeleton, Stack, Typography } from '@mui/material'
import Logo from './Logo'

// Pantalla de carga: la forma de la app en gris suave, en vez de un círculo girando
export default function Esqueleto() {
  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }} aria-busy="true" aria-label="Cargando tus datos">
      {/* Logo animado por encima de todo mientras carga (aparece con un fundido corto, así no parpadea si carga rápido) */}
      <Box
        role="status"
        sx={{
          position: 'fixed',
          inset: 0,
          zIndex: (t) => t.zIndex.modal + 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
          bgcolor: 'background.default',
          opacity: 0.94,
          animation: 'fadeIn 0.4s ease 0.25s backwards',
        }}
      >
        <Logo size={88} cargando />
        <Typography color="text.secondary">Cargando tus datos…</Typography>
      </Box>
      <Box
        sx={{
          display: { xs: 'none', md: 'block' },
          width: '16.5rem',
          p: 2,
          borderRight: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
        }}
      >
        <Box sx={{ mb: 3, px: 1 }}>
          <Logo size={36} />
        </Box>
        <Stack spacing={1.5}>
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} variant="rounded" height={40} />
          ))}
        </Stack>
      </Box>
      <Box sx={{ flexGrow: 1, p: { xs: 2, md: 4 }, maxWidth: 1100, mx: 'auto' }}>
        <Skeleton variant="text" width="30%" height={56} />
        <Stack spacing={2.5} sx={{ mt: 2 }}>
          <Skeleton variant="rounded" height={110} />
          <Paper sx={{ p: 2 }}>
            <Stack spacing={1.5}>
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} variant="rounded" height={36} />
              ))}
            </Stack>
          </Paper>
        </Stack>
      </Box>
    </Box>
  )
}
