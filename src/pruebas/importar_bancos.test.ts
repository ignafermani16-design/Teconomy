// Simulaciones de los archivos que exportan los bancos y billeteras más usados en Argentina.
// Los datos son inventados; lo que se imita es la forma de cada archivo (columnas, formatos de
// fecha y monto, filas de títulos y totales, varias monedas, estados, resúmenes de tarjeta…).
import { describe, expect, it } from 'vitest'
import { armarMovimientos, detectarColumnas, opcionesSugeridas, renglonesAFilas, type Filas } from '../core/importar'
import { leerCsv } from '../core/lectores'

const HOY = '2026-12-04'
const VACIO = { gastos: [], ingresos: [] }

function leer(filas: Filas, nombre = '') {
  const lectura = detectarColumnas(filas, HOY, nombre)
  const opc = opcionesSugeridas(filas, lectura)
  const r = armarMovimientos(filas, lectura, opc, HOY, VACIO)
  const elegidos = r.movimientos.filter((m) => m.incluir)
  const suma = (t: 'gasto' | 'ingreso') => Math.round(elegidos.filter((m) => m.tipo === t).reduce((a, m) => a + m.monto, 0) * 100) / 100
  return { lectura, r, elegidos, gastos: suma('gasto'), ingresos: suma('ingreso') }
}

describe('bancos', () => {
  it('Galicia (CSV con débitos, créditos y muchas columnas extra)', () => {
    const csv = [
      'Fecha;Descripción;Origen;Débitos;Créditos;Grupo de Conceptos;Concepto;Número de Terminal;Observaciones Cliente;Número de Comprobante;Leyendas Adicionales1;Leyendas Adicionales2;Tipo de Movimiento;Saldo',
      '02/11/2026;COMPRA DEBITO;;"18.500,00";"0,00";COMPRAS;COTO CICSA;0045;;00012345;COTO SUC 45;;Débito;"81.500,00"',
      '03/11/2026;TRANSFERENCIA DE TERCEROS;;"0,00";"650.000,00";TRANSFERENCIAS;HABERES;;;00012346;EMPRESA SA;;Crédito;"731.500,00"',
      '05/11/2026;PAGO DE SERVICIOS;;"32.000,00";"0,00";SERVICIOS;EDENOR;;;00012347;;;Débito;"699.500,00"',
    ].join('\n')
    const { r, gastos, ingresos } = leer(leerCsv(csv))
    expect(r.movimientos).toHaveLength(3)
    expect(gastos).toBe(50500)
    expect(ingresos).toBe(650000)
  })

  it('Santander (Excel con logo arriba y una sola columna de importe con signo)', () => {
    const filas: Filas = [
      ['Santander'],
      ['Consulta de movimientos - Cuenta Única'],
      ['Desde: 01/11/2026', 'Hasta: 30/11/2026'],
      [],
      ['Fecha', 'Sucursal origen', 'Descripción', 'Referencia', 'Importe', 'Saldo'],
      ['02/11/2026', '000', 'Compra con tarjeta de débito Carrefour', '1234567', '-15.250,00', '84.750,00'],
      ['04/11/2026', '000', 'Pago de haberes', '1234568', '700.000,00', '784.750,00'],
      ['06/11/2026', '000', 'Débito automático Personal', '1234569', '-12.999,00', '771.751,00'],
    ]
    const { r, gastos, ingresos } = leer(filas)
    expect(r.movimientos).toHaveLength(3)
    expect(gastos).toBe(28249)
    expect(ingresos).toBe(700000)
    expect(r.movimientos.map((m) => m.categoria)).toEqual(['Alimentos', 'Sueldo', 'Servicios'])
  })

  it('BBVA (fecha y fecha valor, concepto e importe)', () => {
    const filas: Filas = [
      ['Fecha', 'Fecha valor', 'Concepto', 'Importe', 'Saldo'],
      [new Date(2026, 10, 2), new Date(2026, 10, 3), 'COMPRA DEB EN JUMBO', -22000.5, 178000],
      [new Date(2026, 10, 5), new Date(2026, 10, 5), 'TRANSF RECIBIDA', 50000, 228000],
    ]
    const { r, gastos, ingresos } = leer(filas)
    expect(r.movimientos.map((m) => m.fecha)).toEqual(['2026-11-02', '2026-11-05'])
    expect(gastos).toBe(22000.5)
    expect(ingresos).toBe(50000)
  })

  it('Nación (comprobante numérico corto antes del concepto)', () => {
    const filas: Filas = [
      ['Fecha', 'Comprobante', 'Concepto', 'Importe', 'Saldo'],
      ['02/11/2026', '445566', 'EXTRACCION CAJERO', '-20.000,00', '80.000,00'],
      ['03/11/2026', '445567', 'ACRED. HABERES', '500.000,00', '580.000,00'],
    ]
    const { r, gastos, ingresos } = leer(filas)
    expect(r.movimientos.map((m) => m.descripcion)).toEqual(['EXTRACCION CAJERO', 'ACRED. HABERES'])
    expect(gastos).toBe(20000)
    expect(ingresos).toBe(500000)
  })

  it('Macro (código de causal numérico y fechas dd-mm-aa)', () => {
    const csv = [
      'Fecha,Nro. de Referencia,Causal,Concepto,Importe,Saldo',
      '02-11-26,000111,1234,COMPRA DEBITO MAXICONSUMO,"-9.800,00","90.200,00"',
      '03-11-26,000112,4321,TRANSFERENCIA RECIBIDA,"30.000,00","120.200,00"',
    ].join('\n')
    const { r, gastos, ingresos } = leer(leerCsv(csv))
    expect(r.movimientos).toHaveLength(2)
    expect(gastos).toBe(9800)
    expect(ingresos).toBe(30000)
  })

  it('Brubank (fechas ISO y montos con punto decimal)', () => {
    const csv = [
      'Fecha,Descripción,Monto,Saldo',
      '2026-11-02,Compra en PEDIDOSYA,-7550.90,92449.10',
      '2026-11-03,Transferencia recibida de Juan,15000.00,107449.10',
    ].join('\n')
    const { gastos, ingresos, r } = leer(leerCsv(csv))
    expect(gastos).toBe(7550.9)
    expect(ingresos).toBe(15000)
    expect(r.movimientos[0].categoria).toBe('Alimentos')
  })
})

