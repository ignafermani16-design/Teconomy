import { useEffect, useState } from 'react'
import { Alert } from '@mui/material'

// Avisa con calma cuando se corta internet: lo que ya está cargado se sigue viendo, pero no se puede guardar
export function useEnLinea(): boolean {
  const [enLinea, setEnLinea] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine))
  useEffect(() => {
    const si = () => setEnLinea(true)
    const no = () => setEnLinea(false)
    window.addEventListener('online', si)
    window.addEventListener('offline', no)
    return () => {
      window.removeEventListener('online', si)
      window.removeEventListener('offline', no)
    }
  }, [])
  return enLinea
}

export default function SinConexion() {
  const enLinea = useEnLinea()
  if (enLinea) return null
  return (
    <Alert severity="info" role="status" sx={{ mb: 2 }}>
      Parece que no tenés internet. Podés mirar tus datos, pero para guardar cambios esperá a que vuelva la conexión.
    </Alert>
  )
}
