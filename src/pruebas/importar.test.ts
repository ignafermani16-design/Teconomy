import { describe, expect, it } from 'vitest'
import {
  aprenderCategorias,
  armarMovimientos,
  detectarColumnas,
  leerFecha,
  leerMonto,
  renglonesAFilas,
  sugerirCategoria,
  type Filas,
  type Opciones,
} from '../core/importar'

const HOY = '2026-12-04'
const OPC: Opciones = { sinSigno: 'gasto', invertir: false }
const VACIO = { gastos: [], ingresos: [] }

describe('leerFecha', () => {
  it('entiende los formatos argentinos y estándar', () => {
    expect(leerFecha('04/12/2026', HOY)).toBe('2026-12-04')
    expect(leerFecha('4-12-26', HOY)).toBe('2026-12-04')
    expect(leerFecha('2026-12-04T10:30:00.000-03:00', HOY)).toBe('2026-12-04')
    expect(leerFecha('04 dic 2026', HOY)).toBe('2026-12-04')
    expect(leerFecha('4-Dic-2026', HOY)).toBe('2026-12-04')
    expect(leerFecha(46360, HOY)).toBe('2026-12-04') // número de serie de Excel
    expect(leerFecha(new Date(2026, 11, 4), HOY)).toBe('2026-12-04')
  })
  it('sin año usa el año actual, o el anterior si quedaría en el futuro', () => {
    expect(leerFecha('03/12', HOY)).toBe('2026-12-03')
    expect(leerFecha('20/12', HOY)).toBe('2025-12-20')
  })
  it('rechaza lo que no es fecha', () => {
    expect(leerFecha('31/02/2026', HOY)).toBeNull()
    expect(leerFecha('Supermercado', HOY)).toBeNull()
    expect(leerFecha('1.234,50', HOY)).toBeNull()
    expect(leerFecha(150, HOY)).toBeNull()
  })
})

describe('leerMonto', () => {
  it('formato argentino y otros', () => {
    expect(leerMonto('$ 1.234,56')).toBe(1234.56)
    expect(leerMonto('-18.500,00')).toBe(-18500)
    expect(leerMonto('1,234.56')).toBe(1234.56)
    expect(leerMonto('(500,00)')).toBe(-500)
    expect(leerMonto('500-')).toBe(-500)
    expect(leerMonto('1.234')).toBe(1234)
    expect(leerMonto('12,5')).toBe(12.5)
    expect(leerMonto('$-2.500')).toBe(-2500)
    expect(leerMonto(-99.9)).toBe(-99.9)
    expect(leerMonto('ARS 10.000,00')).toBe(10000)
  })
  it('no confunde texto con montos', () => {
    expect(leerMonto('Coto')).toBeNull()
    expect(leerMonto('')).toBeNull()
    expect(leerMonto('04/12/2026')).toBeNull()
  })
})

describe('detectarColumnas', () => {
  it('encuentra el encabezado aunque arriba haya datos del banco', () => {
    const filas: Filas = [
      ['Banco Ejemplo S.A.'],
      ['Cuenta: CA $ 123-456/7', '', ''],
      [],
      ['Fecha', 'Concepto', 'Débito', 'Crédito', 'Saldo'],
      ['01/12/2026', 'Saldo anterior', '', '', '100.000,00'],
      ['02/12/2026', 'COMPRA COTO', '18.500,00', '', '81.500,00'],
      ['03/12/2026', 'ACREDITACION HABERES', '', '650.000,00', '731.500,00'],
    ]
    const l = detectarColumnas(filas, HOY)
    expect(l.filaEncabezado).toBe(3)
    expect(l.roles).toEqual(['fecha', 'descripcion', 'debito', 'credito', 'saldo'])
    expect(l.seguro).toBe(true)
  })

  it('reconoce el reporte de Mercado Pago (en inglés y en mayúsculas)', () => {
    const filas: Filas = [
      ['RELEASE_DATE', 'TRANSACTION_TYPE', 'REFERENCE_ID', 'TRANSACTION_NET_AMOUNT', 'PARTIAL_BALANCE'],
      ['02-12-2026', 'Pago Netflix', '123456789', '-9500.00', '45800.00'],
      ['03-12-2026', 'Transferencia recibida Juan', '123456790', '20000.00', '65800.00'],
    ]
    const l = detectarColumnas(filas, HOY)
    expect(l.roles[0]).toBe('fecha')
    expect(l.roles[1]).toBe('descripcion')
    expect(l.roles[3]).toBe('monto')
    expect(l.roles[4]).toBe('saldo')
  })

  it('sin encabezados, se guía por el contenido', () => {
    const filas: Filas = [
      ['02/12/2026', 'Supermercado Dia', '-5.000,00', '95.000,00'],
      ['03/12/2026', 'Farmacity', '-3.200,00', '91.800,00'],
      ['03/12/2026', 'Transferencia recibida', '10.000,00', '101.800,00'],
    ]
    const l = detectarColumnas(filas, HOY)
    expect(l.filaEncabezado).toBe(-1)
    expect(l.roles).toEqual(['fecha', 'descripcion', 'monto', 'saldo'])
    expect(l.seguro).toBe(false) // pide confirmar
  })
})

