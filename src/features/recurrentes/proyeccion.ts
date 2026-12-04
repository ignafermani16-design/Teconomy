import { useMemo } from 'react'
import type { Gasto, Recurrente } from '../../core/models'
import { fechasDeCobro, hoyISO, sumarMeses } from '../../shared/fechas'
import { useGastosStore } from '../gastos/gastosStore'
import { useRecurrentesStore } from './recurrentesStore'

const MESES_ADELANTE = 12

// Cobros de las suscripciones activas que todavía no ocurrieron (después de hoy).
// Sirven para que los reportes y presupuestos de este mes y los próximos ya las cuenten.
// Los cobros hasta hoy no se proyectan: esos ya existen como gastos reales.
export function proyectarRecurrentes(recurrentes: Recurrente[], hoy: string): Gasto[] {
  const limite = `${sumarMeses(`${hoy.slice(0, 7)}-01`, MESES_ADELANTE).slice(0, 7)}-31`
  const proyectados: Gasto[] = []
  for (const r of recurrentes) {
    if (!r.activa) continue
    for (const fecha of fechasDeCobro(r.desde, r.dia, limite)) {
      if (fecha <= hoy) continue
      proyectados.push({
        id: `proyectado-${r.id}-${fecha}`,
        monto: r.monto,
        categoria: r.categoria,
        cuentaId: r.cuentaId,
        fecha,
        descripcion: r.descripcion,
        recurrenteId: r.id,
      })
    }
  }
  return proyectados
}

// Gastos reales + proyección de suscripciones (solo para reportes y presupuestos)
export function useGastosConProyeccion() {
  const gastos = useGastosStore((s) => s.gastos)
  const recurrentes = useRecurrentesStore((s) => s.recurrentes)

  return useMemo(() => {
    const proyectados = proyectarRecurrentes(recurrentes, hoyISO())
    return { todos: [...gastos, ...proyectados], proyectados }
  }, [gastos, recurrentes])
}
