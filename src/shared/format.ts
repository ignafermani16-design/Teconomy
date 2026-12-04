const formatoMoneda = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })
const formatoEntero = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0, maximumFractionDigits: 0 })

// Con "Ocultar montos" activado, todos los importes de la app se muestran como "$ ••••"
let montosOcultos = false
export const ocultarMontos = (v: boolean) => {
  montosOcultos = v
}
export const hayMontosOcultos = () => montosOcultos
// Sin ",00" cuando el importe es entero ($ 1.500); con centavos se muestran los dos decimales
export const moneda = {
  format: (n: number) => {
    if (montosOcultos) return '$ ••••'
    return Math.abs(n - Math.round(n)) < 0.005 ? formatoEntero.format(Math.round(n)) : formatoMoneda.format(n)
  },
}

// Convierte lo que escribe la persona a número. Acepta "1500,50", "1.500,50", "1.500" y "1500.5"
export function aNumero(v: string): number {
  const t = v.trim().replace(/\s/g, '').replace(/^(-?)\$/, '$1')
  if (t.includes(',')) return Number(t.replace(/\./g, '').replace(',', '.'))
  if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, ''))
  return Number(t)
}

// Da formato argentino mientras se escribe: "1500000,5" -> "1.500.000,5" (máx. 2 decimales)
export function formatearMontoInput(v: string, permitirNegativo = false): string {
  let t = v.replace(/[^\d,.-]/g, '')
  const negativo = permitirNegativo && t.startsWith('-')
  t = t.replace(/-/g, '')
  // "12.5" pegado de otra planilla: un solo punto con 1 o 2 decimales se toma como decimal
  if (!t.includes(',') && /^\d+\.\d{1,2}$/.test(t)) t = t.replace('.', ',')
  const i = t.indexOf(',')
  const decimales = i === -1 ? null : t.slice(i + 1).replace(/[,.]/g, '').slice(0, 2)
  let entero = (i === -1 ? t : t.slice(0, i)).replace(/\./g, '').replace(/^0+(?=\d)/, '')
  entero = entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return (negativo ? '-' : '') + entero + (decimales !== null ? ',' + decimales : '')
}

// 12345.5 -> "12.345,5" (para precargar un campo al editar)
export const montoParaCampo = (n: number, permitirNegativo = false) =>
  formatearMontoInput(String(n).replace('.', ','), permitirNegativo)

// Mes actual en hora local, formato "2026-10"
export const mesActual = () => new Date().toLocaleDateString('sv-SE').slice(0, 7)

// "2026-10-11" -> "11/10/2026"
export const formatearFecha = (f: string) => f.split('-').reverse().join('/')
