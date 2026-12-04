import { nuevoId } from '../shared/id'
import { create } from 'zustand'
import { traducirError } from '../features/auth/errores'
import { useCuentasStore } from '../features/cuentas/cuentasStore'
import { useGastosStore } from '../features/gastos/gastosStore'
import { useIngresosStore } from '../features/ingresos/ingresosStore'
import { usePresupuestosStore } from '../features/presupuestos/presupuestosStore'
import { generarIngresosPendientes } from '../features/ingresos/generarIngresos'
import { useIngresosFijosStore } from '../features/ingresos/ingresosFijosStore'
import { generarPendientes } from '../features/recurrentes/generar'
import { useRecurrentesStore } from '../features/recurrentes/recurrentesStore'
import { useTransferenciasStore } from '../features/transferencias/transferenciasStore'
import { nube } from './nube'
import {
  deFilaCuenta,
  deFilaGasto,
  deFilaIngreso,
  deFilaIngresoRecurrente,
  deFilaPresupuesto,
  deFilaRecurrente,
  deFilaTransferencia,
  type Fila,
} from './mapeo'
import { TIPOS_CUENTA, type Cuenta, type Gasto, type Ingreso, type Presupuesto } from './models'
import { supabase } from './supabase'

interface DatosState {
  estado: 'idle' | 'cargando' | 'listo' | 'error'
  error: string | null
}

export const useDatos = create<DatosState>()(() => ({ estado: 'idle', error: null }))

// ───────── Datos que había en este navegador antes de usar Supabase ─────────

const CLAVES_LOCALES = {
  cuentas: 'teconomy-cuentas',
  gastos: 'teconomy-gastos-v2',
  ingresos: 'teconomy-ingresos',
  presupuestos: 'teconomy-presupuestos',
} as const

function leerLocal<T>(tabla: keyof typeof CLAVES_LOCALES): T[] {
  try {
    const raw = localStorage.getItem(CLAVES_LOCALES[tabla])
    const lista = raw ? JSON.parse(raw)?.state?.[tabla] : []
    return Array.isArray(lista) ? (lista as T[]) : []
  } catch {
    return []
  }
}

const esFecha = (f: unknown): f is string => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f)
const esMonto = (m: unknown): m is number => typeof m === 'number' && Number.isFinite(m) && m > 0

// Sube a la nube los datos locales (solo si la cuenta está vacía) y los deja respaldados
async function importarLocales(): Promise<string | null> {
  const cuentas = leerLocal<Cuenta>('cuentas')
  if (cuentas.length === 0) return null

  // ids nuevos (la base exige uuid) y mapa viejo → nuevo para no perder el vínculo con las cuentas
  const idNuevo = new Map<string, string>()
  const filasCuentas: Fila[] = cuentas.map((c) => {
    const id = nuevoId()
    idNuevo.set(c.id, id)
    return {
      id,
      nombre: String(c.nombre).trim() || 'Cuenta',
      tipo: TIPOS_CUENTA.includes(c.tipo) ? c.tipo : 'Efectivo',
      saldo_inicial: Number.isFinite(c.saldoInicial) ? c.saldoInicial : 0,
    }
  })

  const movimientos = (lista: (Gasto | Ingreso)[]): Fila[] =>
    lista
      .filter((m) => idNuevo.has(m.cuentaId) && esMonto(m.monto) && esFecha(m.fecha) && m.categoria)
      .map((m) => ({
        cuenta_id: idNuevo.get(m.cuentaId),
        monto: m.monto,
        categoria: m.categoria,
        fecha: m.fecha,
        descripcion: m.descripcion ?? '',
      }))

  const vistas = new Set<string>()
  const filasPresupuestos: Fila[] = leerLocal<Presupuesto>('presupuestos')
    .filter((p) => p.categoria && esMonto(p.limite) && !vistas.has(p.categoria) && vistas.add(p.categoria))
    .map((p) => ({ categoria: p.categoria, limite: p.limite }))

  const pasos: [string, Fila[]][] = [
    ['cuentas', filasCuentas],
    ['gastos', movimientos(leerLocal<Gasto>('gastos'))],
    ['ingresos', movimientos(leerLocal<Ingreso>('ingresos'))],
    ['presupuestos', filasPresupuestos],
  ]
  for (const [tabla, filas] of pasos) {
    if (filas.length === 0) continue
    const { error } = await supabase!.from(tabla).insert(filas)
    if (error) return traducirError(error.message)
  }

  // Todo subido: se guarda una copia con otro nombre y no se vuelve a importar
  for (const clave of Object.values(CLAVES_LOCALES)) {
    const valor = localStorage.getItem(clave)
    if (valor !== null) {
      localStorage.setItem(`teconomy-respaldo-${clave}`, valor)
      localStorage.removeItem(clave)
    }
  }
  return null
}

