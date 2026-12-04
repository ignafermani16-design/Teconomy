import { useCallback, useEffect, useState } from 'react'

// Inflación mensual oficial (INDEC) desde ArgentinaDatos (gratis, sin clave)
const URL_API = 'https://api.argentinadatos.com/v1/finanzas/indices/inflacion'
const CLAVE_CACHE = 'teconomy-inflacion-cache'
const VIGENCIA_MS = 6 * 60 * 60 * 1000 // 6 horas: se publica una vez por mes
const MESES_A_GUARDAR = 60

// "2026-08" -> 1.7 (porcentaje de aumento de precios de ese mes)
export type InflacionPorMes = Record<string, number>

function leerCache(): InflacionPorMes | null {
  try {
    const raw = sessionStorage.getItem(CLAVE_CACHE)
    if (!raw) return null
    const { hora, datos } = JSON.parse(raw) as { hora: number; datos: InflacionPorMes }
    return Date.now() - hora < VIGENCIA_MS ? datos : null
  } catch {
    return null
  }
}

function guardarCache(datos: InflacionPorMes) {
  try {
    sessionStorage.setItem(CLAVE_CACHE, JSON.stringify({ hora: Date.now(), datos }))
  } catch {
    /* sin caché: se vuelve a pedir la próxima vez */
  }
}

interface Fila {
  fecha: string
  valor: number
}

const esFila = (x: unknown): x is Fila => {
  const f = x as Fila
  return !!f && typeof f.fecha === 'string' && /^\d{4}-\d{2}/.test(f.fecha) && typeof f.valor === 'number'
}

let enVuelo: Promise<InflacionPorMes> | null = null

async function pedirInflacion(): Promise<InflacionPorMes> {
  if (enVuelo) return enVuelo
  enVuelo = (async () => {
    try {
      const r = await fetch(URL_API)
      if (!r.ok) throw new Error(String(r.status))
      const json: unknown = await r.json()
      if (!Array.isArray(json)) throw new Error('formato')
      const filas = json.filter(esFila).slice(-MESES_A_GUARDAR)
      if (filas.length === 0) throw new Error('vacío')
      const datos: InflacionPorMes = {}
      for (const f of filas) datos[f.fecha.slice(0, 7)] = f.valor
      guardarCache(datos)
      return datos
    } finally {
      enVuelo = null
    }
  })()
  return enVuelo
}

export function useInflacion() {
  const [datos, setDatos] = useState<InflacionPorMes | null>(() => leerCache())
  const [cargando, setCargando] = useState(datos === null)
  const [error, setError] = useState(false)

  const cargar = useCallback(async (forzar = false) => {
    if (!forzar) {
      const enCache = leerCache()
      if (enCache) {
        setDatos(enCache)
        setCargando(false)
        return
      }
    }
    setCargando(true)
    setError(false)
    try {
      setDatos(await pedirInflacion())
    } catch {
      setError(true)
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    void cargar()
  }, [cargar])

  return { datos, cargando, error, recargar: () => void cargar(true) }
}
