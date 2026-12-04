import { nuevoId } from '../../shared/id'
import { create } from 'zustand'
import type { Gasto } from '../../core/models'
import { aFilaGasto } from '../../core/mapeo'
import { useAvisos } from '../../core/avisos'
import { nube } from '../../core/nube'
import { repartirEnCuotas, sumarMeses } from '../../shared/fechas'

type DatosGasto = Omit<Gasto, 'id'>

interface GastosState {
  gastos: Gasto[]
  agregar: (gasto: DatosGasto) => void
  // Compra en cuotas: reparte el total y crea una cuota por mes (la 1ª en gasto.fecha)
  agregarCuotas: (gasto: DatosGasto, total: number, cuotas: number) => void
  actualizar: (id: string, datos: DatosGasto) => void
  eliminar: (id: string) => void
  eliminarCuotas: (cuotaGrupo: string) => void
  // Vuelve a cargar gastos que se acaban de eliminar (botón Deshacer)
  restaurar: (items: Gasto[]) => void
  // Importación de un archivo: agrega muchos de una vez (y se pueden quitar todos juntos con Deshacer)
  importar: (items: Omit<Gasto, 'id'>[]) => string[]
  quitarVarios: (ids: string[]) => void
}

const porFechaDesc = (a: Gasto, b: Gasto) => b.fecha.localeCompare(a.fecha)

// Los datos viven en Supabase; acá se guarda una copia en memoria (se carga al iniciar sesión)
export const useGastosStore = create<GastosState>()((set, get) => ({
  gastos: [],

  agregar: (gasto) => {
    const nuevo: Gasto = { ...gasto, id: nuevoId() }
    set((s) => ({ gastos: [nuevo, ...s.gastos] }))
    nube.insertar('gastos', aFilaGasto(nuevo), () =>
      set((s) => ({ gastos: s.gastos.filter((x) => x.id !== nuevo.id) })),
    )
  },

  agregarCuotas: (gasto, total, cuotas) => {
    const grupo = nuevoId()
    const montos = repartirEnCuotas(total, cuotas)
    const nuevas: Gasto[] = montos.map((monto, i) => ({
      ...gasto,
      id: nuevoId(),
      monto,
      fecha: sumarMeses(gasto.fecha, i),
      cuotaGrupo: grupo,
      cuotaNro: i + 1,
      cuotaTotal: cuotas,
    }))
    const ids = new Set(nuevas.map((n) => n.id))
    set((s) => ({ gastos: [...nuevas, ...s.gastos].sort(porFechaDesc) }))
    nube.insertar('gastos', nuevas.map(aFilaGasto), () =>
      set((s) => ({ gastos: s.gastos.filter((x) => !ids.has(x.id)) })),
    )
  },

  actualizar: (id, datos) => {
    const anterior = get().gastos.find((x) => x.id === id)
    // conserva el vínculo con la suscripción o la compra en cuotas
    const nuevo: Gasto = { ...anterior, ...datos, id }
    set((s) => ({ gastos: s.gastos.map((x) => (x.id === id ? nuevo : x)) }))
    nube.actualizar('gastos', id, aFilaGasto(nuevo), () => {
      if (anterior) set((s) => ({ gastos: s.gastos.map((x) => (x.id === id ? anterior : x)) }))
    })
  },

  eliminar: (id) => {
    const anterior = get().gastos
    const item = anterior.find((x) => x.id === id)
    set((s) => ({ gastos: s.gastos.filter((x) => x.id !== id) }))
    nube.eliminar('gastos', id, () => set({ gastos: anterior }))
    if (item) useAvisos.getState().informar('Gasto eliminado.', { texto: 'Deshacer', ejecutar: () => get().restaurar([item]) })
  },

  eliminarCuotas: (cuotaGrupo) => {
    const anterior = get().gastos
    const items = anterior.filter((x) => x.cuotaGrupo === cuotaGrupo)
    set((s) => ({ gastos: s.gastos.filter((x) => x.cuotaGrupo !== cuotaGrupo) }))
    nube.eliminarPor('gastos', 'cuota_grupo', cuotaGrupo, () => set({ gastos: anterior }))
    if (items.length > 0) useAvisos.getState().informar('Cuotas eliminadas.', { texto: 'Deshacer', ejecutar: () => get().restaurar(items) })
  },

  restaurar: (items) => {
    const ids = new Set(items.map((i) => i.id))
    set((s) => ({ gastos: [...items, ...s.gastos.filter((x) => !ids.has(x.id))].sort(porFechaDesc) }))
    nube.insertar('gastos', items.map(aFilaGasto), () =>
      set((s) => ({ gastos: s.gastos.filter((x) => !ids.has(x.id)) })),
    )
    useAvisos.getState().informar('Listo, se recuperó.', undefined, 'exito')
  },

  importar: (items) => {
    const nuevos: Gasto[] = items.map((x) => ({ ...x, id: nuevoId() }))
    const ids = new Set(nuevos.map((n) => n.id))
    set((s) => ({ gastos: [...nuevos, ...s.gastos].sort((a, b) => b.fecha.localeCompare(a.fecha)) }))
    if (nuevos.length > 0)
      nube.insertar('gastos', nuevos.map(aFilaGasto), () => set((s) => ({ gastos: s.gastos.filter((x) => !ids.has(x.id)) })))
    return [...ids]
  },

  quitarVarios: (ids) => {
    if (ids.length === 0) return
    const anterior = get().gastos
    const quitar = new Set(ids)
    set((s) => ({ gastos: s.gastos.filter((x) => !quitar.has(x.id)) }))
    nube.eliminarVarios('gastos', ids, () => set({ gastos: anterior }))
  },
}))
