import { nuevoId } from '../../shared/id'
import { traducirError } from '../auth/errores'
import { aFilaGasto } from '../../core/mapeo'
import type { Gasto } from '../../core/models'
import { supabase } from '../../core/supabase'
import { pendientesDeRecurrentes } from '../../core/calculos'
import { hoyISO } from '../../shared/fechas'
import { useGastosStore } from '../gastos/gastosStore'
import { useRecurrentesStore } from './recurrentesStore'

// Crea los gastos de las suscripciones activas que todavía no se generaron (hasta hoy).
// Se puede llamar las veces que sea: la base no permite repetir (suscripción, fecha).
export async function generarPendientes(): Promise<string | null> {
  if (!supabase) return null

  const existentes = new Set(
    useGastosStore
      .getState()
      .gastos.filter((g) => g.recurrenteId)
      .map((g) => `${g.recurrenteId}|${g.fecha}`),
  )

  const nuevos: Gasto[] = pendientesDeRecurrentes(
    useRecurrentesStore.getState().recurrentes,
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
    .from('gastos')
    .upsert(nuevos.map(aFilaGasto), { onConflict: 'recurrente_id,fecha', ignoreDuplicates: true })
  if (error) return traducirError(error.message)

  useGastosStore.setState((s) => ({
    gastos: [...nuevos, ...s.gastos].sort((a, b) => b.fecha.localeCompare(a.fecha)),
  }))
  return null
}
