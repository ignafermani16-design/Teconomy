// Restaurar una copia completa (el archivo .json que se descarga desde Ajustes).
// Solo AGREGA lo que todavía no está cargado: nunca borra ni modifica nada de lo que ya hay.
import {
  aFilaCuenta,
  aFilaGasto,
  aFilaIngreso,
  aFilaIngresoRecurrente,
  aFilaPresupuesto,
  aFilaRecurrente,
  aFilaTransferencia,
  type Fila,
} from './mapeo'
import {
  TIPOS_CUENTA,
  type Cuenta,
  type Gasto,
  type Ingreso,
  type IngresoRecurrente,
  type Presupuesto,
  type Recurrente,
  type Transferencia,
} from './models'
import { supabase } from './supabase'
import { traducirError } from '../features/auth/errores'
import { useCuentasStore } from '../features/cuentas/cuentasStore'
import { useGastosStore } from '../features/gastos/gastosStore'
import { useIngresosFijosStore } from '../features/ingresos/ingresosFijosStore'
import { useIngresosStore } from '../features/ingresos/ingresosStore'
import { usePresupuestosStore } from '../features/presupuestos/presupuestosStore'
import { useRecurrentesStore } from '../features/recurrentes/recurrentesStore'
import { useTransferenciasStore } from '../features/transferencias/transferenciasStore'

// Lo que ya hay cargado en la cuenta (para no duplicar)
export interface Existente {
  cuentas: string[] // ids
  gastos: { id: string; recurrenteId?: string; fecha: string }[]
  ingresos: { id: string; recurrenteId?: string; fecha: string }[]
  ingresosFijos: string[]
  recurrentes: string[]
  transferencias: string[]
  presupuestos: string[] // categorías con límite
}

export type TablaRestaurar =
  | 'cuentas'
  | 'recurrentes'
  | 'ingresos_recurrentes'
  | 'gastos'
  | 'ingresos'
  | 'transferencias'
  | 'presupuestos'

// Orden de carga: primero lo que otras cosas necesitan (cuentas, plantillas)
export const ORDEN: TablaRestaurar[] = [
  'cuentas',
  'recurrentes',
  'ingresos_recurrentes',
  'gastos',
  'ingresos',
  'transferencias',
  'presupuestos',
]

export interface Plan {
  filas: Record<TablaRestaurar, Fila[]>
  yaExistian: number // registros de la copia que ya estaban cargados
  descartados: number // registros con datos inválidos o que dependen de algo que no existe
}

export type Resultado = { error: string } | { plan: Plan }

const esObjeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const esTexto = (x: unknown): x is string => typeof x === 'string' && x.trim() !== ''
const esId = (x: unknown): x is string => typeof x === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x)
const esFecha = (x: unknown): x is string => {
  if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return false
  const [y, m, d] = x.split('-').map(Number)
  const f = new Date(y, m - 1, d)
  return f.getFullYear() === y && f.getMonth() === m - 1 && f.getDate() === d
}
const esPositivo = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x > 0
const lista = (x: unknown): unknown[] => (Array.isArray(x) ? x : [])
const opcionalTexto = (x: unknown) => (typeof x === 'string' ? x : '')