describe('billeteras', () => {
  it('Ualá (PDF con signo y $ separados: "- $ 500,00" y "+ $ 1.000,00")', () => {
    const filas = renglonesAFilas([
      'Resumen de cuenta - Noviembre 2026',
      'Fecha   Descripción   Monto',
      '02/11/2026   Compra en Starbucks   - $ 4.500,00',
      '03/11/2026   Transferencia recibida   + $ 20.000,00',
      '05/11/2026   Recarga SUBE   - $ 2.000,00',
    ])
    const { r, gastos, ingresos } = leer(filas)
    expect(r.movimientos).toHaveLength(3)
    expect(gastos).toBe(6500)
    expect(ingresos).toBe(20000)
  })

  it('Naranja X cuenta (meses en texto: "02 nov 2026")', () => {
    const filas: Filas = [
      ['Fecha', 'Descripción', 'Monto', 'Saldo'],
      ['02 nov 2026', 'Pago con QR en Kiosco', '-1.200,00', '8.800,00'],
      ['03 nov 2026', 'Rendimientos', '35,20', '8.835,20'],
    ]
    const { gastos, ingresos } = leer(filas)
    expect(gastos).toBe(1200)
    expect(ingresos).toBe(35.2)
  })

  it('Naranja X tarjeta de crédito (consumos positivos, cuotas, pago del resumen y columna en dólares)', () => {
    const filas: Filas = [
      ['Resumen de tarjeta de crédito Naranja X'],
      ['Fecha', 'Comprobante', 'Detalle', 'Cuotas', 'Importe $', 'Importe US$'],
      ['15/10/26', '123456', 'SU PAGO EN PESOS', '', '-150.000,00', ''],
      ['20/10/26', '123457', 'FRAVEGA', '02/06', '25.000,00', ''],
      ['22/10/26', '123458', 'NETFLIX.COM', '', '9.500,00', ''],
      ['25/10/26', '123459', 'STEAM GAMES', '', '', '10,00'],
      ['31/10/26', '', 'IMPUESTO DE SELLOS', '', '350,00', ''],
    ]
    const { lectura, r, gastos, ingresos, elegidos } = leer(filas, 'resumen_naranja_x.xlsx')
    expect(lectura.esTarjeta).toBe(true)
    expect(ingresos).toBe(0) // el pago del resumen no es un ingreso
    expect(gastos).toBe(34850)
    expect(elegidos.map((m) => m.descripcion)).toEqual(['FRAVEGA', 'NETFLIX.COM', 'IMPUESTO DE SELLOS'])
    const pago = r.movimientos.find((m) => m.descripcion === 'SU PAGO EN PESOS')!
    expect(pago.incluir).toBe(false)
    expect(pago.aviso).toMatch(/pago de la tarjeta/i)
  })

  it('Lemon (varias monedas: solo se importan los pesos)', () => {
    const csv = [
      'Fecha,Tipo,Descripción,Moneda,Monto',
      '02/11/2026 10:20,Depósito,Ingreso de pesos,ARS,50000',
      '02/11/2026 10:25,Compra,Compra de USDT,ARS,-30000',
      '02/11/2026 10:25,Compra,Compra de USDT,USDT,25.1',
      '05/11/2026 12:00,Pago con tarjeta,Pago en Mostaza,ARS,-8500',
    ].join('\n')
    const { r, gastos, ingresos } = leer(leerCsv(csv))
    expect(gastos).toBe(38500)
    expect(ingresos).toBe(50000)
    expect(r.otraMoneda).toEqual({ cantidad: 1, monedas: ['USDT'] })
  })

  it('AstroPay (en inglés, todo en dólares y con operaciones fallidas)', () => {
    const csv = [
      'Date,Description,Amount,Currency,Status',
      '2026-11-02 14:00:00,Payment Spotify,-5.99,USD,Completed',
      '2026-11-03 09:00:00,Deposit,100.00,USD,Completed',
      '2026-11-04 10:00:00,Payment Steam,-20.00,USD,Failed',
    ].join('\n')
    const { r, gastos, ingresos } = leer(leerCsv(csv))
    expect(r.movimientos).toHaveLength(2) // la fallida no cuenta
    expect(gastos).toBe(5.99)
    expect(ingresos).toBe(100)
    expect(r.moneda).toBe('USD')
    expect(r.movimientos[0].categoria).toBe('Ocio')
  })

  it('Mercado Pago "Todas las transacciones" (crédito y débito netos en columnas separadas)', () => {
    const csv = [
      'DATE;SOURCE_ID;DESCRIPTION;NET_CREDIT_AMOUNT;NET_DEBIT_AMOUNT;GROSS_AMOUNT;BALANCE_AMOUNT',
      '2026-11-02T10:00:00.000-03:00;111;Transferencia recibida;20000,00;0,00;20000,00;25000,00',
      '2026-11-03T11:00:00.000-03:00;112;Pago en Farmacity;0,00;4500,50;-4500,50;20499,50',
    ].join('\n')
    const { gastos, ingresos, r } = leer(leerCsv(csv))
    expect(gastos).toBe(4500.5)
    expect(ingresos).toBe(20000)
    expect(r.movimientos[1].categoria).toBe('Salud')
  })
})

