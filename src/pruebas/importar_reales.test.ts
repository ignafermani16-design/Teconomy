// Formatos tomados de resúmenes reales de bancos argentinos (estructura copiada de proyectos abiertos
// que leen extractos; todos los datos son inventados).
import { describe, expect, it } from 'vitest'
import { armarMovimientos, detectarColumnas, leerFecha, opcionesSugeridas, renglonesAFilas, type Filas } from '../core/importar'
import { leerCsv } from '../core/lectores'

const HOY = '2026-12-04'
const VACIO = { gastos: [], ingresos: [] }
const r = (texto: string, y: number) => ({ texto, y })

function leer(filas: Filas, nombre = '') {
  const lectura = detectarColumnas(filas, HOY, nombre)
  const res = armarMovimientos(filas, lectura, opcionesSugeridas(filas, lectura), HOY, VACIO)
  const elegidos = res.movimientos.filter((m) => m.incluir)
  const suma = (t: 'gasto' | 'ingreso') => Math.round(elegidos.filter((m) => m.tipo === t).reduce((a, m) => a + m.monto, 0) * 100) / 100
  return { lectura, res, elegidos, gastos: suma('gasto'), ingresos: suma('ingreso') }
}

describe('fechas de resúmenes de tarjeta', () => {
  it('Prisma escribe año, mes y día: "26 Setiem 05"', () => {
    expect(leerFecha('26 Setiem 05', HOY)).toBe('2026-09-05')
    expect(leerFecha('26 Junio 10', HOY)).toBe('2026-06-10')
    expect(leerFecha('25 Diciem 31', HOY)).toBe('2025-12-31')
  })
  it('el formato común sigue igual', () => {
    expect(leerFecha('24 Sep 26', HOY)).toBe('2026-09-24')
    expect(leerFecha('28 oct 2023', HOY)).toBe('2023-10-28')
    expect(leerFecha('27 AGO', HOY)).toBe('2026-08-27')
  })
})

describe('resumen de tarjeta en PDF', () => {
  const tarjeta = [
    'Banco Galicia - VISA',
    'CIERRE ACTUAL 24 Sep 26     VENCIMIENTO ACTUAL 06 Oct 26',
    'PAGO MINIMO $ 41.000,00',
    'FECHA   COMPROBANTE   DETALLE DE TRANSACCION   PESOS   DOLARES',
    '26 Agosto 27   SALDO ANTERIOR   210.000,00   15,00',
    '26 Setiem 05   SU PAGO EN PESOS   -210.000,00',
    '26 Setiem 05   SU PAGO EN USD   -15,00',
    '26 Agosto 28   104521*   COTO SUC 123   45.300,50',
    '26 Setiem 02   104558*   FRAVEGA ONLINE C.03/12   50.000,00',
    '26 Setiem 05   104595*   YPF SERVICLUB 0042   38.250,00',
    '26 Setiem 11   104632*   NETFLIX.COM USD 9,99   9,99',
    '26 Setiem 20   104743*   DEVOLUCION FARMACITY 221   -2.000,00',
    '26 Setiem 24   IMPUESTO DE SELLOS   1.450,30',
    'TOTAL CONSUMOS DE MARTINA SOSA   134.000,80   9,99',
    'SALDO ACTUAL   134.000,80   9,99',
  ]

  it('los consumos son gastos, el pago queda sin marcar y los dólares aparte', () => {
    const { lectura, res, elegidos, gastos, ingresos } = leer(renglonesAFilas(tarjeta), 'resumen.pdf')
    expect(lectura.esTarjeta).toBe(true)
    expect(elegidos.map((m) => [m.fecha, m.descripcion, m.tipo, m.monto])).toEqual([
      ['2026-08-28', 'COTO SUC 123', 'gasto', 45300.5],
      ['2026-09-02', 'FRAVEGA ONLINE (cuota 3 de 12)', 'gasto', 50000],
      ['2026-09-05', 'YPF SERVICLUB 0042', 'gasto', 38250],
      ['2026-09-20', 'DEVOLUCION FARMACITY 221', 'ingreso', 2000],
      ['2026-09-24', 'IMPUESTO DE SELLOS', 'gasto', 1450.3],
    ])
    expect(gastos).toBe(135000.8)
    expect(ingresos).toBe(2000)
    expect(res.movimientos.find((m) => m.descripcion === 'SU PAGO EN PESOS')!.incluir).toBe(false)
    expect(res.otraMoneda?.monedas).toEqual(['USD'])
  })

  it('reconoce las cuotas escritas de otras formas', () => {
    const filas = renglonesAFilas([
      'PAGO MINIMO $ 18.800,00',
      'LIMITE DE COMPRA $ 1.800.000,00',
      '14/04/26   104521*   GARBARINO SA CUOTA 06 DE 06   22.000,00',
      '30/07/26   104522*   MUSIMUNDO PALERMO CUOTA 3/6   31.666,67',
      '05/09/26   SU PAGO EN PESOS   -98.500,00',
    ])
    expect(leer(filas).elegidos.map((m) => m.descripcion)).toEqual(['GARBARINO SA (cuota 6 de 6)', 'MUSIMUNDO PALERMO (cuota 3 de 6)'])
  })
})

