import { describe, expect, it } from 'vitest'
import { armarComparacion } from '../features/reportes/comparacion'
import { gastosPorCategoria, totalDelMes, ultimosMeses } from '../features/reportes/datos'

const m = (fecha: string, monto: number, categoria = 'Comida') => ({ fecha, monto, categoria })

describe('ultimosMeses', () => {
  it('lista los meses terminando en el indicado', () => {
    expect(ultimosMeses('2026-10', 3)).toEqual(['2026-08', '2026-09', '2026-10'])
  })
  it('cruza el año', () => {
    expect(ultimosMeses('2026-02', 4)).toEqual(['2025-11', '2025-12', '2026-01', '2026-02'])
  })
})

describe('totalDelMes y gastosPorCategoria', () => {
  const datos = [m('2026-10-01', 100), m('2026-10-20', 50, 'Ocio'), m('2026-09-30', 999), m('2026-10-31', 25)]
  it('suma solo el mes pedido', () => {
    expect(totalDelMes(datos, '2026-10')).toBe(175)
    expect(totalDelMes(datos, '2026-09')).toBe(999)
    expect(totalDelMes(datos, '2026-08')).toBe(0)
  })
  it('agrupa por categoría y ordena de mayor a menor', () => {
    expect(gastosPorCategoria(datos, '2026-10')).toEqual([
      { categoria: 'Comida', total: 125 },
      { categoria: 'Ocio', total: 50 },
    ])
  })
  it('sin datos del mes devuelve vacío', () => {
    expect(gastosPorCategoria(datos, '2025-01')).toEqual([])
  })
})

describe('armarComparacion (gastos vs inflación)', () => {
  const gastos = [m('2026-08-10', 100), m('2026-09-10', 110), m('2026-10-10', 121)]

  it('calcula la variación de tus gastos y la inflación acumulada desde el mes base', () => {
    const r = armarComparacion(gastos, { '2026-09': 10, '2026-10': 10 }, '2026-10', 3)
    expect(r.mesBase).toBe('2026-08')
    expect(r.mesFinal).toBe('2026-10')
    expect(r.gastosVar).toBe(21)
    expect(r.inflacionVar).toBe(21)
    expect(r.filas.map((f) => f.gastosAcum)).toEqual([0, 10, 21])
  })

  it('si falta la inflación de un mes (se publica con retraso) deja de acumular desde ahí', () => {
    const r = armarComparacion(gastos, { '2026-09': 10 }, '2026-10', 3)
    expect(r.mesFinal).toBe('2026-09')
    expect(r.gastosVar).toBe(10)
    expect(r.inflacionVar).toBe(10)
    expect(r.filas[2].inflacionAcum).toBeNull()
  })

  it('el mes base es el primero con gastos', () => {
    const r = armarComparacion([m('2026-09-10', 200), m('2026-10-10', 220)], { '2026-10': 5 }, '2026-10', 3)
    expect(r.mesBase).toBe('2026-09')
    expect(r.gastosVar).toBe(10)
    expect(r.inflacionVar).toBe(5)
  })

  it('sin gastos no hay comparación', () => {
    const r = armarComparacion([], { '2026-10': 5 }, '2026-10', 3)
    expect(r.mesBase).toBeNull()
    expect(r.gastosVar).toBeNull()
    expect(r.filas).toHaveLength(3)
  })
})
