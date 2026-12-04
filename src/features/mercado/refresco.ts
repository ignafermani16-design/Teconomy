// Vuelve a pedir un dato cada cierto tiempo, sin molestar: si la pantalla está en segundo plano, se saltea.
export const CADA_10_MIN = 10 * 60 * 1000

export function programarRefresco(pedir: () => void, cadaMs: number, visible: () => boolean): () => void {
  const id = setInterval(() => {
    if (visible()) pedir()
  }, cadaMs)
  return () => clearInterval(id)
}

const hayPantalla = () => typeof document === 'undefined' || !document.hidden

// Refresca cada 10 minutos y también al volver a la pestaña (usa la caché si todavía está vigente)
export function refrescoPeriodico(recargarForzado: () => void, recargarSiVencio: () => void): () => void {
  const parar = programarRefresco(recargarForzado, CADA_10_MIN, hayPantalla)
  const alVolver = () => {
    if (hayPantalla()) recargarSiVencio()
  }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', alVolver)
  return () => {
    parar()
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', alVolver)
  }
}
