import { useCallback, useEffect, useState } from 'react'
import { refrescoPeriodico } from './refresco'

// Otras monedas contra el peso (euro, real, peso chileno, peso uruguayo) desde DolarApi: https://dolarapi.com
// Si este pedido falla, el dólar sigue funcionando: es un pedido aparte.
const URL_API = 'https://dolarapi.com/v1/cotizaciones'
const CLAVE_CACHE = 'teconomy-monedas-cache'
const VIGENCIA_MS = 10 * 60 * 1000

export interface CotizacionMoneda {
  moneda: string // 'EUR' | 'BRL' | 'CLP' | 'UYU'
  compra: number
  venta: number
  fechaActualizacion?: string
}

// Las que se ofrecen en el selector, en orden: las más usadas por quien vive o viaja desde Argentina
export const MONEDAS: { codigo: string; nombre: string }[] = [
  { codigo: 'EUR', nombre: 'Euro' },
  { codigo: 'BRL', nombre: 'Real brasileño' },
  { codigo: 'CLP', nombre: 'Peso chileno' },
  { codigo: 'UYU', nombre: 'Peso uruguayo' },
]

// Valida cada elemento: lo que no tenga la forma esperada se descarta
export function leerMonedas(json: unknown): CotizacionMoneda[] {
  if (!Array.isArray(json)) return []
  const lista: CotizacionMoneda[] = []
  for (const x of json) {
    const c = x as Record<string, unknown>
    if (!c || typeof c.moneda !== 'string') continue
    if (typeof c.compra !== 'number' || typeof c.venta !== 'number') continue
    if (!MONEDAS.some((m) => m.codigo === c.moneda)) continue
    lista.push({
      moneda: c.moneda,
      compra: c.compra,
      venta: c.venta,
      fechaActualizacion: typeof c.fechaActualizacion === 'string' ? c.fechaActualizacion : undefined,
    })
  }
  return lista
}

function leerCache(): CotizacionMoneda[] | null {
  try {
    const raw = sessionStorage.getItem(CLAVE_CACHE)
    if (!raw) return null
    const { hora, datos } = JSON.parse(raw) as { hora: number; datos: CotizacionMoneda[] }
    return Date.now() - hora < VIGENCIA_MS ? datos : null
  } catch {
    return null
  }
}

let enVuelo: Promise<CotizacionMoneda[]> | null = null

async function pedir(): Promise<CotizacionMoneda[]> {
  if (enVuelo) return enVuelo
  enVuelo = (async () => {
    try {
      const r = await fetch(URL_API)
      if (!r.ok) throw new Error(String(r.status))
      const lista = leerMonedas(await r.json())
      if (lista.length === 0) throw new Error('vacío')
      try {
        sessionStorage.setItem(CLAVE_CACHE, JSON.stringify({ hora: Date.now(), datos: lista }))
      } catch {
        /* sin caché */
      }
      return lista
    } finally {
      enVuelo = null
    }
  })()
  return enVuelo
}

export function useMonedas(activo: boolean) {
  const [datos, setDatos] = useState<CotizacionMoneda[] | null>(() => leerCache())
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState(false)

  const cargar = useCallback(async (forzar = false) => {
    if (!forzar) {
      const c = leerCache()
      if (c) {
        setDatos(c)
        return
      }
    }
    setCargando(true)
    setError(false)
    try {
      setDatos(await pedir())
    } catch {
      setError(true)
    } finally {
      setCargando(false)
    }
  }, [])

  // solo se pide cuando la persona elige una moneda distinta del dólar
  useEffect(() => {
    if (!activo) return
    void cargar()
    return refrescoPeriodico(
      () => void cargar(true),
      () => void cargar(),
    )
  }, [activo, cargar])

  return { datos, cargando, error, recargar: () => void cargar(true) }
}
