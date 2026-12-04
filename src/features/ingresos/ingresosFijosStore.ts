import { create } from 'zustand'
import type { IngresoRecurrente } from '../../core/models'
import { aFilaIngresoRecurrente } from '../../core/mapeo'
import { nube } from '../../core/nube'
import { useAvisos } from '../../core/avisos'
import { nuevoId } from '../../shared/id'
import { generarIngresosPendientes } from './generarIngresos'

interface IngresosFijosState {
  fijos: IngresoRecurrente[]
  agregar: (r: Omit<IngresoRecurrente, 'id'>) => void
  actualizar: (id: string, datos: Omit<IngresoRecurrente, 'id'>) => void
  eliminar: (id: string) => void
  restaurar: (r: IngresoRecurrente) => void
}

// Ingresos fijos (sueldo). Los datos viven en Supabase; acá hay una copia en memoria.
// Al agregar o cambiar uno se anotan los ingresos que falten, pero los meses ya anotados
// nunca se tocan: si sube tu sueldo, el historial queda como estaba.
export const useIngresosFijosStore = create<IngresosFijosState>()((set, get) => ({
  fijos: [],

  agregar: (r) => {
    const nuevo: IngresoRecurrente = { ...r, id: nuevoId() }
    set((s) => ({ fijos: [...s.fijos, nuevo] }))
    nube.insertar('ingresos_recurrentes', aFilaIngresoRecurrente(nuevo), () =>
      set((s) => ({ fijos: s.fijos.filter((x) => x.id !== nuevo.id) })),
    )
    nube.despues(generarIngresosPendientes)
  },

  actualizar: (id, datos) => {
    const anterior = get().fijos.find((x) => x.id === id)
    const nuevo: IngresoRecurrente = { ...datos, id }
    set((s) => ({ fijos: s.fijos.map((x) => (x.id === id ? nuevo : x)) }))
    nube.actualizar('ingresos_recurrentes', id, aFilaIngresoRecurrente(nuevo), () => {
      if (anterior) set((s) => ({ fijos: s.fijos.map((x) => (x.id === id ? anterior : x)) }))
    })
    nube.despues(generarIngresosPendientes)
  },

  // Los ingresos ya anotados se conservan (quedan como ingresos comunes)
  eliminar: (id) => {
    const anterior = get().fijos
    set((s) => ({ fijos: s.fijos.filter((x) => x.id !== id) }))
    nube.eliminar('ingresos_recurrentes', id, () => set({ fijos: anterior }))
    const item = anterior.find((x) => x.id === id)
    if (item) useAvisos.getState().informar('Ingreso fijo eliminado.', { texto: 'Deshacer', ejecutar: () => get().restaurar(item) })
  },

  restaurar: (r) => {
    set((s) => ({ fijos: [...s.fijos.filter((x) => x.id !== r.id), r] }))
    nube.insertar('ingresos_recurrentes', aFilaIngresoRecurrente(r), () =>
      set((s) => ({ fijos: s.fijos.filter((x) => x.id !== r.id) })),
    )
    useAvisos.getState().informar('Listo, se recuperó.', undefined, 'exito')
  },
}))