describe('armarMovimientos', () => {
  it('banco con débito y crédito: tipo, monto y categoría', () => {
    const filas: Filas = [
      ['Fecha', 'Concepto', 'Débito', 'Crédito', 'Saldo'],
      ['01/12/2026', 'Saldo anterior', '', '', '100.000,00'],
      ['02/12/2026', 'COMPRA COTO SUC 12', '18.500,00', '', '81.500,00'],
      ['03/12/2026', 'ACREDITACION HABERES', '', '650.000,00', '731.500,00'],
      ['', 'Total', '18.500,00', '650.000,00', ''],
    ]
    const r = armarMovimientos(filas, detectarColumnas(filas, HOY), OPC, HOY, VACIO)
    expect(r.movimientos).toHaveLength(2)
    expect(r.movimientos[0]).toMatchObject({ fecha: '2026-12-02', monto: 18500, tipo: 'gasto', categoria: 'Alimentos', incluir: true })
    expect(r.movimientos[1]).toMatchObject({ monto: 650000, tipo: 'ingreso', categoria: 'Sueldo' })
    expect(r.descartadas).toBe(2) // saldo anterior y total
  })

  it('montos todos positivos con saldo: el saldo dice si entró o salió', () => {
    const filas: Filas = [
      ['Fecha', 'Descripción', 'Importe', 'Saldo'],
      ['01/12/2026', 'Saldo inicial', '', '10.000,00'],
      ['02/12/2026', 'SUBE', '1.000,00', '9.000,00'],
      ['03/12/2026', 'Reintegro', '500,00', '9.500,00'],
    ]
    const r = armarMovimientos(filas, detectarColumnas(filas, HOY), OPC, HOY, VACIO)
    expect(r.movimientos.map((m) => m.tipo)).toEqual(['gasto', 'ingreso'])
    expect(r.movimientos[0].categoria).toBe('Transporte')
  })

  it('resumen de tarjeta (todo positivo, sin saldo): todo gasto, y se puede invertir', () => {
    const filas: Filas = [
      ['Fecha', 'Comercio', 'Importe'],
      ['28/11/2026', 'NETFLIX.COM', '9.500,00'],
      ['30/11/2026', 'YPF ESTACION', '45.000,00'],
    ]
    const l = detectarColumnas(filas, HOY)
    const r = armarMovimientos(filas, l, OPC, HOY, VACIO)
    expect(r.movimientos.every((m) => m.tipo === 'gasto')).toBe(true)
    expect(r.movimientos.map((m) => m.categoria)).toEqual(['Ocio', 'Transporte'])
    const inv = armarMovimientos(filas, l, { ...OPC, invertir: true }, HOY, VACIO)
    expect(inv.movimientos.every((m) => m.tipo === 'ingreso')).toBe(true)
  })

  it('marca los repetidos y no los incluye', () => {
    const filas: Filas = [
      ['Fecha', 'Detalle', 'Monto'],
      ['02/12/2026', 'Coto', '-18.500'],
      ['03/12/2026', 'Farmacia', '-3.000'],
    ]
    const r = armarMovimientos(filas, detectarColumnas(filas, HOY), OPC, HOY, {
      gastos: [{ fecha: '2026-12-02', monto: 18500 }],
      ingresos: [],
    })
    expect(r.movimientos[0]).toMatchObject({ repetido: true, incluir: false })
    expect(r.movimientos[1]).toMatchObject({ repetido: false, incluir: true, categoria: 'Salud' })
  })

  it('no incluye por defecto movimientos con fecha futura', () => {
    const filas: Filas = [
      ['Fecha', 'Detalle', 'Monto'],
      ['10/01/2027', 'Cuota 2/3', '-1.000'],
    ]
    const r = armarMovimientos(filas, detectarColumnas(filas, HOY), OPC, HOY, VACIO)
    expect(r.movimientos[0].incluir).toBe(false)
  })
})

