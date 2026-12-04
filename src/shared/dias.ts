// Fechas legibles y exactas para las listas: "Jueves 15 de octubre"
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

const partes = (f: string) => f.split('-').map(Number) as [number, number, number]
const aDate = (f: string) => {
  const [y, m, d] = partes(f)
  return new Date(y, m - 1, d)
}
// Días de diferencia entre dos fechas AAAA-MM-DD (sin problemas de horario de verano)
export function diasEntre(desde: string, hasta: string): number {
  const [y1, m1, d1] = partes(desde)
  const [y2, m2, d2] = partes(hasta)
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000)
}

const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

// "2026-10-15" -> "Jueves 15 de octubre" (+ " de 2026" si conAnio) (+ " · hoy" / " · mañana"; el día anterior va solo con la fecha completa)
export function tituloDia(fecha: string, hoy: string, conAnio = false): string {
  const f = aDate(fecha)
  const [y] = partes(fecha)
  let t = `${mayuscula(DIAS[f.getDay()])} ${f.getDate()} de ${MESES[f.getMonth()]}`
  if (conAnio) t += ` de ${y}`
  const dif = diasEntre(hoy, fecha)
  if (dif === 0) t += ' · hoy'
  else if (dif === 1) t += ' · mañana'
  return t
}

// "2026-10-15" -> "jue 15/10"
export function fechaCorta(fecha: string): string {
  const f = aDate(fecha)
  return `${DIAS[f.getDay()].slice(0, 3)} ${String(f.getDate()).padStart(2, '0')}/${String(f.getMonth() + 1).padStart(2, '0')}`
}

// Junta elementos consecutivos con la misma fecha (la lista ya viene ordenada)
export function agruparPorDia<T extends { fecha: string }>(items: T[]): { fecha: string; items: T[] }[] {
  const grupos: { fecha: string; items: T[] }[] = []
  for (const it of items) {
    const ult = grupos[grupos.length - 1]
    if (ult && ult.fecha === it.fecha) ult.items.push(it)
    else grupos.push({ fecha: it.fecha, items: [it] })
  }
  return grupos
}