describe('extractos de cuenta en PDF', () => {
  it('fecha solo en el primer movimiento del día y detalle en varias líneas', () => {
    const filas = renglonesAFilas([
      r('Fecha   Descripción   Origen   Crédito   Débito   Saldo', 0),
      r('SALDO ANTERIOR   150.000,00', 16),
      r('01/09/26   TRANSFERENCIA RECIBIDA   Web   25.000,50   175.000,50', 28),
      r('DE PEREZ JUAN', 40),
      r('02/09/26   PAGO SERVICIOS ELECTRICIDAD   Web   12.345,67   162.654,83', 52),
      r('COMISION MANTENIMIENTO CUENTA   Web   1.500,00   161.154,83', 64),
      r('05/09/26   DEPOSITO EN EFECTIVO   Web   100.000,00   261.154,83', 76),
      r('SUCURSAL 123', 88),
      r('CAJA 4', 100),
      r('10/09/26   IMP. LEY 25413 DEBITO   Web   74,07   261.080,76', 112),
      r('Los depósitos en pesos están garantizados hasta $ 25.000.000.', 800),
    ])
    const { elegidos, gastos, ingresos } = leer(filas)
    expect(elegidos.map((m) => [m.fecha, m.descripcion])).toEqual([
      ['2026-09-01', 'TRANSFERENCIA RECIBIDA DE PEREZ JUAN'],
      ['2026-09-02', 'PAGO SERVICIOS ELECTRICIDAD'],
      ['2026-09-02', 'COMISION MANTENIMIENTO CUENTA'],
      ['2026-09-05', 'DEPOSITO EN EFECTIVO SUCURSAL 123 CAJA 4'],
      ['2026-09-10', 'IMP. LEY 25413 DEBITO'],
    ])
    expect(gastos).toBe(13919.74)
    expect(ingresos).toBe(125000.5)
  })

  it('del más nuevo al más viejo, con el saldo anterior al final', () => {
    const filas = renglonesAFilas([
      'Fecha   Descripción   Crédito   Débito   Saldo',
      'SALDO FINAL   1.287.624,86',
      '30/09/26   INTERESES   0,99   1.287.624,86',
      '20/09/26   ACREDITACION HABERES   1.300.000,00   1.287.623,87',
      '15/09/26   TRANSFERENCIA A TERCEROS   12.376,13   -12.376,13',
      'SALDO ANTERIOR   0,00',
    ])
    const { elegidos } = leer(filas)
    expect(elegidos.map((m) => [m.descripcion, m.tipo])).toEqual([
      ['INTERESES', 'ingreso'],
      ['ACREDITACION HABERES', 'ingreso'],
      ['TRANSFERENCIA A TERCEROS', 'gasto'],
    ])
  })

  it('un movimiento que empieza con TOTAL o SALDO no es un renglón de totales', () => {
    const filas = renglonesAFilas([
      'Fecha   Descripción   Crédito   Débito   Saldo',
      'SALDO ANTERIOR   500,00',
      '02/09/26   SALDO DEUDOR INTERESES   10,00   490,00',
      '03/09/26   TOTAL DISTRIBUIDORA SA PAGO   90,00   400,00',
      '04/09/26   SALDO A FAVOR AFIP   100,00   500,00',
      'TOTAL DEBITOS   100,00',
    ])
    const { elegidos, gastos, ingresos } = leer(filas)
    expect(elegidos).toHaveLength(3)
    expect(gastos).toBe(100)
    expect(ingresos).toBe(100)
  })
})

