// Funciones puras para armar los datos de los reportes
import { calcularSaldos } from "../../core/calculos"
import type { Cuenta, Gasto, Ingreso, Transferencia } from "../../core/models"

interface Movimiento {
  fecha: string // YYYY-MM-DD
  monto: number
}

// "2026-10", 3 -> ["2026-08", "2026-09", "2026-10"]
export function ultimosMeses(mes: string, cantidad: number): string[] {
  const [y, m] = mes.split('-').map(Number)
  return Array.from({ length: cantidad }, (_, i) => {
    const d = new Date(y, m - 1 - (cantidad - 1 - i), 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })
}

// "2026-10" -> "oct 26" (corta) u "octubre de 2026" (larga)
export function etiquetaMes(mes: string, larga = false): string {
  const [y, m] = mes.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString(
    'es-AR',
    larga ? { month: 'long', year: 'numeric' } : { month: 'short', year: '2-digit' },
  )
}

export function totalDelMes(items: Movimiento[], mes: string): number {
  return items.filter((i) => i.fecha.startsWith(mes)).reduce((acc, i) => acc + i.monto, 0)
}

export function gastosPorCategoria(
  gastos: (Movimiento & { categoria: string })[],
  mes: string,
): { categoria: string; total: number }[] {
  const porCategoria = new Map<string, number>()
  for (const g of gastos) {
    if (!g.fecha.startsWith(mes)) continue
    porCategoria.set(g.categoria, (porCategoria.get(g.categoria) ?? 0) + g.monto)
  }
  return [...porCategoria]
    .map(([categoria, total]) => ({ categoria, total }))
    .sort((a, b) => b.total - a.total)
}

// Saldo total (suma de todas las cuentas) al cierre de cada mes. El mes en curso llega hasta hoy.
// Las transferencias entre cuentas propias no cambian el total, pero se pasan igual por si hay cuentas borradas.
export function evolucionSaldo(
  cuentas: Cuenta[],
  gastos: Gasto[],
  ingresos: Ingreso[],
  transferencias: Transferencia[],
  meses: string[],
  hoy: string,
): { mes: string; saldo: number }[] {
  return meses.map((m) => {
    const [y, mm] = m.split('-').map(Number)
    const ultimo = new Date(y, mm, 0).getDate()
    const finMes = `${m}-${String(ultimo).padStart(2, '0')}`
    const corte = finMes < hoy ? finMes : hoy
    const { saldos } = calcularSaldos(cuentas, gastos, ingresos, [], transferencias, corte)
    let total = 0
    for (const v of saldos.values()) total += v
    return { mes: etiquetaMes(m), saldo: total }
  })
}
