// Compara cuánto crecieron tus gastos contra la inflación oficial (funciones puras)
import { totalDelMes, ultimosMeses } from './datos'

export interface FilaComparacion {
  mes: string // "2026-08"
  gastos: number // total gastado ese mes
  gastosAcum: number | null // % de variación de tus gastos respecto del mes base
  inflacionMes: number | null // % de inflación de ese mes (INDEC)
  inflacionAcum: number | null // % de inflación acumulada desde el mes base
}

export interface Comparacion {
  filas: FilaComparacion[]
  mesBase: string | null
  mesFinal: string | null // último mes con inflación publicada dentro de la ventana
  gastosVar: number | null
  inflacionVar: number | null
}

const redondear = (n: number) => Math.round(n * 10) / 10

// mesTope: último mes que se puede incluir (el mes en curso queda afuera porque está incompleto)
export function armarComparacion(
  gastos: { fecha: string; monto: number }[],
  inflacion: Record<string, number>,
  mesTope: string,
  cantidad = 6,
): Comparacion {
  const meses = ultimosMeses(mesTope, cantidad)
  const totales = meses.map((m) => totalDelMes(gastos, m))
  const iBase = totales.findIndex((t) => t > 0)

  if (iBase === -1) {
    const filas = meses.map((mes, i) => ({
      mes,
      gastos: totales[i],
      gastosAcum: null,
      inflacionMes: inflacion[mes] ?? null,
      inflacionAcum: null,
    }))
    return { filas, mesBase: null, mesFinal: null, gastosVar: null, inflacionVar: null }
  }

  const base = totales[iBase]
  let factor = 1
  let cortada = false // la inflación se publica con retraso: desde el primer mes sin dato ya no se acumula
  let mesFinal: string | null = null
  let gastosVar: number | null = null
  let inflacionVar: number | null = null

  const filas: FilaComparacion[] = meses.map((mes, i) => {
    const inflacionMes = inflacion[mes] ?? null
    if (i < iBase) {
      return { mes, gastos: totales[i], gastosAcum: null, inflacionMes, inflacionAcum: null }
    }
    if (i > iBase) {
      if (inflacionMes === null) cortada = true
      else if (!cortada) factor *= 1 + inflacionMes / 100
    }
    const inflacionAcum = cortada ? null : redondear((factor - 1) * 100)
    const gastosAcum = redondear((totales[i] / base - 1) * 100)
    if (inflacionAcum !== null) {
      mesFinal = mes
      gastosVar = gastosAcum
      inflacionVar = inflacionAcum
    }
    return { mes, gastos: totales[i], gastosAcum, inflacionMes, inflacionAcum }
  })

  return { filas, mesBase: meses[iBase], mesFinal, gastosVar, inflacionVar }
}
