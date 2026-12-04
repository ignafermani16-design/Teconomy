import { nuevoId } from '../../shared/id'
import { create } from 'zustand'
import type { Recurrente } from '../../core/models'
import { aFilaRecurrente } from '../../core/mapeo'
import { nube } from '../../core/nube'
import { useAvisos } from '../../core/avisos'
import { generarPendientes } from './generar'

interface RecurrentesState {
  recurrentes: Recurrente[]
  agregar: (r: Omit<Recurrente, 'id'>) => void
  actualizar: (id: string, datos: Omit<Recurrente, 'id'>) => void
  eliminar: (id: string) => void
  restaurar: (r: Recurrente) => void
}

// Los datos viven en Supabase; acá se guarda una copia en memoria (se carga al iniciar sesión).
// Después de agregar o cambiar una suscripción se generan los gastos que falten.
export const useRecurrentesStore = create<RecurrentesState>()((set, get) => ({
  recurrentes: [],

  agregar: (r) => {
    const nuevo: Recurrente = { ...r, id: nuevoId() }
    set((s) => ({ recurrentes: [...s.recurrentes, nuevo] }))
    nube.insertar('recurrentes', aFilaRecurrente(nuevo), () =>
      set((s) => ({ recurrentes: s.recurrentes.filter((x) => x.id !== nuevo.id) })),
    )
    nube.despues(generarPendientes)
  },

  actualizar: (id, datos) => {
    const anterior = get().recurrentes.find((x) => x.id === id)
    const nuevo: Recurrente = { ...datos, id }
    set((s) => ({ recurrentes: s.recurrentes.map((x) => (x.id === id ? nuevo : x)) }))
    nube.actualizar('recurrentes', id, aFilaRecurrente(nuevo), () => {
      if (anterior)
        set((s) => ({ recurrentes: s.recurrentes.map((x) => (x.id === id ? anterior : x)) }))
    })
    nube.despues(generarPendientes)
  },

  // Los gastos ya generados se conservan (quedan como gastos comunes)
  eliminar: (id) => {
    const anterior = get().recurrentes
    set((s) => ({ recurrentes: s.recurrentes.filter((x) => x.id !== id) }))
    nube.eliminar('recurrentes', id, () => set({ recurrentes: anterior }))
    const item = anterior.find((x) => x.id === id)
    if (item) useAvisos.getState().informar('Pago fijo eliminado.', { texto: 'Deshacer', ejecutar: () => get().restaurar(item) })
  },

  restaurar: (r) => {
    set((s) => ({ recurrentes: [...s.recurrentes.filter((x) => x.id !== r.id), r] }))
    nube.insertar('recurrentes', aFilaRecurrente(r), () =>
      set((s) => ({ recurrentes: s.recurrentes.filter((x) => x.id !== r.id) })),
    )
    useAvisos.getState().informar('Listo, se recuperó.', undefined, 'exito')
  },
}))
