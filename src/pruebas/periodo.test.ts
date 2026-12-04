import { describe, expect, it } from 'vitest'
import { aproximarPorDia, aproximarRestante, inicioDeCiclo } from '../features/inicio/periodo'

describe('aproximarRestante (el restante se muestra aproximado y con margen)', () => {
  it('si no queda nada o se pasó, es 0', () => {
    expect(aproximarRestante(0)).toBe(0)
    expect(aproximarRestante(-5_000)).toBe(0)
  })
  it('deja un margen del 5% y redondea hacia abajo', () => {
    expect(aproximarRestante(30_000)).toBe(28_000) // 28.500 -> 28.000
    expect(aproximarRestante(50_000)).toBe(47_000) // 47.500 -> 47.000
  })
  it('usa pasos más grandes cuando el monto es mayor', () => {
    expect(aproximarRestante(500_000)).toBe(475_000) // paso 5.000
    expect(aproximarRestante(2_000_000)).toBe(1_900_000) // paso 10.000
  })
  it('nunca muestra más de lo que realmente queda', () => {
    for (const n of [1, 999, 1_234, 99_999, 123_456, 1_000_000, 7_654_321]) {
      expect(aproximarRestante(n)).toBeLessThanOrEqual(n)
    }
  })
  it('con montos muy chicos puede dar 0', () => {
    expect(aproximarRestante(900)).toBe(0)
  })
})

describe('aproximarPorDia', () => {
  it('reparte lo que queda entre los días que faltan, contando hoy', () => {
    // octubre tiene 31 días: del 15 al 31 son 17 días
    expect(aproximarPorDia(170_000, '2026-10-15')).toBe(10_000)
  })
  it('redondea hacia abajo de a 500', () => {
    expect(aproximarPorDia(100_000, '2026-10-15')).toBe(5_500) // 5.882 -> 5.500
  })
  it('el último día del mes queda todo para hoy', () => {
    expect(aproximarPorDia(20_000, '2026-10-31')).toBe(20_000)
  })
  it('respeta febrero', () => {
    // del 15 al 28 son 14 días
    expect(aproximarPorDia(14_000, '2026-02-15')).toBe(1_000)
  })
})

describe('inicioDeCiclo ("desde que cobré")', () => {
  it('si ya cobraste este mes, el ciclo empieza este mes', () => {
    expect(inicioDeCiclo(5, '2026-10-15')).toBe('2026-10-05')
  })
  it('si cobrás hoy, el ciclo empieza hoy', () => {
    expect(inicioDeCiclo(15, '2026-10-15')).toBe('2026-10-15')
  })
  it('si todavía no cobraste este mes, el ciclo empezó el mes pasado', () => {
    expect(inicioDeCiclo(20, '2026-10-15')).toBe('2026-09-20')
  })
  it('cruza el año', () => {
    expect(inicioDeCiclo(20, '2027-01-10')).toBe('2026-12-20')
  })
  it('cobrando el 31, en meses cortos usa el último día', () => {
    expect(inicioDeCiclo(31, '2026-03-01')).toBe('2026-02-28')
    expect(inicioDeCiclo(31, '2026-02-28')).toBe('2026-02-28')
  })
})
