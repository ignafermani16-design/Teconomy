import { nuevoId } from '../../shared/id'
import { create } from 'zustand'
import type { Presupuesto } from '../../core/models'
import { aFilaPresupuesto } from '../../core/mapeo'
import { useAvisos } from '../../core/avisos'
import { nube } from '../../core/nube'

interface PresupuestosState {
  presupuestos: Presupuesto[]
  agregar: (presupuesto: Omit<Presupuesto, 'id'>) => void
  actualizar: (id: string, datos: Omit<Presupuesto, 'id'>) => void
  eliminar: (id: string) => void
  restaurar: (items: Presupuesto[]) => void
}

// Los datos viven en Supabase; acá se guarda una copia en memoria (se carga al iniciar sesión)
export const usePresupuestosStore = create<PresupuestosState>()((set, get) => ({
  presupuestos: [],

  agregar: (presupuesto) => {
    const nuevo: Presupuesto = { ...presupuesto, id: nuevoId() }
    set((s) => ({ presupuestos: [...s.presupuestos, nuevo] }))
    nube.insertar('presupuestos', aFilaPresupuesto(nuevo), () =>
      set((s) => ({ presupuestos: s.presupuestos.filter((p) => p.id !== nuevo.id) })),
    )
  },

  actualizar: (id, datos) => {
    const anterior = get().presupuestos.find((p) => p.id === id)
    const nuevo: Presupuesto = { ...datos, id }
    set((s) => ({ presupuestos: s.presupuestos.map((p) => (p.id === id ? nuevo : p)) }))
    nube.actualizar('presupuestos', id, aFilaPresupuesto(nuevo), () => {
      if (anterior)
        set((s) => ({ presupuestos: s.presupuestos.map((p) => (p.id === id ? anterior : p)) }))
    })
  },

  eliminar: (id) => {
    const anterior = get().presupuestos
    const item = anterior.find((p) => p.id === id)
    set((s) => ({ presupuestos: s.presupuestos.filter((p) => p.id !== id) }))
    nube.eliminar('presupuestos', id, () => set({ presupuestos: anterior }))
    if (item) useAvisos.getState().informar('Límite eliminado.', { texto: 'Deshacer', ejecutar: () => get().restaurar([item]) })
  },

  restaurar: (items) => {
    const ids = new Set(items.map((i) => i.id))
    set((s) => ({ presupuestos: [...s.presupuestos.filter((p) => !ids.has(p.id)), ...items] }))
    nube.insertar('presupuestos', items.map(aFilaPresupuesto), () =>
      set((s) => ({ presupuestos: s.presupuestos.filter((p) => !ids.has(p.id)) })),
    )
    useAvisos.getState().informar('Listo, se recuperó.', undefined, 'exito')
  },
}))
