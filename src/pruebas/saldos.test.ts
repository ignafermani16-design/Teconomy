import { describe, expect, it } from 'vitest'
import { calcularSaldos } from '../core/calculos'
import type { Cuenta, Gasto, Ingreso, Transferencia } from '../core/models'

const HOY = '2026-10-15'
const banco: Cuenta = { id: 'banco', nombre: 'Banco', tipo: 'Banco', saldoInicial: 100_000 }
const efectivo: Cuenta = { id: 'efe', nombre: 'Efectivo', tipo: 'Efectivo', saldoInicial: 0 }

const gasto = (p: Partial<Gasto>): Gasto => ({
  id: crypto.randomUUID(), monto: 0, categoria: 'Comida', cuentaId: 'banco', fecha: '2026-10-01', descripcion: '', ...p,
})
const ingreso = (p: Partial<Ingreso>): Ingreso => ({
  id: crypto.randomUUID(), monto: 0, categoria: 'Sueldo', cuentaId: 'banco', fecha: '2026-10-01', descripcion: '', ...p,
})
const transf = (p: Partial<Transferencia>): Transferencia => ({
  id: crypto.randomUUID(), origenId: 'banco', destinoId: 'efe', monto: 0, fecha: '2026-10-01', descripcion: '', ...p,
})

describe('calcularSaldos', () => {
  it('sin movimientos, el saldo es el inicial', () => {
    const { saldos } = calcularSaldos([banco, efectivo], [], [], [], [], HOY)
    expect(saldos.get('banco')).toBe(100_000)
    expect(saldos.get('efe')).toBe(0)
  })

  it('suma ingresos y resta gastos', () => {
    const { saldos } = calcularSaldos(
      [banco], [gasto({ monto: 30_000 }), gasto({ monto: 5_000 })], [ingreso({ monto: 200_000 })], [], [], HOY,
    )
    expect(saldos.get('banco')).toBe(100_000 - 35_000 + 200_000)
  })

  it('una transferencia resta del origen y suma al destino, sin cambiar el total', () => {
    const { saldos } = calcularSaldos([banco, efectivo], [], [], [], [transf({ monto: 40_000 })], HOY)
    expect(saldos.get('banco')).toBe(60_000)
    expect(saldos.get('efe')).toBe(40_000)
    expect(saldos.get('banco')! + saldos.get('efe')!).toBe(100_000)
  })

  it('lo que tiene fecha futura todavía no mueve el saldo', () => {
    const { saldos } = calcularSaldos(
      [banco, efectivo],
      [gasto({ monto: 10_000, fecha: '2026-10-16' })],
      [ingreso({ monto: 50_000, fecha: '2026-11-01' })],
      [],
      [transf({ monto: 20_000, fecha: '2026-12-01' })],
      HOY,
    )
    expect(saldos.get('banco')).toBe(100_000)
    expect(saldos.get('efe')).toBe(0)
  })

  it('lo que ocurre hoy mismo sí cuenta', () => {
    const { saldos } = calcularSaldos([banco], [gasto({ monto: 1_000, fecha: HOY })], [], [], [], HOY)
    expect(saldos.get('banco')).toBe(99_000)
  })

  it('ignora movimientos de cuentas que no existen', () => {
    const { saldos } = calcularSaldos([banco], [gasto({ cuentaId: 'fantasma', monto: 999 })], [], [], [], HOY)
    expect(saldos.get('banco')).toBe(100_000)
    expect(saldos.has('fantasma')).toBe(false)
  })

  it('el saldo puede quedar negativo (tarjeta, descubierto)', () => {
    const { saldos } = calcularSaldos([efectivo], [gasto({ cuentaId: 'efe', monto: 500 })], [], [], [], HOY)
    expect(saldos.get('efe')).toBe(-500)
  })

  it('cuenta los usos de cada cuenta (incluye futuros y pagos que se repiten)', () => {
    const { usos } = calcularSaldos(
      [banco, efectivo],
      [gasto({ monto: 1 }), gasto({ monto: 1, fecha: '2027-01-01' })],
      [ingreso({ monto: 1 })],
      [{ cuentaId: 'efe' }],
      [transf({ monto: 1 })],
      HOY,
    )
    expect(usos.get('banco')).toBe(4) // 2 gastos + 1 ingreso + 1 transferencia (origen)
    expect(usos.get('efe')).toBe(2) // 1 recurrente + 1 transferencia (destino)
  })

  it('una cuenta sin movimientos tiene 0 usos (se puede eliminar)', () => {
    const { usos } = calcularSaldos([banco, efectivo], [gasto({ monto: 1 })], [], [], [], HOY)
    expect(usos.get('efe')).toBe(0)
  })
})
