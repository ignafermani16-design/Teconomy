import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Navigate } from 'react-router-dom'
import { z } from 'zod'
import FondoSuave from '../../shared/FondoSuave'
import Logo from '../../shared/Logo'
import { useAuth } from './authContext'

const schema = z.object({
  email: z.string().trim().email('Ingresá un email válido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
  repetir: z.string().optional(),
})

type FormValues = z.infer<typeof schema>
const schemaRecuperar = z.object({ email: z.string().trim().email('Ingresá un email válido') })

type Modo = 'ingresar' | 'registrar' | 'recuperar'

export default function LoginPage() {
  const { configurado, cargando, session, iniciarSesion, registrar, conGoogle, recuperar } =
    useAuth()
  const [modo, setModo] = useState<Modo>('ingresar')
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    setError: setErrorCampo,
    formState: { errors },
  } = useForm<FormValues>({
    // en "recuperar" solo se pide el email
    resolver: (valores, contexto, opciones) =>
      zodResolver(modo === 'recuperar' ? schemaRecuperar : schema)(valores as never, contexto, opciones as never) as never,
    defaultValues: { email: '', password: '', repetir: '' },
  })

  const esRegistro = modo === 'registrar'

  if (session) return <Navigate to="/" replace />

  const cambiarModo = (nuevo: Modo) => {
    setModo(nuevo)
    setError(null)
    setAviso(null)
    reset({ email: '', password: '', repetir: '' })
  }

  const onSubmit = async (v: FormValues) => {
    setError(null)
    setAviso(null)

    if (modo === 'recuperar') {
      setEnviando(true)
      const err = await recuperar(v.email)
      if (err) setError(err)
      else
        setAviso(
          'Si ese email tiene una cuenta, te enviamos un enlace para elegir una contraseña nueva. Revisá también la carpeta de spam.',
        )
      setEnviando(false)
      return
    }

    // Para cuentas nuevas se piden 8 caracteres (las contraseñas viejas de 6 siguen sirviendo para entrar)
    if (esRegistro && v.password.length < 8) {
      setErrorCampo('password', { message: 'Usá al menos 8 caracteres' })
      return
    }
    if (esRegistro && v.repetir !== v.password) {
      setErrorCampo('repetir', { message: 'Las contraseñas no coinciden' })
      return
    }

    setEnviando(true)
    if (esRegistro) {
      const r = await registrar(v.email, v.password)
      if (r.error) setError(r.error)
      else if (r.requiereConfirmacion) {
        setAviso('¡Listo! Te enviamos un email: confirmá tu cuenta con el enlace y después ingresá.')
        cambiarModoSinLimpiarAviso()
      }
    } else {
      const err = await iniciarSesion(v.email, v.password)
      if (err) setError(err)
    }
    setEnviando(false)
  }

  // Tras registrarse, pasa a "Ingresar" pero conserva el aviso de confirmación
  const cambiarModoSinLimpiarAviso = () => {
    setModo('ingresar')
    reset({ email: '', password: '', repetir: '' })
  }

  const onGoogle = async () => {
    setError(null)
    const err = await conGoogle()
    if (err) setError(err)
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        p: 2,
        bgcolor: 'background.default',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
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
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
          <Logo size={44} animado />
          <Typography variant="h5" component="h1">
            Teconomy
          </Typography>
        </Box>
        <Typography color="text.secondary" sx={{ mb: 3, textWrap: 'balance' }}>
          Anotá lo que gastás. Entendé a dónde va tu dinero.
        </Typography>

        {!configurado ? (
          <Stack spacing={2}>
            <Alert severity="warning">
              Falta conectar Supabase. Creá el archivo <code>.env.local</code> con
              <code> VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> y reiniciá
              el servidor.
            </Alert>
          </Stack>
        ) : cargando ? (
          <Box sx={{ display: 'grid', placeItems: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          modo === 'recuperar' ? (
            <Stack component="form" spacing={2} onSubmit={handleSubmit(onSubmit)} noValidate>
              <Typography variant="h6">Recuperar contraseña</Typography>
              <Typography variant="body2" color="text.secondary">
                Ingresá tu email y te mandamos un enlace para elegir una contraseña nueva.
              </Typography>
              <TextField
                label="Email"
                type="email"
                autoComplete="email"
                {...register('email')}
                error={!!errors.email}
                helperText={errors.email?.message}
              />
              {error && <Alert severity="error">{error}</Alert>}
              {aviso && <Alert severity="success">{aviso}</Alert>}
              <Button type="submit" variant="contained" size="large" disabled={enviando}>
                {enviando ? 'Enviando…' : 'Enviarme el enlace'}
              </Button>
              <Button type="button" onClick={() => cambiarModo('ingresar')}>
                Volver a ingresar
              </Button>
            </Stack>
          ) : (
          <>
            <Tabs
              value={modo}
              onChange={(_, v: Modo) => cambiarModo(v)}
              variant="fullWidth"
              sx={{ mb: 3 }}
            >
              <Tab value="ingresar" label="Ingresar" />
              <Tab value="registrar" label="Crear cuenta" />
            </Tabs>

            <Button fullWidth variant="outlined" size="large" onClick={onGoogle}>
              Continuar con Google
            </Button>

            <Divider sx={{ my: 3 }}>o con tu email</Divider>

            <Stack component="form" spacing={2} onSubmit={handleSubmit(onSubmit)} noValidate>
              <TextField
                label="Email"
                type="email"
                autoComplete="email"
                {...register('email')}
                error={!!errors.email}
                helperText={errors.email?.message}
              />
              <TextField
                label="Contraseña"
                type="password"
                autoComplete={esRegistro ? 'new-password' : 'current-password'}
                {...register('password')}
                error={!!errors.password}
                helperText={errors.password?.message}
              />
              {modo === 'ingresar' && (
                <Button
                  type="button"
                  size="small"
                  onClick={() => cambiarModo('recuperar')}
                  sx={{ alignSelf: 'flex-start', mt: '4px !important' }}
                >
                  ¿Olvidaste tu contraseña?
                </Button>
              )}
              {esRegistro && (
                <TextField
                  label="Repetir contraseña"
                  type="password"
                  autoComplete="new-password"
                  {...register('repetir')}
                  error={!!errors.repetir}
                  helperText={errors.repetir?.message}
                />
              )}

              {error && <Alert severity="error">{error}</Alert>}
              {aviso && <Alert severity="success">{aviso}</Alert>}

              <Button type="submit" variant="contained" size="large" disabled={enviando}>
                {enviando ? 'Un momento…' : esRegistro ? 'Crear cuenta' : 'Ingresar'}
              </Button>
            </Stack>
          </>
          )
        )}
      </Paper>
    </Box>
  )
}
