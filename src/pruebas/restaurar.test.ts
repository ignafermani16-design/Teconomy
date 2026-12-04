import { describe, expect, it } from 'vitest'
import { prepararRestauracion, totalAAgregar, type Existente } from '../core/restaurar'

const U = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const vacio: Existente = { cuentas: [], gastos: [], ingresos: [], ingresosFijos: [], recurrentes: [], transferencias: [], presupuestos: [] }
const cuenta = (n: number) => ({ id: U(n), nombre: 'Banco', tipo: 'Banco', saldoInicial: 100 })
const gasto = (n: number, extra = {}) => ({ id: U(n), descripcion: 'x', monto: 50, categoria: 'Comida', fecha: '2026-10-01', cuentaId: U(1), ...extra })
const copia = (o: object) => ({ app: 'Teconomy', ...o })
const plan = (c: unknown, e = vacio) => {
  const r = prepararRestauracion(c, e)
  if ('error' in r) throw new Error(r.error)
  return r.plan
}

describe('prepararRestauracion', () => {
  it('rechaza archivos que no son de Teconomy', () => {
    expect('error' in prepararRestauracion({ foo: 1 }, vacio)).toBe(true)
    expect('error' in prepararRestauracion([], vacio)).toBe(true)
    expect('error' in prepararRestauracion(null, vacio)).toBe(true)
  })
  it('agrega cuentas y gastos nuevos', () => {
    const p = plan(copia({ cuentas: [cuenta(1)], gastos: [gasto(2)] }))
    expect(p.filas.cuentas).toHaveLength(1)
    expect(p.filas.gastos).toHaveLength(1)
    expect(totalAAgregar(p)).toBe(2)
  })
  it('saltea lo que ya existe por id', () => {
    const p = plan(copia({ cuentas: [cuenta(1)], gastos: [gasto(2)] }), { ...vacio, cuentas: [U(1)], gastos: [{ id: U(2), fecha: '2026-10-01' }] })
    expect(totalAAgregar(p)).toBe(0)
    expect(p.yaExistian).toBe(2)
  })
  it('descarta datos inválidos', () => {
    const p = plan(copia({ cuentas: [cuenta(1), { ...cuenta(2), tipo: 'otro' }], gastos: [gasto(3, { monto: -5 }), gasto(4, { fecha: '2026-02-31' }), gasto(5, { cuentaId: U(99) })] }))
    expect(p.filas.cuentas).toHaveLength(1)
    expect(p.filas.gastos).toHaveLength(0)
    expect(p.descartados).toBe(4)
  })
  it('no duplica el cobro de una plantilla en la misma fecha', () => {
    const e = { ...vacio, cuentas: [U(1)], recurrentes: [U(7)], gastos: [{ id: U(8), recurrenteId: U(7), fecha: '2026-10-01' }] }
    const p = plan(copia({ gastos: [gasto(9, { recurrenteId: U(7) })] }), e)
    expect(p.filas.gastos).toHaveLength(0)
  })
  it('un gasto cuya plantilla no existe queda como gasto común', () => {
    const p = plan(copia({ cuentas: [cuenta(1)], gastos: [gasto(2, { recurrenteId: U(50) })] }))
    expect(p.filas.gastos).toHaveLength(1)
  })
  it('rechaza transferencias a la misma cuenta y límites repetidos', () => {
    const t = { id: U(3), monto: 10, fecha: '2026-10-01', origenId: U(1), destinoId: U(1), descripcion: '' }
    const p = plan(copia({ cuentas: [cuenta(1)], transferencias: [t], presupuestos: [{ id: U(4), categoria: 'Comida', limite: 100 }, { id: U(5), categoria: 'Comida', limite: 200 }] }))
    expect(p.filas.transferencias).toHaveLength(0)
    expect(p.filas.presupuestos).toHaveLength(1)
  })
  it('no agrega un límite si la categoría ya tiene uno', () => {
    const p = plan(copia({ presupuestos: [{ id: U(4), categoria: 'Comida', limite: 100 }] }), { ...vacio, presupuestos: ['Comida'] })
    expect(totalAAgregar(p)).toBe(0)
  })
})
