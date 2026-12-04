import { Button, Snackbar, Alert } from '@mui/material'
import { useRegisterSW } from 'virtual:pwa-register/react'

const CADA_HORA = 60 * 60 * 1000

// Cuando se sube una versión nueva de la app, avisa con calma y la persona elige cuándo actualizar
// (así no se recarga sola en medio de algo que esté anotando).
export default function ActualizarApp() {
  const {
    needRefresh: [hayNueva, setHayNueva],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registro) {
      // si la app queda abierta mucho tiempo, se fija cada hora si hay algo nuevo
      if (registro) setInterval(() => void registro.update().catch(() => {}), CADA_HORA)
    },
  })

  const actualizar = () => {
    // cuando la versión nueva toma el control, se recarga la página una sola vez
    let listo = false
    const recargar = () => {
      if (listo) return
      listo = true
      window.location.reload()
    }
    navigator.serviceWorker?.addEventListener('controllerchange', recargar, { once: true })
    void updateServiceWorker(true)
    // por las dudas: si en unos segundos no pasó nada, se recarga igual
    setTimeout(recargar, 4000)
  }

  return (
    <Snackbar open={hayNueva} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
      <Alert
        severity="info"
        variant="filled"
        onClose={() => setHayNueva(false)}
        action={
          <Button color="inherit" size="small" onClick={actualizar} sx={{ fontWeight: 700 }}>
            Actualizar
          </Button>
        }
      >
        Hay una versión nueva de Teconomy.
      </Alert>
    </Snackbar>
  )
}