describe('extractos de cuenta en CSV', () => {
  const ENC =
    '"Fecha";"Descripción";"Origen";"Débitos";"Créditos";"Grupo de Conceptos";"Concepto";"Número de Terminal";"Observaciones Cliente";"Número de Comprobante";"Leyendas Adicionales1";"Leyendas Adicionales2";"Leyendas Adicionales3";"Leyendas Adicionales4";"Tipo de Movimiento";"Saldo"'

  it('Galicia: lo que está "Pendiente" en el banco no se importa', () => {
    const csv = [
      ENC,
      '"24/11/2026";"Trf Inmed Proveed";"";"1000,00";"0";"";"";"";"";"555";"";"";"";"";"Imputado";"9000,00";',
      '"20/11/2026";"Echeq Galicia Nro:     437";"";"5000,00";"0";"";"";"";"";"437";"";"";"";"";"Pendiente";"4000,00";',
    ].join('\n')
    const { res, elegidos } = leer(leerCsv(csv))
    expect(elegidos.map((m) => [m.descripcion, m.monto])).toEqual([['Trf Inmed Proveed', 1000]])
    expect(res.fallidas).toBe(1)
  })

  it('Santander: dos bloques con títulos en el medio y débitos entre paréntesis', () => {
    const csv = [
      'Movimientos del Día',
      'Caja de Ahorro en Pesos Nro. 000-000000/0',
      'Fecha;Suc. Origen;Desc. Sucursal;Cod. Operativo;Referencia;Concepto;Importe Pesos;Saldo Pesos;',
      '05/10/2026;0000;Casa Central;2393;000111;Transferencia recibida Juan Perez ;1.100.000,00;0,00',
      'Saldo al 05/10/2026 1.160.665,53',
      '',
      'Últimos Movimientos',
      'Caja de Ahorro en Pesos Nro. 000-000000/0',
      'Fecha;Suc. Origen;Desc. Sucursal;Cod. Operativo;Referencia;Concepto;Importe Pesos;Saldo Pesos;',
      '29/09/2026;0332;San Lorenzo;4633;000000124;Impuesto Ley 25.413 Debito 0,6% ;(427,80);60.665,53',
      '29/09/2026;0332;San Lorenzo;3253;000000123;Compra Coto ;(1.725,00);61.093,33',
    ].join('\r\n')
    const { lectura, elegidos, gastos, ingresos } = leer(leerCsv(csv))
    expect(lectura.roles.indexOf('descripcion')).toBe(5) // "Concepto", no "Referencia"
    expect(lectura.roles[7]).toBe('saldo') // "Saldo Pesos" no es el importe
    expect(elegidos).toHaveLength(3)
    expect(gastos).toBe(2152.8)
    expect(ingresos).toBe(1100000)
  })

  it('Credicoop: punto como separador decimal', () => {
    const csv = [
      'Fecha,Concepto,Nro.Cpbte.,Débito,Crédito,Saldo,Cód.',
      '30/09/2026,Reg. de Recaudacion SIRCREB-Convenio,0,11792.76,0.00,500000.00,SCECO',
      '30/09/2026,Transf. Interbanking - Ord.:CLIENTE EJEMPLO SA,123456,0.00,250000.70,511792.76,00974',
    ].join('\r\n')
    const { gastos, ingresos } = leer(leerCsv(csv))
    expect(gastos).toBe(11792.76)
    expect(ingresos).toBe(250000.7)
  })
})
