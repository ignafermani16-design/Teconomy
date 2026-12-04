import { sumarMeses } from '../../shared/fechas'

// Redondea hacia abajo y deja un margen chico (5%): mostrar el monto exacto que queda
// tiende a hacer que se gaste justo hasta ahí.
export function aproximarRestante(restante: number): number {
  if (restante <= 0) return 0
  const conMargen = restante * 0.95
  const paso = conMargen < 100_000 ? 1_000 : conMargen < 1_000_000 ? 5_000 : 10_000
  return Math.floor(conMargen / paso) * paso
}

// Cuánto se puede gastar por día (aproximado) hasta fin de mes, contando hoy
export function aproximarPorDia(restanteAprox: number, hoy: string): number {
  const [y, m, d] = hoy.split('-').map(Number)
  const diasDelMes = new Date(y, m, 0).getDate()
  const quedan = Math.max(diasDelMes - d + 1, 1)
  return Math.floor(restanteAprox / quedan / 500) * 500
}

// Último día de cobro que ya pasó (o es hoy): desde ahí empieza "tu mes" si medís desde que cobrás
export function inicioDeCiclo(diaDeCobro: number, hoy: string): string {
  const mes = hoy.slice(0, 7)
  const esteMes = sumarMeses(`${mes}-01`, 0, diaDeCobro)
  return esteMes <= hoy ? esteMes : sumarMeses(`${mes}-01`, -1, diaDeCobro)
}

export const nombreMes = (mes: string) => {
  const [y, m] = mes.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
}

export const nombreMesCorto = (mes: string) => {
  const [y, m] = mes.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('es-AR', { month: 'long' })
}
