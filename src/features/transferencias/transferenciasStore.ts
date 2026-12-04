import { nuevoId } from '../../shared/id'
import { create } from 'zustand'
import type { Transferencia } from '../../core/models'
import { aFilaTransferencia } from '../../core/mapeo'
import { useAvisos } from '../../core/avisos'
import { nube } from '../../core/nube'

interface TransferenciasState {
  transferencias: Transferencia[]
  agregar: (t: Omit<Transferencia, 'id'>) => void
  actualizar: (id: string, datos: Omit<Transferencia, 'id'>) => void
  eliminar: (id: string) => void
  restaurar: (items: Transferencia[]) => void
}

const porFechaDesc = (a: Transferencia, b: Transferencia) => b.fecha.localeCompare(a.fecha)

// Los datos viven en Supabase; acá se guarda una copia en memoria (se carga al iniciar sesión)
export const useTransferenciasStore = create<TransferenciasState>()((set, get) => ({
  transferencias: [],

  agregar: (t) => {
    const nueva: Transferencia = { ...t, id: nuevoId() }
    set((s) => ({ transferencias: [nueva, ...s.transferencias].sort(porFechaDesc) }))
    nube.insertar('transferencias', aFilaTransferencia(nueva), () =>
      set((s) => ({ transferencias: s.transferencias.filter((x) => x.id !== nueva.id) })),
    )
  },

  actualizar: (id, datos) => {
    const anterior = get().transferencias.find((x) => x.id === id)
    const nueva: Transferencia = { ...datos, id }
    set((s) => ({
      transferencias: s.transferencias.map((x) => (x.id === id ? nueva : x)).sort(porFechaDesc),
    }))
    nube.actualizar('transferencias', id, aFilaTransferencia(nueva), () => {
      if (anterior)
        set((s) => ({
          transferencias: s.transferencias.map((x) => (x.id === id ? anterior : x)).sort(porFechaDesc),
        }))
    })
  },

  eliminar: (id) => {
    const anterior = get().transferencias
    const item = anterior.find((x) => x.id === id)
    set((s) => ({ transferencias: s.transferencias.filter((x) => x.id !== id) }))
    nube.eliminar('transferencias', id, () => set({ transferencias: anterior }))
    if (item) useAvisos.getState().informar('Transferencia eliminada.', { texto: 'Deshacer', ejecutar: () => get().restaurar([item]) })
  },

  restaurar: (items) => {
    const ids = new Set(items.map((i) => i.id))
    set((s) => ({
      transferencias: [...items, ...s.transferencias.filter((x) => !ids.has(x.id))].sort(porFechaDesc),
    }))
    nube.insertar('transferencias', items.map(aFilaTransferencia), () =>
      set((s) => ({ transferencias: s.transferencias.filter((x) => !ids.has(x.id)) })),
    )
    useAvisos.getState().informar('Listo, se recuperó.', undefined, 'exito')
  },
}))