describe('PDF de banco con débito y crédito en columnas separadas', () => {
  it('sin signo: el saldo anterior y los saldos dicen si entró o salió', () => {
    const filas = renglonesAFilas([
      'Banco Ejemplo - Resumen de Caja de Ahorro',
      'Saldo anterior   100.000,00',
      'Fecha   Descripción   Débito   Crédito   Saldo',
      '02/11/2026   COMPRA COTO   18.500,00   81.500,00',
      '03/11/2026   ACREDITACION HABERES   650.000,00   731.500,00',
      '04/11/2026   DEBITO AUTOMATICO EDENOR   32.000,00   699.500,00',
    ])
    const { gastos, ingresos, r } = leer(filas)
    expect(r.movimientos.map((m) => m.tipo)).toEqual(['gasto', 'ingreso', 'gasto'])
    expect(gastos).toBe(50500)
    expect(ingresos).toBe(650000)
  })
})

describe('limpieza de descripciones en PDF', () => {
  it('saca el comprobante del principio, el signo suelto y escribe la cuota', () => {
    const filas = renglonesAFilas([
      '20/10/26   123457   FRAVEGA   02/06   25.000,00',
      '07/11/2026   Rendimientos   + $ 152,30',
    ])
    expect(filas.slice(1).map((f) => f[1])).toEqual(['FRAVEGA (cuota 2 de 6)', 'Rendimientos'])
    expect(filas[2][2]).toBe('152,30')
  })
})

