import { useCallback, useState } from 'react'

// Recuerda en este navegador qué avisos suaves la persona ya cerró (para no insistir)
export function useAvisoCerrado(clave: string): [boolean, () => void] {
  const k = `teconomy-aviso-${clave}`
  const [cerrado, setCerrado] = useState(() => {
    try {
      return localStorage.getItem(k) === '1'
    } catch {
      return false
    }
  })
  const cerrar = useCallback(() => {
    setCerrado(true)
    try {
      localStorage.setItem(k, '1')
    } catch {
      /* se vuelve a mostrar la próxima vez */
    }
  }, [k])
  return [cerrado, cerrar]
}
