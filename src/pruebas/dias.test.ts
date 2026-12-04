import { describe, expect, it } from 'vitest'
import { agruparPorDia, diasEntre, fechaCorta, tituloDia } from '../shared/dias'

describe('tituloDia', () => {
  it('da el día de la semana y la fecha exacta', () => {
    expect(tituloDia('2026-10-15', '2026-10-30')).toBe('Jueves 15 de octubre')
  })
  it('agrega hoy y mañana como ayuda, pero nunca "ayer"', () => {
    expect(tituloDia('2026-10-16', '2026-10-16')).toBe('Viernes 16 de octubre · hoy')
    expect(tituloDia('2026-10-15', '2026-10-16')).toBe('Jueves 15 de octubre')
    expect(tituloDia('2026-10-17', '2026-10-16')).toBe('Sábado 17 de octubre · mañana')
  })
  it('incluye el año cuando se pide', () => {
    expect(tituloDia('2025-12-31', '2026-10-16', true)).toBe('Miércoles 31 de diciembre de 2025')
  })
  it('el día anterior muestra solo la fecha, también al cambiar de mes y de año', () => {
    expect(tituloDia('2026-09-30', '2026-10-01')).toBe('Miércoles 30 de septiembre')
    expect(tituloDia('2025-12-31', '2026-01-01', true)).toBe('Miércoles 31 de diciembre de 2025')
  })
})

describe('fechaCorta', () => {
  it('muestra día abreviado y dd/mm', () => {
    expect(fechaCorta('2026-10-15')).toBe('jue 15/10')
    expect(fechaCorta('2026-01-05')).toBe('lun 05/01')
  })
})

describe('diasEntre', () => {
  it('cuenta días aunque haya cambio de horario', () => {
    expect(diasEntre('2026-03-01', '2026-04-01')).toBe(31)
    expect(diasEntre('2026-10-16', '2026-10-15')).toBe(-1)
  })
})

describe('agruparPorDia', () => {
  it('junta los consecutivos con la misma fecha y respeta el orden', () => {
    const g = agruparPorDia([
      { fecha: '2026-10-16', id: 1 },
      { fecha: '2026-10-16', id: 2 },
      { fecha: '2026-10-14', id: 3 },
    ])
    expect(g.map((x) => [x.fecha, x.items.length])).toEqual([['2026-10-16', 2], ['2026-10-14', 1]])
  })
  it('lista vacía', () => {
    expect(agruparPorDia([])).toEqual([])
  })
})
