import { create } from 'zustand'
import { ocultarMontos } from './format'

const CLAVE = 'teconomy-ocultar-montos'

function leer(): boolean {
  try {
    return localStorage.getItem(CLAVE) === 'si'
  } catch {
    return false
  }
}

interface OcultarState {
  oculto: boolean
  alternar: () => void
}

// "Ocultar montos": para usar la app en público o mostrársela a alguien sin enseñar tu plata.
// Se recuerda en este navegador.
const inicial = leer()
ocultarMontos(inicial)

export const useOcultar = create<OcultarState>()((set, get) => ({
  oculto: inicial,
  alternar: () => {
    const nuevo = !get().oculto
    ocultarMontos(nuevo) // primero el formato, después se redibuja la pantalla
    set({ oculto: nuevo })
    try {
      localStorage.setItem(CLAVE, nuevo ? 'si' : 'no')
    } catch {
      /* vale solo para esta sesión */
    }
  },
}))
