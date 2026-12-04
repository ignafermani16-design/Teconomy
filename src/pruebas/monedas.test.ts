import { describe, expect, it } from 'vitest'
import { leerMonedas } from '../features/mercado/useMonedas'

describe('leerMonedas', () => {
  it('acepta las monedas conocidas con compra y venta', () => {
    const r = leerMonedas([
      { moneda: 'EUR', casa: 'oficial', nombre: 'Euro', compra: 1600, venta: 1700, fechaActualizacion: '2026-10-16T12:00:00Z' },
      { moneda: 'BRL', compra: 250.5, venta: 260 },
    ])
    expect(r.map((x) => x.moneda)).toEqual(['EUR', 'BRL'])
    expect(r[1].fechaActualizacion).toBeUndefined()
  })
  it('descarta monedas que no se ofrecen y datos mal formados', () => {
    expect(leerMonedas([{ moneda: 'USD', compra: 1, venta: 2 }, { moneda: 'EUR', compra: '1', venta: 2 }, null, 5])).toEqual([])
  })
  it('si no es una lista devuelve vacío', () => {
    expect(leerMonedas({ moneda: 'EUR' })).toEqual([])
    expect(leerMonedas(undefined)).toEqual([])
  })
})
