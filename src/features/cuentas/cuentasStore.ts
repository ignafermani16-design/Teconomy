import { nuevoId } from '../../shared/id'
import { create } from 'zustand'
import type { Cuenta } from '../../core/models'
import { aFilaCuenta } from '../../core/mapeo'
import { useAvisos } from '../../core/avisos'
import { nube } from '../../core/nube'

interface CuentasState {
  cuentas: Cuenta[]
  agregar: (cuenta: Omit<Cuenta, 'id'>) => void
  actualizar: (id: string, datos: Omit<Cuenta, 'id'>) => void
  eliminar: (id: string) => void
  restaurar: (items: Cuenta[]) => void
}

// Los datos viven en Supabase; acá se guarda una copia en memoria (se carga al iniciar sesión)
export const useCuentasStore = create<CuentasState>()((set, get) => ({
  cuentas: [],

  agregar: (cuenta) => {
    const nueva: Cuenta = { ...cuenta, id: nuevoId() }
    set((s) => ({ cuentas: [...s.cuentas, nueva] }))
    nube.insertar('cuentas', aFilaCuenta(nueva), () =>
      set((s) => ({ cuentas: s.cuentas.filter((c) => c.id !== nueva.id) })),
    )
  },

  actualizar: (id, datos) => {
    const anterior = get().cuentas.find((c) => c.id === id)
    const nueva: Cuenta = { ...datos, id }
    set((s) => ({ cuentas: s.cuentas.map((c) => (c.id === id ? nueva : c)) }))
    nube.actualizar('cuentas', id, aFilaCuenta(nueva), () => {
      if (anterior) set((s) => ({ cuentas: s.cuentas.map((c) => (c.id === id ? anterior : c)) }))
    })
  },

  eliminar: (id) => {
    const anterior = get().cuentas
    const item = anterior.find((c) => c.id === id)
    set((s) => ({ cuentas: s.cuentas.filter((c) => c.id !== id) }))
    nube.eliminar('cuentas', id, () => set({ cuentas: anterior }))
    if (item) useAvisos.getState().informar('Cuenta eliminada.', { texto: 'Deshacer', ejecutar: () => get().restaurar([item]) })
  },

  restaurar: (items) => {
    const ids = new Set(items.map((i) => i.id))
    set((s) => ({ cuentas: [...s.cuentas.filter((c) => !ids.has(c.id)), ...items] }))
    nube.insertar('cuentas', items.map(aFilaCuenta), () =>
      set((s) => ({ cuentas: s.cuentas.filter((c) => !ids.has(c.id)) })),
    )
    useAvisos.getState().informar('Listo, se recuperó.', undefined, 'exito')
  },
}))
