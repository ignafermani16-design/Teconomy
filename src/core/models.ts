export type TipoCuenta = 'Efectivo' | 'Banco' | 'Billetera virtual' | 'Tarjeta de crédito'

export const TIPOS_CUENTA: TipoCuenta[] = [
  'Efectivo',
  'Banco',
  'Billetera virtual',
  'Tarjeta de crédito',
]

export interface Cuenta {
  id: string
  nombre: string
  tipo: TipoCuenta
  saldoInicial: number
}

export interface Gasto {
  id: string
  monto: number
  categoria: string
  cuentaId: string
  fecha: string // formato YYYY-MM-DD
  descripcion: string
  // Si viene de una suscripción recurrente
  recurrenteId?: string
  // Si es una cuota de una compra: todas las cuotas comparten el mismo cuotaGrupo
  cuotaGrupo?: string
  cuotaNro?: number
  cuotaTotal?: number
}

export interface Ingreso {
  id: string
  monto: number
  categoria: string
  cuentaId: string
  fecha: string // formato YYYY-MM-DD
  descripcion: string
  recurrenteId?: string // si lo anotó solo un ingreso fijo (sueldo)
}

// Ingreso que se repite todos los meses (sueldo). Cada mes se anota solo como un ingreso común:
// si cambia el monto, los meses ya anotados no se modifican.
export interface IngresoRecurrente {
  id: string
  descripcion: string
  monto: number
  categoria: string
  cuentaId: string
  dia: number // día del mes en que cobrás (si el mes es más corto se usa el último día)
  desde: string // YYYY-MM-DD: primer cobro en esa fecha o después
  activa: boolean
}

// Gasto que se repite todos los meses (suscripciones, alquiler, expensas...)
export interface Recurrente {
  id: string
  descripcion: string
  monto: number
  categoria: string
  cuentaId: string
  dia: number // día del mes (1-31; si el mes es más corto se usa el último día)
  desde: string // YYYY-MM-DD: primer cobro en esa fecha o después
  activa: boolean
}

// Plata que pasa de una cuenta a otra. No es gasto ni ingreso: no entra en los reportes.
export interface Transferencia {
  id: string
  origenId: string
  destinoId: string
  monto: number
  fecha: string // YYYY-MM-DD
  descripcion: string
}

// Límite mensual de gasto para una categoría (aplica a todos los meses)
export interface Presupuesto {
  id: string
  categoria: string
  limite: number
}

export const CATEGORIAS_INGRESO = [
  'Sueldo',
  'Freelance',
  'Ventas',
  'Inversiones',
  'Regalos',
  'Otros',
]

export const CATEGORIAS_GASTO = [
  'Alimentos',
  'Transporte',
  'Vivienda',
  'Servicios',
  'Salud',
  'Educación',
  'Ocio',
  'Ropa',
  'Otros',
]
