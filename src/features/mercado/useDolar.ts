import { useCallback, useEffect, useState } from 'react'
import { refrescoPeriodico } from './refresco'

// Cotizaciones del dólar desde DolarApi (gratis, sin clave): https://dolarapi.com
const URL_API = 'https://dolarapi.com/v1/dolares'
const CLAVE_CACHE = 'teconomy-dolar-cache'
const VIGENCIA_MS = 10 * 60 * 1000 // 10 minutos

export interface Cotizacion {
  casa: string // 'oficial' | 'blue' | 'bolsa' (MEP) | ...
  nombre: string
  compra: number
  venta: number
  fechaActualizacion: string
}

function leerCache(): Cotizacion[] | null {
  try {
    const raw = sessionStorage.getItem(CLAVE_CACHE)
    if (!raw) return null
    const { hora, datos } = JSON.parse(raw) as { hora: number; datos: Cotizacion[] }
    return Date.now() - hora < VIGENCIA_MS ? datos : null
  } catch {
    return null
  }
}

function guardarCache(datos: Cotizacion[]) {
  try {
    sessionStorage.setItem(CLAVE_CACHE, JSON.stringify({ hora: Date.now(), datos }))
  } catch {
    /* sin caché: se vuelve a pedir la próxima vez */
  }
}

const esCotizacion = (x: unknown): x is Cotizacion => {
  const c = x as Cotizacion
  return !!c && typeof c.casa === 'string' && typeof c.compra === 'number' && typeof c.venta === 'number'
}

// Si dos componentes (o el modo estricto de React) piden a la vez, se hace una sola llamada
let enVuelo: Promise<Cotizacion[]> | null = null

async function pedirCotizaciones(): Promise<Cotizacion[]> {
  if (enVuelo) return enVuelo
  enVuelo = (async () => {
    try {
      const r = await fetch(URL_API)
      if (!r.ok) throw new Error(String(r.status))
      const json: unknown = await r.json()
      if (!Array.isArray(json)) throw new Error('formato')
      const lista = json.filter(esCotizacion)
      if (lista.length === 0) throw new Error('vacío')
      guardarCache(lista)
      return lista
    } finally {
      enVuelo = null
    }
  })()
  return enVuelo
}

export function useDolar() {
  const [datos, setDatos] = useState<Cotizacion[] | null>(() => leerCache())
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
      setDatos(await pedirCotizaciones())
    } catch {
      setError(true)
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    void cargar()
    return refrescoPeriodico(
      () => void cargar(true),
      () => void cargar(),
    )
  }, [cargar])

  return { datos, cargando, error, recargar: () => void cargar(true) }
}
