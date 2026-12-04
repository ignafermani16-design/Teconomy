import { useMediaQuery } from '@mui/material'
import { useAccesibilidad } from './accesibilidadContext'

// Si el dispositivo pide "menos movimiento" (en Windows: Accesibilidad → Efectos visuales → Efectos de animación),
// por defecto la app anima igual (son animaciones cortas y suaves). Si la persona apaga "Animaciones" en Ajustes,
// se vuelve a respetar lo que pide el dispositivo. Con <html data-animar> puesto, los estilos de "menos movimiento" no se aplican.
export const CLAVE_ANIMAR = 'teconomy-animar'

export function animarSiempreGuardado(): boolean {
  try {
    // Vienen activadas: solo se apagan si la persona lo eligió en Ajustes
    return localStorage.getItem(CLAVE_ANIMAR) !== 'no'
  } catch {
    return true
  }
}

export function marcarAnimar(valor: boolean) {
  if (valor) document.documentElement.setAttribute('data-animar', '')
  else document.documentElement.removeAttribute('data-animar')
}

// ¿Hay que reducir el movimiento ahora? (para gráficos y contadores que deciden en código)
export function reducirMovimiento(): boolean {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) && !document.documentElement.hasAttribute('data-animar')
}

export function useReducirMovimiento(): boolean {
  const pide = useMediaQuery('(prefers-reduced-motion: reduce)')
  const { animarSiempre } = useAccesibilidad()
  return pide && !animarSiempre
}