describe('categorías', () => {
  it('aprende de lo que la persona ya anotó', () => {
    const ap = aprenderCategorias([{ descripcion: 'Verdulería Don José', categoria: 'Alimentos' }, { descripcion: 'Gimnasio barrio', categoria: 'Salud' }], [])
    expect(sugerirCategoria('VERDULERIA DON JOSE', 'gasto', ap)).toBe('Alimentos')
    expect(sugerirCategoria('GIMNASIO BARRIO', 'gasto', ap)).toBe('Salud') // lo propio gana a la lista general
    expect(sugerirCategoria('Algo raro', 'gasto', ap)).toBe('Otros')
  })
  it('ingresos', () => {
    expect(sugerirCategoria('Intereses plazo fijo', 'ingreso')).toBe('Inversiones')
    expect(sugerirCategoria('Pago de haberes', 'ingreso')).toBe('Sueldo')
  })
})

describe('renglonesAFilas (PDF y fotos)', () => {
  it('separa fecha, descripción, monto y saldo de cada renglón', () => {
    const filas = renglonesAFilas([
      'BANCO EJEMPLO - Resumen de cuenta',
      '02/12/2026 COMPRA COTO SUC 12   18.500,00   81.500,00',
      '03/12 ACREDITACION HABERES 650.000,00 731.500,00',
      '04/12/26 SUBE CARGA 2.000,00',
      'Página 1 de 2',
    ])
    expect(filas.slice(1)).toEqual([
      ['02/12/2026', 'COMPRA COTO SUC 12', '18.500,00', '81.500,00'],
      ['03/12', 'ACREDITACION HABERES', '650.000,00', '731.500,00'],
      ['04/12/26', 'SUBE CARGA', '2.000,00', ''],
    ])
    const l = detectarColumnas(filas, HOY)
    expect(l.roles).toEqual(['fecha', 'descripcion', 'monto', 'saldo'])
  })
})

describe('lectores de texto', async () => {
  const { leerCsv, leerOfx } = await import('../core/lectores')
  it('CSV con punto y coma, comillas y saltos de línea de Windows', () => {
    const f = leerCsv('﻿Fecha;Detalle;Monto\r\n02/12/2026;"Coto; sucursal 12";-18.500,00\r\n')
    expect(f).toEqual([
      ['Fecha', 'Detalle', 'Monto'],
      ['02/12/2026', 'Coto; sucursal 12', '-18.500,00'],
    ])
  })
  it('OFX', () => {
    const f = leerOfx('<OFX><STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261202120000<TRNAMT>-18500.00<NAME>COTO</STMTTRN></OFX>')
    expect(f[1]).toEqual(['2026-12-02', 'COTO', '-18500.00'])
  })
})

describe('PDF con descripciones en varias líneas (estilo Mercado Pago)', () => {
  it('pega cada línea suelta al movimiento más cercano y saca los números de operación', () => {
    const r = (texto: string, y: number) => ({ texto, y })
    const filas = renglonesAFilas([
      r('Fecha   Descripción   ID de la operación   Valor   Saldo', 0),
      r('01-04-2026   Rendimientos   1741825713760   $ 4,59   $ 7.960,70', 30),
      r('Transferencia enviada Ana', 52),
      r('02-04-2026   152954170862   $ -1.500,00   $ 6.460,70', 60),
      r('Pérez Gómez', 68),
      r('Transferencia recibida Juan', 92),
      r('02-04-2026   153074235222   $ 20.000,00   $ 26.460,70', 100),
      r('Carlos López', 108),
      r('14-04-2026   Pago Microsoft   154800365436   $ -903,18   $ 25.557,52', 130),
      r('2/4', 160),
    ])
    expect(filas.slice(1)).toEqual([
      ['01-04-2026', 'Rendimientos', '4,59', '7.960,70'],
      ['02-04-2026', 'Transferencia enviada Ana Pérez Gómez', '-1.500,00', '6.460,70'],
      ['02-04-2026', 'Transferencia recibida Juan Carlos López', '20.000,00', '26.460,70'],
      ['14-04-2026', 'Pago Microsoft', '-903,18', '25.557,52'],
    ])
    const mov = armarMovimientos(filas, detectarColumnas(filas, HOY), OPC, HOY, VACIO).movimientos
    expect(mov.map((m) => [m.tipo, m.monto, m.categoria])).toEqual([
      ['ingreso', 4.59, 'Inversiones'],
      ['gasto', 1500, 'Otros'],
      ['ingreso', 20000, 'Otros'],
      ['gasto', 903.18, 'Servicios'],
    ])
  })
})
