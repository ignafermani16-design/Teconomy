import { describe, expect, it } from 'vitest'
import { fechasDeCobro, repartirEnCuotas, sumarMeses } from '../shared/fechas'

describe('sumarMeses', () => {
  it('suma meses conservando el día', () => {
    expect(sumarMeses('2026-10-15', 1)).toBe('2026-11-15')
    expect(sumarMeses('2026-10-15', 3)).toBe('2027-01-15')
  })
  it('si el mes es más corto usa su último día', () => {
    expect(sumarMeses('2026-01-31', 1)).toBe('2026-02-28')
    expect(sumarMeses('2028-01-31', 1)).toBe('2028-02-29') // año bisiesto
    expect(sumarMeses('2026-03-31', 1)).toBe('2026-04-30')
  })
  it('permite restar meses y cruzar de año', () => {
    expect(sumarMeses('2026-01-10', -1)).toBe('2025-12-10')
  })
  it('puede forzar un día distinto', () => {
    expect(sumarMeses('2026-10-01', 1, 31)).toBe('2026-11-30')
  })
})

describe('fechasDeCobro', () => {
  it('genera una fecha por mes, el día indicado, hasta la fecha límite', () => {
    expect(fechasDeCobro('2026-01-05', 5, '2026-04-10')).toEqual([
      '2026-01-05',
      '2026-02-05',
      '2026-03-05',
      '2026-04-05',
    ])
  })
  it('no incluye cobros anteriores a "desde"', () => {
    expect(fechasDeCobro('2026-01-20', 5, '2026-03-31')).toEqual(['2026-02-05', '2026-03-05'])
  })
  it('no incluye cobros posteriores a la fecha límite', () => {
    expect(fechasDeCobro('2026-01-01', 25, '2026-01-24')).toEqual([])
    expect(fechasDeCobro('2026-01-01', 25, '2026-01-25')).toEqual(['2026-01-25'])
  })
  it('el día 31 cae el último día de los meses cortos', () => {
    expect(fechasDeCobro('2026-01-01', 31, '2026-04-30')).toEqual([
      '2026-01-31',
      '2026-02-28',
      '2026-03-31',
      '2026-04-30',
    ])
  })
  it('devuelve vacío si "desde" es posterior al límite', () => {
    expect(fechasDeCobro('2027-01-01', 1, '2026-12-31')).toEqual([])
  })
})

describe('repartirEnCuotas', () => {
  it('reparte en partes iguales cuando se puede', () => {
    expect(repartirEnCuotas(300, 3)).toEqual([100, 100, 100])
  })
  it('la última cuota absorbe el redondeo y la suma da el total exacto', () => {
    const cuotas = repartirEnCuotas(100, 3)
    expect(cuotas).toEqual([33.33, 33.33, 33.34])
    expect(Math.round(cuotas.reduce((a, b) => a + b, 0) * 100) / 100).toBe(100)
  })
  it('funciona con una sola cuota', () => {
    expect(repartirEnCuotas(1234.56, 1)).toEqual([1234.56])
  })
  it('la suma siempre coincide con el total (varios casos)', () => {
    for (const [total, n] of [[1000, 7], [999.99, 12], [0.1, 3], [50000, 6]] as const) {
      const suma = repartirEnCuotas(total, n).reduce((a, b) => a + Math.round(b * 100), 0)
      expect(suma).toBe(Math.round(total * 100))
    }
  })
})
