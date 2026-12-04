import { create } from 'zustand'

export interface AccionAviso {
  texto: string // ej. "Deshacer"
  ejecutar: () => void
}

// Carteles globales abajo en pantalla (se muestran en Layout)
interface AvisosState {
  mensaje: string | null
  tipo: 'error' | 'exito' | 'info'
  accion: AccionAviso | null
  avisar: (mensaje: string) => void // error
  informar: (mensaje: string, accion?: AccionAviso, tipo?: 'exito' | 'info') => void
  cerrar: () => void
}

export const useAvisos = create<AvisosState>()((set) => ({
  mensaje: null,
  tipo: 'error',
  accion: null,
  avisar: (mensaje) => set({ mensaje, tipo: 'error', accion: null }),
  informar: (mensaje, accion, tipo = 'info') => set({ mensaje, tipo, accion: accion ?? null }),
  cerrar: () => set({ mensaje: null, accion: null }),
}))