export function prepararRestauracion(copia: unknown, existente: Existente): Resultado {
  if (!esObjeto(copia) || copia.app !== 'Teconomy') {
    return { error: 'Ese archivo no es una copia de Teconomy.' }
  }

  const filas: Record<TablaRestaurar, Fila[]> = {
    cuentas: [], recurrentes: [], ingresos_recurrentes: [], gastos: [], ingresos: [], transferencias: [], presupuestos: [],
  }
  let yaExistian = 0
  let descartados = 0

  const cuentas = new Set(existente.cuentas)
  const idsRecurrentes = new Set(existente.recurrentes)
  const idsIngresosFijos = new Set(existente.ingresosFijos)

  // Cuentas
  const cuentasExistentes = new Set(existente.cuentas)
  const vistasCuentas = new Set<string>()
  for (const c of lista(copia.cuentas)) {
    if (!esObjeto(c) || !esId(c.id) || !esTexto(c.nombre) || !TIPOS_CUENTA.includes(c.tipo as never) || typeof c.saldoInicial !== 'number' || !Number.isFinite(c.saldoInicial)) {
      descartados++
      continue
    }
    if (cuentasExistentes.has(c.id) || vistasCuentas.has(c.id)) {
      yaExistian++
      continue
    }
    vistasCuentas.add(c.id)
    cuentas.add(c.id)
    filas.cuentas.push(aFilaCuenta(c as unknown as Cuenta))
  }

  // Plantillas (pagos que se repiten e ingresos fijos)
  const plantilla = (x: unknown) =>
    esObjeto(x) && esId(x.id) && esTexto(x.descripcion) && esPositivo(x.monto) && esTexto(x.categoria) &&
    typeof x.cuentaId === 'string' && cuentas.has(x.cuentaId) &&
    Number.isInteger(x.dia) && (x.dia as number) >= 1 && (x.dia as number) <= 31 && esFecha(x.desde) && typeof x.activa === 'boolean'

  const vistasRec = new Set<string>()
  for (const r of lista(copia.recurrentes)) {
    if (!plantilla(r)) { descartados++; continue }
    const o = r as unknown as Recurrente
    if (idsRecurrentes.has(o.id) || vistasRec.has(o.id)) { yaExistian++; continue }
    vistasRec.add(o.id); idsRecurrentes.add(o.id)
    filas.recurrentes.push(aFilaRecurrente(o))
  }
  const vistasFijos = new Set<string>()
  for (const r of lista(copia.ingresosFijos)) {
    if (!plantilla(r)) { descartados++; continue }
    const o = r as unknown as IngresoRecurrente
    if (idsIngresosFijos.has(o.id) || vistasFijos.has(o.id)) { yaExistian++; continue }
    vistasFijos.add(o.id); idsIngresosFijos.add(o.id)
    filas.ingresos_recurrentes.push(aFilaIngresoRecurrente(o))
  }

  // Movimientos
  const movimiento = (x: unknown) =>
    esObjeto(x) && esId(x.id) && esPositivo(x.monto) && esTexto(x.categoria) && esFecha(x.fecha) &&
    typeof x.cuentaId === 'string' && cuentas.has(x.cuentaId)

  const cobrosGastos = new Set(existente.gastos.filter((g) => g.recurrenteId).map((g) => `${g.recurrenteId}|${g.fecha}`))
  const idsGastos = new Set(existente.gastos.map((g) => g.id))
  for (const g of lista(copia.gastos)) {
    if (!movimiento(g)) { descartados++; continue }
    const o = { ...(g as unknown as Gasto), descripcion: opcionalTexto((g as Record<string, unknown>).descripcion) }
    // si la plantilla ya no existe, queda como gasto común
    if (o.recurrenteId && !idsRecurrentes.has(o.recurrenteId)) o.recurrenteId = undefined
    const clave = o.recurrenteId ? `${o.recurrenteId}|${o.fecha}` : null
    if (idsGastos.has(o.id) || (clave && cobrosGastos.has(clave))) { yaExistian++; continue }
    idsGastos.add(o.id)
    if (clave) cobrosGastos.add(clave)
    filas.gastos.push(aFilaGasto(o))
  }

  const cobrosIngresos = new Set(existente.ingresos.filter((i) => i.recurrenteId).map((i) => `${i.recurrenteId}|${i.fecha}`))
  const idsIngresos = new Set(existente.ingresos.map((i) => i.id))
  for (const i of lista(copia.ingresos)) {
    if (!movimiento(i)) { descartados++; continue }
    const o = { ...(i as unknown as Ingreso), descripcion: opcionalTexto((i as Record<string, unknown>).descripcion) }
    if (o.recurrenteId && !idsIngresosFijos.has(o.recurrenteId)) o.recurrenteId = undefined
    const clave = o.recurrenteId ? `${o.recurrenteId}|${o.fecha}` : null
    if (idsIngresos.has(o.id) || (clave && cobrosIngresos.has(clave))) { yaExistian++; continue }
    idsIngresos.add(o.id)
    if (clave) cobrosIngresos.add(clave)
    filas.ingresos.push(aFilaIngreso(o))
  }

  const idsTransf = new Set(existente.transferencias)
  for (const t of lista(copia.transferencias)) {
    const ok =
      esObjeto(t) && esId(t.id) && esPositivo(t.monto) && esFecha(t.fecha) &&
      typeof t.origenId === 'string' && typeof t.destinoId === 'string' &&
      cuentas.has(t.origenId) && cuentas.has(t.destinoId) && t.origenId !== t.destinoId
    if (!ok) { descartados++; continue }
    const o = { ...(t as unknown as Transferencia), descripcion: opcionalTexto((t as Record<string, unknown>).descripcion) }
    if (idsTransf.has(o.id)) { yaExistian++; continue }
    idsTransf.add(o.id)
    filas.transferencias.push(aFilaTransferencia(o))
  }

  // Límites: uno por categoría
  const conLimite = new Set(existente.presupuestos)
  for (const p of lista(copia.presupuestos)) {
    if (!esObjeto(p) || !esId(p.id) || !esTexto(p.categoria) || !esPositivo(p.limite)) { descartados++; continue }
    if (conLimite.has(p.categoria)) { yaExistian++; continue }
    conLimite.add(p.categoria)
    filas.presupuestos.push(aFilaPresupuesto(p as unknown as Presupuesto))
  }

  return { plan: { filas, yaExistian, descartados } }
}

export const totalAAgregar = (plan: Plan) => ORDEN.reduce((a, t) => a + plan.filas[t].length, 0)

// Guarda el plan en la base, en orden y de a tandas
export async function aplicarRestauracion(plan: Plan): Promise<string | null> {
  if (!supabase) return 'Supabase no está configurado.'
  try {
    for (const tabla of ORDEN) {
      const todas = plan.filas[tabla]
      for (let i = 0; i < todas.length; i += 200) {
        const { error } = await supabase.from(tabla).insert(todas.slice(i, i + 200))
        if (error) return traducirError(error.message)
      }
    }
    return null
  } catch {
    return 'No se pudo conectar con el servidor. Revisá tu conexión.'
  }
}

// Lo que hay cargado ahora en la app
export function leerExistente(): Existente {
  return {
    cuentas: useCuentasStore.getState().cuentas.map((c) => c.id),
    gastos: useGastosStore.getState().gastos.map((g) => ({ id: g.id, recurrenteId: g.recurrenteId, fecha: g.fecha })),
    ingresos: useIngresosStore.getState().ingresos.map((i) => ({ id: i.id, recurrenteId: i.recurrenteId, fecha: i.fecha })),
    ingresosFijos: useIngresosFijosStore.getState().fijos.map((r) => r.id),
    recurrentes: useRecurrentesStore.getState().recurrentes.map((r) => r.id),
    transferencias: useTransferenciasStore.getState().transferencias.map((t) => t.id),
    presupuestos: usePresupuestosStore.getState().presupuestos.map((p) => p.categoria),
  }
}