// ───────── Carga y vaciado ─────────

async function traerTodo() {
  const db = supabase!
  return Promise.all([
    db.from('cuentas').select('*').order('created_at', { ascending: true }),
    db
      .from('gastos')
      .select('*')
      .order('fecha', { ascending: false })
      .order('created_at', { ascending: false }),
    db
      .from('ingresos')
      .select('*')
      .order('fecha', { ascending: false })
      .order('created_at', { ascending: false }),
    db.from('presupuestos').select('*').order('created_at', { ascending: true }),
    db.from('recurrentes').select('*').order('created_at', { ascending: true }),
    db
      .from('transferencias')
      .select('*')
      .order('fecha', { ascending: false })
      .order('created_at', { ascending: false }),
    db.from('ingresos_recurrentes').select('*').order('created_at', { ascending: true }),
  ])
}

let enCurso: { id: string; promesa: Promise<void> } | null = null

export function cargarTodo(userId: string, forzar = false): Promise<void> {
  if (!forzar && enCurso?.id === userId) return enCurso.promesa

  const promesa = (async () => {
    if (!supabase) return
    useDatos.setState({ estado: 'cargando', error: null })
    try {
      let [c, g, i, p, r, t, f] = await traerTodo()
      const fallo = [c, g, i, p, r, t, f].find((r) => r.error)
      if (fallo?.error) throw new Error(fallo.error.message)

      // Primera vez con esta cuenta: subir lo que había guardado en el navegador
      if (c.data!.length === 0) {
        const errorImport = await importarLocales()
        if (errorImport) throw new Error(errorImport)
        ;[c, g, i, p, r, t, f] = await traerTodo()
        const fallo2 = [c, g, i, p, r, t, f].find((r) => r.error)
        if (fallo2?.error) throw new Error(fallo2.error.message)
      }

      useCuentasStore.setState({ cuentas: c.data!.map(deFilaCuenta) })
      useGastosStore.setState({ gastos: g.data!.map(deFilaGasto) })
      useIngresosStore.setState({ ingresos: i.data!.map(deFilaIngreso) })
      useIngresosFijosStore.setState({ fijos: f.data!.map(deFilaIngresoRecurrente) })
      usePresupuestosStore.setState({ presupuestos: p.data!.map(deFilaPresupuesto) })
      useRecurrentesStore.setState({ recurrentes: r.data!.map(deFilaRecurrente) })
      useTransferenciasStore.setState({ transferencias: t.data!.map(deFilaTransferencia) })
      useDatos.setState({ estado: 'listo', error: null })
      // Suscripciones activas: crea los cobros que falten hasta hoy
      nube.despues(generarPendientes)
      nube.despues(generarIngresosPendientes)
    } catch (e) {
      const mensaje = e instanceof Error ? e.message : 'Error desconocido'
      useDatos.setState({ estado: 'error', error: traducirError(mensaje) })
    }
  })()

  enCurso = { id: userId, promesa }
  return promesa
}

// Al cerrar sesión: no queda nada del usuario en memoria
export function vaciarTodo() {
  enCurso = null
  useCuentasStore.setState({ cuentas: [] })
  useGastosStore.setState({ gastos: [] })
  useIngresosStore.setState({ ingresos: [] })
  useIngresosFijosStore.setState({ fijos: [] })
  usePresupuestosStore.setState({ presupuestos: [] })
  useRecurrentesStore.setState({ recurrentes: [] })
  useTransferenciasStore.setState({ transferencias: [] })
  useDatos.setState({ estado: 'idle', error: null })
}
