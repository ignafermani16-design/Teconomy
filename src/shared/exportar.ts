import { useCuentasStore } from '../features/cuentas/cuentasStore'
import { useGastosStore } from '../features/gastos/gastosStore'
import { useIngresosFijosStore } from '../features/ingresos/ingresosFijosStore'
import { useIngresosStore } from '../features/ingresos/ingresosStore'
import { usePresupuestosStore } from '../features/presupuestos/presupuestosStore'
import { useRecurrentesStore } from '../features/recurrentes/recurrentesStore'
import { useTransferenciasStore } from '../features/transferencias/transferenciasStore'
import { hoyISO } from './fechas'

function descargar(nombre: string, contenido: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }))
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// Texto seguro para Excel: comillas escapadas y sin que un "=" inicial se ejecute como fórmula
export function celda(v: string | number): string {
  if (typeof v === 'number') return String(v).replace('.', ',')
  const t = /^[=+\-@]/.test(v) ? `'${v}` : v
  return `"${t.replace(/"/g, '""')}"`
}

// Planilla para abrir en Excel: ; como separador y coma decimal (formato argentino)
export function descargarCsv() {
  const cuentas = new Map(useCuentasStore.getState().cuentas.map((c) => [c.id, c.nombre]))
  const nombre = (id: string) => cuentas.get(id) ?? ''
  const filas: (string | number)[][] = [['Tipo', 'Fecha', 'Descripción', 'Categoría', 'Cuenta', 'Monto']]
  for (const g of useGastosStore.getState().gastos)
    filas.push(['Gasto', g.fecha, g.descripcion, g.categoria, nombre(g.cuentaId), g.monto])
  for (const i of useIngresosStore.getState().ingresos)
    filas.push(['Ingreso', i.fecha, i.descripcion, i.categoria, nombre(i.cuentaId), i.monto])
  for (const t of useTransferenciasStore.getState().transferencias)
    filas.push(['Transferencia', t.fecha, t.descripcion, '', `${nombre(t.origenId)} → ${nombre(t.destinoId)}`, t.monto])
  const orden = filas.slice(1).sort((a, b) => String(b[1]).localeCompare(String(a[1])))
  const texto = [filas[0], ...orden].map((f) => f.map(celda).join(';')).join('\r\n')
  descargar(`teconomy-movimientos-${hoyISO()}.csv`, '﻿' + texto, 'text/csv;charset=utf-8')
}

// Copia completa de todos los datos (para guardar o llevarse)
export function descargarCopia() {
  const copia = {
    app: 'Teconomy',
    fecha: hoyISO(),
    cuentas: useCuentasStore.getState().cuentas,
    gastos: useGastosStore.getState().gastos,
    ingresos: useIngresosStore.getState().ingresos,
    ingresosFijos: useIngresosFijosStore.getState().fijos,
    transferencias: useTransferenciasStore.getState().transferencias,
    presupuestos: usePresupuestosStore.getState().presupuestos,
    recurrentes: useRecurrentesStore.getState().recurrentes,
  }
  descargar(`teconomy-copia-${hoyISO()}.json`, JSON.stringify(copia, null, 2), 'application/json')
}
