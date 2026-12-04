import { aFilaIngreso } from '../../core/mapeo'
import type { Ingreso } from '../../core/models'
import { supabase } from '../../core/supabase'
import { pendientesDeRecurrentes } from '../../core/calculos'
import { hoyISO } from '../../shared/fechas'
import { nuevoId } from '../../shared/id'
import { traducirError } from '../auth/errores'
import { useIngresosStore } from './ingresosStore'
import { useIngresosFijosStore } from './ingresosFijosStore'

// Anota los ingresos de los ingresos fijos activos que todavía no se anotaron (hasta hoy).
// Se puede llamar las veces que sea: la base no permite repetir (ingreso fijo, fecha).
// Solo crea lo que falta: nunca modifica un ingreso que ya existe.
export async function generarIngresosPendientes(): Promise<string | null> {
  if (!supabase) return null

  const existentes = new Set(
    useIngresosStore
      .getState()
      .ingresos.filter((i) => i.recurrenteId)
      .map((i) => `${i.recurrenteId}|${i.fecha}`),
  )

  const nuevos: Ingreso[] = pendientesDeRecurrentes(
    useIngresosFijosStore.getState().fijos,
    existentes,
    hoyISO(),
  ).map(({ plantilla: r, fecha }) => ({
    id: nuevoId(),
    monto: r.monto,
    categoria: r.categoria,
    cuentaId: r.cuentaId,
    fecha,
    descripcion: r.descripcion,
    recurrenteId: r.id,
  }))
  if (nuevos.length === 0) return null

  const { error } = await supabase
    .from('ingresos')
    .upsert(nuevos.map(aFilaIngreso), { onConflict: 'recurrente_id,fecha', ignoreDuplicates: true })
  if (error) return traducirError(error.message)

  useIngresosStore.setState((s) => ({
    ingresos: [...nuevos, ...s.ingresos].sort((a, b) => b.fecha.localeCompare(a.fecha)),
  }))
  return null
}
