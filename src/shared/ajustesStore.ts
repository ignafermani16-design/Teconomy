import { create } from 'zustand'

const CLAVE_PANEL = 'teconomy-panel-visible'

// Con letra más grande el contenido necesita más lugar: el panel de la derecha aparece recién en pantallas más anchas
export const ANCHO_MIN_PANEL = { normal: 1200, grande: 1500, muygrande: 1800 }

// Si el usuario ocultó el panel de la derecha, se recuerda en este navegador
function leerPanelVisible(): boolean {
  try {
    return localStorage.getItem(CLAVE_PANEL) !== 'no'
  } catch {
    return true
  }
}

interface AjustesState {
  abierto: boolean // el panel de Ajustes (la tuerca)
  abrir: () => void
  cerrar: () => void
  panelVisible: boolean // el panel de resumen de la derecha
  alternarPanel: () => void
}

export const useAjustes = create<AjustesState>()((set, get) => ({
  abierto: false,
  abrir: () => set({ abierto: true }),
  cerrar: () => set({ abierto: false }),
  panelVisible: leerPanelVisible(),
  alternarPanel: () => {
    const nuevo = !get().panelVisible
    set({ panelVisible: nuevo })
    try {
      localStorage.setItem(CLAVE_PANEL, nuevo ? 'si' : 'no')
    } catch {
      /* sin almacenamiento: vale solo para esta sesión */
    }
  },
}))
