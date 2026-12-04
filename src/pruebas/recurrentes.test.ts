import { describe, expect, it } from 'vitest'
import { pendientesDeRecurrentes } from '../core/calculos'
import { proyectarRecurrentes } from '../features/recurrentes/proyeccion'
import type { IngresoRecurrente, Recurrente } from '../core/models'

const sueldo = (p: Partial<IngresoRecurrente> = {}): IngresoRecurrente => ({
  id: 'sueldo', descripcion: 'Sueldo', monto: 1_000_000, categoria: 'Sueldo', cuentaId: 'banco',
  dia: 5, desde: '2026-07-01', activa: true, ...p,
})
const alquiler = (p: Partial<Recurrente> = {}): Recurrente => ({
  id: 'alq', descripcion: 'Alquiler', monto: 400_000, categoria: 'Vivienda', cuentaId: 'banco',
  dia: 10, desde: '2026-08-01', activa: true, ...p,
})

describe('pendientesDeRecurrentes (sueldo y pagos que se repiten)', () => {
  it('genera un cobro por mes desde "desde" hasta hoy', () => {
    const r = pendientesDeRecurrentes([sueldo()], new Set(), '2026-10-15')
    expect(r.map((x) => x.fecha)).toEqual(['2026-07-05', '2026-08-05', '2026-09-05', '2026-10-05'])
  })

  it('no genera el cobro de este mes si todavía no llegó el día', () => {
    const r = pendientesDeRecurrentes([sueldo()], new Set(), '2026-10-04')
    expect(r.map((x) => x.fecha)).toEqual(['2026-07-05', '2026-08-05', '2026-09-05'])
  })

  it('no repite lo que ya existe', () => {
    const existentes = new Set(['sueldo|2026-07-05', 'sueldo|2026-08-05'])
    const r = pendientesDeRecurrentes([sueldo()], existentes, '2026-10-15')
    expect(r.map((x) => x.fecha)).toEqual(['2026-09-05', '2026-10-05'])
  })

  it('llamarlo de nuevo cuando ya está todo generado no devuelve nada', () => {
    const existentes = new Set(['sueldo|2026-07-05', 'sueldo|2026-08-05', 'sueldo|2026-09-05', 'sueldo|2026-10-05'])
    expect(pendientesDeRecurrentes([sueldo()], existentes, '2026-10-15')).toEqual([])
  })

  it('ignora las plantillas pausadas', () => {
    expect(pendientesDeRecurrentes([sueldo({ activa: false })], new Set(), '2026-10-15')).toEqual([])
  })

  it('subir el sueldo no toca el historial: solo se generan los meses que faltan, con el monto nuevo', () => {
    // Julio a septiembre ya existen con el sueldo viejo; después se edita el monto
    const existentes = new Set(['sueldo|2026-07-05', 'sueldo|2026-08-05', 'sueldo|2026-09-05'])
    const r = pendientesDeRecurrentes([sueldo({ monto: 1_300_000 })], existentes, '2026-10-15')
    expect(r).toHaveLength(1)
    expect(r[0].fecha).toBe('2026-10-05')
    expect(r[0].plantilla.monto).toBe(1_300_000)
  })

  it('maneja varias plantillas a la vez sin mezclarlas', () => {
    const r = pendientesDeRecurrentes([sueldo(), alquiler()], new Set(['sueldo|2026-07-05']), '2026-09-30')
    const porId = (id: string) => r.filter((x) => x.plantilla.id === id).map((x) => x.fecha)
    expect(porId('sueldo')).toEqual(['2026-08-05', '2026-09-05'])
    expect(porId('alq')).toEqual(['2026-08-10', '2026-09-10'])
  })
})

describe('proyectarRecurrentes (cobros futuros para reportes y límites)', () => {
  it('solo proyecta fechas posteriores a hoy', () => {
    const r = proyectarRecurrentes([alquiler()], '2026-10-15')
    expect(r.length).toBeGreaterThan(0)
    expect(r.every((g) => g.fecha > '2026-10-15')).toBe(true)
    expect(r[0].fecha).toBe('2026-11-10')
  })

  it('no proyecta lo que ya ocurrió (eso ya existe como gasto real)', () => {
    const r = proyectarRecurrentes([alquiler()], '2026-10-15')
    expect(r.find((g) => g.fecha === '2026-10-10')).toBeUndefined()
  })

  it('proyecta unos 12 meses hacia adelante', () => {
    const r = proyectarRecurrentes([alquiler()], '2026-10-15')
    expect(r.length).toBeGreaterThanOrEqual(12)
    expect(r.length).toBeLessThanOrEqual(13)
  })

  it('ignora las pausadas y marca los ids como proyectados', () => {
    expect(proyectarRecurrentes([alquiler({ activa: false })], '2026-10-15')).toEqual([])
    expect(proyectarRecurrentes([alquiler()], '2026-10-15')[0].id.startsWith('proyectado-')).toBe(true)
  })
})
