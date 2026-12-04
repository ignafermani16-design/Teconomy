import { useEffect, useState } from 'react'

// El navegador avisa con este evento cuando la app se puede instalar (Chrome, Edge, Android)
interface EventoInstalar extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let guardado: EventoInstalar | null = null
let recien = false // la instaló en esta visita
const oyentes = new Set<() => void>()
const avisar = () => oyentes.forEach((f) => f())

// Se escucha desde que carga la página: el evento llega una sola vez y muy temprano
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    guardado = e as EventoInstalar
    avisar()
  })
  window.addEventListener('appinstalled', () => {
    guardado = null
    recien = true
    avisar()
  })
}

const yaInstalada = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true)

const esIOS = () => typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent)

export function useInstalar() {
  const [, refrescar] = useState(0)
  useEffect(() => {
    const f = () => refrescar((n) => n + 1)
    oyentes.add(f)
    return () => void oyentes.delete(f)
  }, [])

  return {
    instalada: yaInstalada(),
    puede: guardado !== null,
    recien,
    ios: esIOS(),
    instalar: async () => {
      if (!guardado) return
      await guardado.prompt()
      const r = await guardado.userChoice.catch(() => null)
      if (r?.outcome === 'accepted') recien = true
      guardado = null
      avisar()
    },
  }
}
