import { afterEach, describe, expect, it } from 'vitest'
import { aNumero, formatearMontoInput, montoParaCampo, moneda, ocultarMontos, formatearFecha } from '../shared/format'
import { celda } from '../shared/exportar'
import { nuevoId } from '../shared/id'
import { vi } from 'vitest'

describe('aNumero (lo que escribe la persona)', () => {
  it('entiende el formato argentino', () => {
    expect(aNumero('1500,50')).toBe(1500.5)
    expect(aNumero('1.500,50')).toBe(1500.5)
    expect(aNumero('1.234.567,89')).toBe(1234567.89)
  })
  it('un punto con 3 dígitos es separador de miles', () => {
    expect(aNumero('1.500')).toBe(1500)
    expect(aNumero('12.345.678')).toBe(12345678)
  })
  it('un punto con 1 o 2 decimales es decimal', () => {
    expect(aNumero('1500.5')).toBe(1500.5)
    expect(aNumero('12.5')).toBe(12.5)
  })
  it('ignora el signo $ y los espacios', () => {
    expect(aNumero('$1.500')).toBe(1500)
    expect(aNumero(' 2 500 ')).toBe(2500)
  })
  it('devuelve NaN con texto que no es un número', () => {
    expect(Number.isNaN(aNumero('abc'))).toBe(true)
    expect(Number.isNaN(aNumero(''))).toBe(false) // vacío es 0; el formulario lo rechaza por separado
  })
})

describe('formatearMontoInput (mientras se escribe)', () => {
  it('agrega puntos de miles', () => {
    expect(formatearMontoInput('1500000')).toBe('1.500.000')
  })
  it('conserva los decimales con coma, máximo 2', () => {
    expect(formatearMontoInput('1500000,5')).toBe('1.500.000,5')
    expect(formatearMontoInput('1,239')).toBe('1,23')
  })
  it('saca letras y ceros a la izquierda', () => {
    expect(formatearMontoInput('abc12')).toBe('12')
    expect(formatearMontoInput('0012')).toBe('12')
  })
  it('un punto con 1-2 decimales pegado de otra planilla se toma como decimal', () => {
    expect(formatearMontoInput('12.5')).toBe('12,5')
  })
  it('el signo menos solo se permite si se pide', () => {
    expect(formatearMontoInput('-500')).toBe('500')
    expect(formatearMontoInput('-500', true)).toBe('-500')
  })
  it('montoParaCampo prepara un número para editarlo', () => {
    expect(montoParaCampo(12345.5)).toBe('12.345,5')
    expect(montoParaCampo(1000)).toBe('1.000')
  })
})

describe('moneda y "Ocultar montos"', () => {
  afterEach(() => ocultarMontos(false))
  it('da formato de pesos argentinos', () => {
    expect(moneda.format(1500.5)).toMatch(/1\.500,50/)
  })
  it('no muestra ",00" cuando el importe es entero', () => {
    expect(moneda.format(1500)).toMatch(/^\$\s?1\.500$/)
    expect(moneda.format(0)).toMatch(/^\$\s?0$/)
    expect(moneda.format(-2500)).toMatch(/2\.500$/)
    expect(moneda.format(1499.999)).toMatch(/^\$\s?1\.500$/)
  })
  it('con "Ocultar montos" no muestra ningún importe', () => {
    ocultarMontos(true)
    expect(moneda.format(1_000_000)).toBe('$ ••••')
    ocultarMontos(false)
    expect(moneda.format(1_000_000)).not.toBe('$ ••••')
  })
})

describe('formatearFecha', () => {
  it('pasa de AAAA-MM-DD a DD/MM/AAAA', () => {
    expect(formatearFecha('2026-10-11')).toBe('11/10/2026')
  })
})

describe('exportar a Excel (celda de CSV)', () => {
  it('los números usan coma decimal', () => {
    expect(celda(1500.5)).toBe('1500,5')
  })
  it('el texto va entre comillas y las comillas internas se escapan', () => {
    expect(celda('Pan "artesanal"')).toBe('"Pan ""artesanal"""')
  })
  it('un texto que empieza con = + - @ no se ejecuta como fórmula', () => {
    expect(celda('=SUMA(A1:A9)')).toBe(`"'=SUMA(A1:A9)"`)
    expect(celda('+54 11')).toBe(`"'+54 11"`)
    expect(celda('-cmd')).toBe(`"'-cmd"`)
    expect(celda('@usuario')).toBe(`"'@usuario"`)
  })
  it('el texto normal queda igual', () => {
    expect(celda('Supermercado')).toBe('"Supermercado"')
  })
})

describe('nuevoId (funciona también sin crypto.randomUUID, como en http://IP)', () => {
  const uuid4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
  it('con crypto.randomUUID genera ids válidos', () => {
    expect(nuevoId()).toMatch(uuid4)
  })
  it('sin crypto genera ids válidos y distintos', () => {
    vi.stubGlobal('crypto', undefined)
    const ids = new Set(Array.from({ length: 500 }, () => nuevoId()))
    vi.unstubAllGlobals()
    expect(ids.size).toBe(500)
    for (const id of ids) expect(id).toMatch(uuid4)
  })
  it('con crypto pero sin randomUUID también funciona', () => {
    vi.stubGlobal('crypto', { getRandomValues: (a: Uint8Array) => a.fill(7) })
    const id = nuevoId()
    vi.unstubAllGlobals()
    expect(id).toMatch(uuid4)
  })
})
