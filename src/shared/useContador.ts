import { useEffect, useRef, useState } from 'react'
import { reducirMovimiento } from './movimiento'

// Anima un número desde su valor actual hasta el nuevo (cuenta hacia arriba o hacia abajo).
// Si el sistema pide "reducir movimiento", salta directo al valor final.
export function useContador(objetivo: number, duracion = 700): number {
  const [valor, setValor] = useState(0)
  const desde = useRef(0)

  useEffect(() => {
    const reducido = reducirMovimiento()
    const origen = desde.current
    const inicio = performance.now()
    let raf = 0

    const paso = (ahora: number) => {
      const p = reducido ? 1 : Math.min((ahora - inicio) / duracion, 1)
      const suavizado = 1 - Math.pow(1 - p, 3) // arranca rápido y frena al final
      const actual = origen + (objetivo - origen) * suavizado
      desde.current = actual
      setValor(actual)
      if (p < 1) raf = requestAnimationFrame(paso)
    }

    raf = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(raf)
  }, [objetivo, duracion])

  return valor
}
