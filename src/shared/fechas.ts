// Fechas como texto "YYYY-MM-DD" en hora local (evita corrimientos por zona horaria)

export const hoyISO = () => new Date().toLocaleDateString('sv-SE')

const diasEnMes = (anio: number, mes1a12: number) => new Date(anio, mes1a12, 0).getDate()

const aISO = (anio: number, mes1a12: number, dia: number) =>
  `${anio}-${String(mes1a12).padStart(2, '0')}-${String(dia).padStart(2, '0')}`

// Suma k meses conservando el día; si el mes es más corto usa su último día
// ("2026-01-31" + 1 -> "2026-02-28")
export function sumarMeses(fecha: string, k: number, dia?: number): string {
  const [y, m, d] = fecha.split('-').map(Number)
  const base = new Date(y, m - 1 + k, 1)
  const anio = base.getFullYear()
  const mes = base.getMonth() + 1
  return aISO(anio, mes, Math.min(dia ?? d, diasEnMes(anio, mes)))
}

// Fechas de cobro de una suscripción: una por mes, el día indicado, desde "desde" hasta "hasta"
export function fechasDeCobro(desde: string, dia: number, hasta: string): string[] {
  const resultado: string[] = []
  const inicio = `${desde.slice(0, 7)}-01`
  for (let k = 0; k < 120; k++) {
    const fecha = sumarMeses(inicio, k, dia)
    if (fecha > hasta) break
    if (fecha >= desde) resultado.push(fecha)
  }
  return resultado
}

// Reparte un total en n cuotas en centavos; la última absorbe el redondeo
export function repartirEnCuotas(total: number, n: number): number[] {
  const centavos = Math.round(total * 100)
  const base = Math.floor(centavos / n)
  return Array.from({ length: n }, (_, i) =>
    (i === n - 1 ? centavos - base * (n - 1) : base) / 100,
  )
}
