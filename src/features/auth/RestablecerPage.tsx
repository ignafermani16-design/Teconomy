import { useState } from 'react'
import { Alert, Box, Button, CircularProgress, Paper, Stack, TextField, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link as RouterLink, Navigate } from 'react-router-dom'
import { z } from 'zod'
import FondoSuave from '../../shared/FondoSuave'
import Logo from '../../shared/Logo'
import { useAuth } from './authContext'

const schema = z
  .object({
    password: z.string().min(8, 'Usá al menos 8 caracteres'),
    repetir: z.string(),
  })
  .refine((v) => v.password === v.repetir, {
    message: 'Las contraseñas no coinciden',
    path: ['repetir'],
  })

type FormValues = z.infer<typeof schema>

// Pantalla a la que llega el enlace del mail. El enlace inicia una sesión temporal
// y acá se elige la contraseña nueva.
export default function RestablecerPage() {
  const { configurado, cargando, session, cambiarPassword } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const [listo, setListo] = useState(false)
  const [enviando, setEnviando] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', repetir: '' },
  })

  if (!configurado) return <Navigate to="/login" replace />

  const onSubmit = async (v: FormValues) => {
    setError(null)
    setEnviando(true)
    const err = await cambiarPassword(v.password)
    setEnviando(false)
    if (err) setError(err)
    else setListo(true)
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2, position: 'relative', overflow: 'hidden' }}>
      <FondoSuave />
      <Paper
        sx={{
          width: '100%',
          maxWidth: 420,
          p: { xs: 3, sm: 4 },
          position: 'relative',
          animation: 'fadeUp 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) backwards',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
          <Logo size={44} animado />
          <Typography variant="h6">Teconomy</Typography>
        </Box>

        {cargando ? (
          <Box sx={{ display: 'grid', placeItems: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : !session ? (
          <Stack spacing={2}>
            <Alert severity="warning">
              El enlace venció o ya se usó. Pedí uno nuevo desde "¿Olvidaste tu contraseña?".
            </Alert>
            <Button component={RouterLink} to="/login" variant="contained">
              Ir a ingresar
            </Button>
          </Stack>
        ) : listo ? (
          <Stack spacing={2}>
            <Alert severity="success">¡Listo! Tu contraseña se cambió y ya estás adentro.</Alert>
            <Button component={RouterLink} to="/" variant="contained">
              Ir a la app
            </Button>
          </Stack>
        ) : (
          <Stack component="form" spacing={2} onSubmit={handleSubmit(onSubmit)} noValidate>
            <Typography variant="h6">Elegí tu contraseña nueva</Typography>
            <TextField
              label="Contraseña nueva"
              type="password"
              autoComplete="new-password"
              {...register('password')}
              error={!!errors.password}
              helperText={errors.password?.message}
            />
            <TextField
              label="Repetir contraseña"
              type="password"
              autoComplete="new-password"
              {...register('repetir')}
              error={!!errors.repetir}
              helperText={errors.repetir?.message}
            />
            {error && <Alert severity="error">{error}</Alert>}
            <Button type="submit" variant="contained" size="large" disabled={enviando}>
              {enviando ? 'Guardando…' : 'Guardar contraseña'}
            </Button>
          </Stack>
        )}
      </Paper>
    </Box>
  )
}
