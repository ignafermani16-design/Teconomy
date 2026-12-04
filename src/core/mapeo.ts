import type { Cuenta, Gasto, Ingreso, IngresoRecurrente, Presupuesto, Recurrente, TipoCuenta, Transferencia } from './models'

// Convierte entre los objetos de la app (camelCase) y las filas de la base (snake_case)
export type Fila = Record<string, unknown>

export const deFilaCuenta = (r: Fila): Cuenta => ({
  id: r.id as string,
  nombre: r.nombre as string,
  tipo: r.tipo as TipoCuenta,
  saldoInicial: Number(r.saldo_inicial),
})
export const aFilaCuenta = (c: Cuenta): Fila => ({
  id: c.id,
  nombre: c.nombre,
  tipo: c.tipo,
  saldo_inicial: c.saldoInicial,
})

export const deFilaMovimiento = (r: Fila): Gasto | Ingreso => ({
  id: r.id as string,
  monto: Number(r.monto),
  categoria: r.categoria as string,
  cuentaId: r.cuenta_id as string,
  fecha: r.fecha as string,
  descripcion: (r.descripcion as string) ?? '',
})
export const aFilaMovimiento = (m: Gasto | Ingreso): Fila => ({
  id: m.id,
  cuenta_id: m.cuentaId,
  monto: m.monto,
  categoria: m.categoria,
  fecha: m.fecha,
  descripcion: m.descripcion,
})

export const deFilaPresupuesto = (r: Fila): Presupuesto => ({
  id: r.id as string,
  categoria: r.categoria as string,
  limite: Number(r.limite),
})
export const aFilaPresupuesto = (p: Presupuesto): Fila => ({
  id: p.id,
  categoria: p.categoria,
  limite: p.limite,
})

export const deFilaGasto = (r: Fila): Gasto => ({
  ...(deFilaMovimiento(r) as Gasto),
  recurrenteId: (r.recurrente_id as string | null) ?? undefined,
  cuotaGrupo: (r.cuota_grupo as string | null) ?? undefined,
  cuotaNro: (r.cuota_nro as number | null) ?? undefined,
  cuotaTotal: (r.cuota_total as number | null) ?? undefined,
})
export const aFilaGasto = (g: Gasto): Fila => ({
  ...aFilaMovimiento(g),
  recurrente_id: g.recurrenteId ?? null,
  cuota_grupo: g.cuotaGrupo ?? null,
  cuota_nro: g.cuotaNro ?? null,
  cuota_total: g.cuotaTotal ?? null,
})

export const deFilaRecurrente = (r: Fila): Recurrente => ({
  id: r.id as string,
  descripcion: r.descripcion as string,
  monto: Number(r.monto),
  categoria: r.categoria as string,
  cuentaId: r.cuenta_id as string,
  dia: Number(r.dia),
  desde: r.desde as string,
  activa: Boolean(r.activa),
})
export const aFilaRecurrente = (r: Recurrente): Fila => ({
  id: r.id,
  descripcion: r.descripcion,
  monto: r.monto,
  categoria: r.categoria,
  cuenta_id: r.cuentaId,
  dia: r.dia,
  desde: r.desde,
  activa: r.activa,
})

export const deFilaTransferencia = (r: Fila): Transferencia => ({
  id: r.id as string,
  origenId: r.cuenta_origen_id as string,
  destinoId: r.cuenta_destino_id as string,
  monto: Number(r.monto),
  fecha: r.fecha as string,
  descripcion: (r.descripcion as string) ?? '',
})
export const aFilaTransferencia = (t: Transferencia): Fila => ({
  id: t.id,
  cuenta_origen_id: t.origenId,
  cuenta_destino_id: t.destinoId,
  monto: t.monto,
  fecha: t.fecha,
  descripcion: t.descripcion,
})

export const deFilaIngreso = (r: Fila): Ingreso => ({
  ...(deFilaMovimiento(r) as Ingreso),
  recurrenteId: (r.recurrente_id as string | null) ?? undefined,
})
export const aFilaIngreso = (i: Ingreso): Fila => ({
  ...aFilaMovimiento(i),
  ...(i.recurrenteId ? { recurrente_id: i.recurrenteId } : {}),
})

export const deFilaIngresoRecurrente = (r: Fila): IngresoRecurrente => ({
  id: r.id as string,
  descripcion: r.descripcion as string,
  monto: Number(r.monto),
  categoria: r.categoria as string,
  cuentaId: r.cuenta_id as string,
  dia: Number(r.dia),
  desde: r.desde as string,
  activa: Boolean(r.activa),
})
export const aFilaIngresoRecurrente = (r: IngresoRecurrente): Fila => ({
  id: r.id,
  descripcion: r.descripcion,
  monto: r.monto,
  categoria: r.categoria,
  cuenta_id: r.cuentaId,
  dia: r.dia,
  desde: r.desde,
  activa: r.activa,
})
