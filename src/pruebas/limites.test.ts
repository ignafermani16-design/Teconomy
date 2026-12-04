import { describe, expect, it } from 'vitest'
import { nivelDeLimite, usoDeLimites } from '../core/calculos'
import type { Gasto, Presupuesto } from '../core/models'

const HOY = '2026-10-15'
const g = (categoria: string, monto: number, fecha = '2026-10-05'): Gasto => ({
  id: `${categoria}-${monto}-${fecha}`, monto, categoria, cuentaId: 'c', fecha, descripcion: '',
})
const lim = (categoria: string, limite: number): Presupuesto => ({ id: categoria, categoria, limite })

describe('nivelDeLimite', () => {
  it('ok por debajo del 80%', () => {
    expect(nivelDeLimite(0)).toBe('ok')
    expect(nivelDeLimite(79.99)).toBe('ok')
  })
  it('aviso desde el 80% hasta el 100% inclusive', () => {
    expect(nivelDeLimite(80)).toBe('aviso')
    expect(nivelDeLimite(100)).toBe('aviso')
  })
  it('excedido recién cuando se pasa del 100%', () => {
    expect(nivelDeLimite(100.01)).toBe('excedido')
    expect(nivelDeLimite(250)).toBe('excedido')
  })
})

describe('usoDeLimites', () => {
  it('compara solo el gasto de la categoría contra su límite (caso 100k de 200k = 50%)', () => {
    const r = usoDeLimites([lim('Alimentación', 200_000)], [g('Alimentación', 100_000)], HOY)
    expect(r.porCategoria[0]).toMatchObject({ usado: 100_000, limite: 200_000, pct: 50, nivel: 'ok' })
  })

  it('los gastos de categorías sin límite no cuentan (bug corregido)', () => {
    const r = usoDeLimites(
      [lim('Alimentación', 200_000)],
      [g('Alimentación', 100_000), g('Salud', 500_000), g('Ocio', 80_000)],
      HOY,
    )
    expect(r.gastadoConLimite).toBe(100_000)
    expect(r.limiteTotal).toBe(200_000)
    expect(r.pctTotal).toBe(50)
  })

  it('solo cuenta el mes actual', () => {
    const r = usoDeLimites(
      [lim('Comida', 100_000)],
      [g('Comida', 40_000), g('Comida', 70_000, '2026-09-30'), g('Comida', 70_000, '2026-11-01')],
      HOY,
    )
    expect(r.gastadoConLimite).toBe(40_000)
  })

  it('no cuenta gastos con fecha posterior a hoy (cuotas, pagos proyectados)', () => {
    const r = usoDeLimites([lim('Comida', 100_000)], [g('Comida', 30_000), g('Comida', 60_000, '2026-10-20')], HOY)
    expect(r.gastadoConLimite).toBe(30_000)
  })

  it('suma varios gastos de la misma categoría', () => {
    const r = usoDeLimites([lim('Comida', 100_000)], [g('Comida', 30_000), g('Comida', 25_000, '2026-10-10')], HOY)
    expect(r.porCategoria[0].usado).toBe(55_000)
  })

  it('marca aviso al 80% y excedido al pasarse', () => {
    const r = usoDeLimites(
      [lim('A', 100_000), lim('B', 100_000), lim('C', 100_000)],
      [g('A', 80_000), g('B', 100_001), g('C', 79_999)],
      HOY,
    )
    const nivel = Object.fromEntries(r.porCategoria.map((x) => [x.categoria, x.nivel]))
    expect(nivel).toEqual({ A: 'aviso', B: 'excedido', C: 'ok' })
  })

  it('sin límites devuelve porcentaje 0 y no divide por cero', () => {
    const r = usoDeLimites([], [g('Comida', 10_000)], HOY)
    expect(r.limiteTotal).toBe(0)
    expect(r.pctTotal).toBe(0)
  })
})
