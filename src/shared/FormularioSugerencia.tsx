import { useState } from 'react'
import { Button, Stack, TextField, Typography } from '@mui/material'
import { useAvisos } from '../core/avisos'
import { MAX_SUGERENCIA, enviarSugerencia, validarSugerencia } from '../core/sugerencias'

// Cuadro para que la persona cuente qué mejoraría. Se guarda en la base (solo la ve quien administra la app).
export default function FormularioSugerencia() {
  const [mensaje, setMensaje] = useState('')
  const [contacto, setContacto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { avisar, informar } = useAvisos()

  const enviar = async () => {
    const v = validarSugerencia(mensaje, contacto)
    if (!v.ok) {
      setError(v.error)
      return
    }
    setError(null)
    setEnviando(true)
    const fallo = await enviarSugerencia(mensaje, contacto, 'ajustes')
    setEnviando(false)
    if (fallo) {
      avisar(fallo) // el texto queda escrito para no perderlo
      return
    }
    setMensaje('')
    informar('¡Gracias! Leemos todas las sugerencias.', undefined, 'exito')
  }

  return (
    <Stack spacing={1.5}>
      <TextField
        label="Tu sugerencia"
        placeholder="Algo que no se entiende, que te molesta o que te gustaría que tenga…"
        value={mensaje}
        onChange={(e) => setMensaje(e.target.value)}
        multiline
        minRows={3}
        maxRows={8}
        fullWidth
        error={!!error && !mensaje.trim()}
        helperText={`${mensaje.length} / ${MAX_SUGERENCIA}`}
        slotProps={{ htmlInput: { maxLength: MAX_SUGERENCIA } }}
      />
      <TextField
        label="Tu correo (opcional)"
        type="email"
        value={contacto}
        onChange={(e) => setContacto(e.target.value)}
        fullWidth
        autoComplete="email"
        helperText="Solo si querés que te respondamos."
      />
      {error && (
        <Typography variant="body2" color="error" role="alert">
          {error}
        </Typography>
      )}
      <Button variant="contained" onClick={() => void enviar()} disabled={enviando || !mensaje.trim()} sx={{ minHeight: 44, alignSelf: 'flex-start' }}>
        {enviando ? 'Enviando…' : 'Enviar sugerencia'}
      </Button>
    </Stack>
  )
}
