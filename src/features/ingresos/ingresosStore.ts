import { nuevoId } from '../../shared/id'
import { create } from 'zustand'
import type { Ingreso } from '../../core/models'
import { aFilaIngreso } from '../../core/mapeo'
import { useAvisos } from '../../core/avisos'
import { nube } from '../../core/nube'

interface IngresosState {
  ingresos: Ingreso[]
  agregar: (ingreso: Omit<Ingreso, 'id'>) => void
  actualizar: (id: string, datos: Omit<Ingreso, 'id'>) => void
  eliminar: (id: string) => void
  restaurar: (items: Ingreso[]) => void
  // Importación de un archivo: agrega muchos de una vez (y se pueden quitar todos juntos con Deshacer)
  importar: (items: Omit<Ingreso, 'id'>[]) => string[]
  quitarVarios: (ids: string[]) => void
}

// Los datos viven en Supabase; acá se guarda una copia en memoria (se carga al iniciar sesión)
export const useIngresosStore = create<IngresosState>()((set, get) => ({
  ingresos: [],

  agregar: (ingreso) => {
    const nuevo: Ingreso = { ...ingreso, id: nuevoId() }
    set((s) => ({ ingresos: [nuevo, ...s.ingresos] }))
    nube.insertar('ingresos', aFilaIngreso(nuevo), () =>
      set((s) => ({ ingresos: s.ingresos.filter((x) => x.id !== nuevo.id) })),
    )
  },

  actualizar: (id, datos) => {
    const anterior = get().ingresos.find((x) => x.id === id)
    const nuevo: Ingreso = { ...datos, id, recurrenteId: anterior?.recurrenteId }
    set((s) => ({ ingresos: s.ingresos.map((x) => (x.id === id ? nuevo : x)) }))
    nube.actualizar('ingresos', id, aFilaIngreso(nuevo), () => {
      if (anterior) set((s) => ({ ingresos: s.ingresos.map((x) => (x.id === id ? anterior : x)) }))
    })
  },

  eliminar: (id) => {
    const anterior = get().ingresos
    const item = anterior.find((x) => x.id === id)
    set((s) => ({ ingresos: s.ingresos.filter((x) => x.id !== id) }))
    nube.eliminar('ingresos', id, () => set({ ingresos: anterior }))
    if (item) useAvisos.getState().informar('Ingreso eliminado.', { texto: 'Deshacer', ejecutar: () => get().restaurar([item]) })
  },

  restaurar: (items) => {
    const ids = new Set(items.map((i) => i.id))
    set((s) => ({ ingresos: [...items, ...s.ingresos.filter((x) => !ids.has(x.id))] }))
    nube.insertar('ingresos', items.map(aFilaIngreso), () =>
      set((s) => ({ ingresos: s.ingresos.filter((x) => !ids.has(x.id)) })),
    )
    useAvisos.getState().informar('Listo, se recuperó.', undefined, 'exito')
  },

  importar: (items) => {
    const nuevos: Ingreso[] = items.map((x) => ({ ...x, id: nuevoId() }))
    const ids = new Set(nuevos.map((n) => n.id))
    set((s) => ({ ingresos: [...nuevos, ...s.ingresos].sort((a, b) => b.fecha.localeCompare(a.fecha)) }))
    if (nuevos.length > 0)
      nube.insertar('ingresos', nuevos.map(aFilaIngreso), () => set((s) => ({ ingresos: s.ingresos.filter((x) => !ids.has(x.id)) })))
    return [...ids]
  },

  quitarVarios: (ids) => {
    if (ids.length === 0) return
    const anterior = get().ingresos
    const quitar = new Set(ids)
    set((s) => ({ ingresos: s.ingresos.filter((x) => !quitar.has(x.id)) }))
    nube.eliminarVarios('ingresos', ids, () => set({ ingresos: anterior }))
  },
}))
