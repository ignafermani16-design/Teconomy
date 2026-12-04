// Cálculos de la app en funciones puras (sin pantalla ni base de datos), para poder probarlos.
import type { Cuenta, Gasto, Ingreso, Presupuesto, Recurrente, Transferencia } from './models'
import { fechasDeCobro } from '../shared/fechas'

// Saldo actual por cuenta = saldo inicial + ingresos - gastos + transferencias recibidas - enviadas.
// Solo cuenta lo que ya ocurrió (fecha <= hoy). "usos" = cantidad de movimientos de cada cuenta
// (sirve para bloquear el borrado de una cuenta con movimientos).
export function calcularSaldos(
  cuentas: Cuenta[],
  gastos: Gasto[],
  ingresos: Ingreso[],
  recurrentes: Pick<Recurrente, 'cuentaId'>[],
  transferencias: Transferencia[],
  hoy: string,
) {
  const saldos = new Map<string, number>()
  const usos = new Map<string, number>()

  for (const c of cuentas) {
    saldos.set(c.id, c.saldoInicial)
    usos.set(c.id, 0)
  }
  for (const g of gastos) {
    if (!saldos.has(g.cuentaId)) continue
    if (g.fecha <= hoy) saldos.set(g.cuentaId, saldos.get(g.cuentaId)! - g.monto)
    usos.set(g.cuentaId, usos.get(g.cuentaId)! + 1)
  }
  for (const r of recurrentes) {
    if (usos.has(r.cuentaId)) usos.set(r.cuentaId, usos.get(r.cuentaId)! + 1)
  }
  for (const i of ingresos) {
    if (!saldos.has(i.cuentaId)) continue
    if (i.fecha <= hoy) saldos.set(i.cuentaId, saldos.get(i.cuentaId)! + i.monto)
    usos.set(i.cuentaId, usos.get(i.cuentaId)! + 1)
  }
  for (const t of transferencias) {
    if (saldos.has(t.origenId)) {
      if (t.fecha <= hoy) saldos.set(t.origenId, saldos.get(t.origenId)! - t.monto)
      usos.set(t.origenId, usos.get(t.origenId)! + 1)
    }
    if (saldos.has(t.destinoId)) {
      if (t.fecha <= hoy) saldos.set(t.destinoId, saldos.get(t.destinoId)! + t.monto)
      usos.set(t.destinoId, usos.get(t.destinoId)! + 1)
    }
  }
  return { saldos, usos }
}

// Cobros (plantilla + fecha) de las plantillas activas que todavía no se generaron, hasta hoy.
// "existentes" son claves "idPlantilla|fecha" de lo que ya existe. Sirve para gastos y ingresos que se repiten.
export function pendientesDeRecurrentes<T extends { id: string; activa: boolean; desde: string; dia: number }>(
  plantillas: T[],
  existentes: Set<string>,
  hoy: string,
): { plantilla: T; fecha: string }[] {
  const pendientes: { plantilla: T; fecha: string }[] = []
  for (const r of plantillas) {
    if (!r.activa) continue
    for (const fecha of fechasDeCobro(r.desde, r.dia, hoy)) {
      if (existentes.has(`${r.id}|${fecha}`)) continue
      pendientes.push({ plantilla: r, fecha })
    }
  }
  return pendientes
}

export type NivelLimite = 'ok' | 'aviso' | 'excedido'

// Aviso a partir del 80% del límite; excedido recién cuando se pasa del 100%
export function nivelDeLimite(pct: number): NivelLimite {
  return pct > 100 ? 'excedido' : pct >= 80 ? 'aviso' : 'ok'
}

// Gastado en el mes calendario de "hoy" (hasta hoy), por categoría con límite
export function usoDeLimites(presupuestos: Presupuesto[], gastos: Gasto[], hoy: string) {
  const mes = hoy.slice(0, 7)
  const porCategoria = presupuestos.map((p) => {
    const usado = gastos
      .filter((g) => g.fecha.startsWith(mes) && g.fecha <= hoy && g.categoria === p.categoria)
      .reduce((a, g) => a + g.monto, 0)
    const pct = (usado / p.limite) * 100
    return { categoria: p.categoria, usado, limite: p.limite, pct, nivel: nivelDeLimite(pct) }
  })
  const limiteTotal = presupuestos.reduce((a, p) => a + p.limite, 0)
  const gastadoConLimite = porCategoria.reduce((a, x) => a + x.usado, 0)
  const pctTotal = limiteTotal > 0 ? (gastadoConLimite / limiteTotal) * 100 : 0
  return { porCategoria, limiteTotal, gastadoConLimite, pctTotal }
}