// Estructuras copiadas de resúmenes reales publicados en internet (con datos inventados)
describe('formatos reales', () => {
  it('Ualá caja de ahorro: "28 oct 2026", "-$510,00" pegado y descripción en la línea de abajo', () => {
    const r = (texto: string, y: number) => ({ texto, y })
    const filas = renglonesAFilas([
      r('Saldo Inicial $510,00', 0),
      r('Movimientos del mes', 10),
      r('Fecha   Descripción   Débitos   Créditos   Saldo', 20),
      r('Saldo Inicial   $510,00', 30),
      r('28 oct 2026   Juana Pérez   -$510,00   $0,00', 50),
      r('Egreso de dinero a tu cuenta de pago', 58),
      r('29 oct 2026   Rendimientos   $3,20   $3,20', 80),
    ])
    const { r: res, gastos, ingresos } = leer(filas)
    expect(res.movimientos.map((m) => m.descripcion)).toEqual(['Juana Pérez Egreso de dinero a tu cuenta de pago', 'Rendimientos'])
    expect(gastos).toBe(510)
    expect(ingresos).toBe(3.2)
  })

  it('tarjeta Naranja X: "Naranja X 518 CHANGOMAS 06/06" y el pago del resumen en positivo', () => {
    const filas = renglonesAFilas([
      '17/06/26 Naranja X 518 CHANGOMAS 06/06 3.999,85',
      '17/06/26 Naranja X 519 CHANGOMAS 06/12 5.833,25',
      '16/09/26 Naranja X 6025 STREETBIKE 03/06 14.602,09',
      'Pago del resumen anterior',
      '07/11/26 PAGO EN PESOS 72.668,81',
    ])
    const { lectura, r: res, gastos, ingresos, elegidos } = leer(filas, 'resumen.pdf')
    expect(lectura.esTarjeta).toBe(true)
    expect(elegidos.map((m) => m.descripcion)).toEqual(['CHANGOMAS (cuota 6 de 6)', 'CHANGOMAS (cuota 6 de 12)', 'STREETBIKE (cuota 3 de 6)'])
    expect(gastos).toBe(24435.19)
    expect(ingresos).toBe(0)
    expect(res.movimientos.find((m) => m.descripcion === 'PAGO EN PESOS')!.incluir).toBe(false)
  })

  it('Santander "Mi resumen de cuenta": pesos y dólares en el mismo PDF', () => {
    const filas = renglonesAFilas([
      'Fecha   Comprobante   Movimiento   Caja de Ahorro en pesos   Cuenta Corriente en pesos   Saldo en cuenta',
      '27/02/26   Saldo Inicial   $ 163.231,82   $ 0,00   $ 163.231,82',
      '01/03/26   192033   Transferencia recibida   $ 50.000,00   $ 213.231,82',
      '03/03/26   192034   Compra con tarjeta de débito Coto   $ -18.000,00   $ 195.231,82',
      'Fecha   Comprobante   Movimiento   Caja de Ahorro en dólares   Saldo en cuenta',
      '27/02/26   Saldo Inicial   U$S 5.867,93   U$S 5.867,93',
      '09/03/26   Pago interes por saldo en cuenta   U$S 0,05   U$S 5.867,98',
    ])
    const { r: res, gastos, ingresos } = leer(filas)
    expect(res.movimientos.map((m) => m.descripcion)).toEqual(['Transferencia recibida', 'Compra con tarjeta de débito Coto'])
    expect(gastos).toBe(18000)
    expect(ingresos).toBe(50000)
    expect(res.otraMoneda).toEqual({ cantidad: 2, monedas: ['USD'] })
  })
})
