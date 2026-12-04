import { useMemo } from 'react'
import { useGastosStore } from '../gastos/gastosStore'
import { useIngresosStore } from '../ingresos/ingresosStore'
import { hoyISO } from '../../shared/fechas'
import { useRecurrentesStore } from '../recurrentes/recurrentesStore'
import { useTransferenciasStore } from '../transferencias/transferenciasStore'
import { calcularSaldos } from '../../core/calculos'
import { useCuentasStore } from './cuentasStore'

// Saldo actual por cuenta = saldo inicial + ingresos - gastos + transferencias recibidas - enviadas
// (solo cuenta lo que ya ocurrió: lo que tiene fecha futura todavía no mueve el saldo)
// "usos" = cantidad de movimientos de cada cuenta (sirve para bloquear el borrado)
export function useSaldos() {
  const cuentas = useCuentasStore((s) => s.cuentas)
  const gastos = useGastosStore((s) => s.gastos)
  const ingresos = useIngresosStore((s) => s.ingresos)
  const recurrentes = useRecurrentesStore((s) => s.recurrentes)
  const transferencias = useTransferenciasStore((s) => s.transferencias)

  return useMemo(
    () => calcularSaldos(cuentas, gastos, ingresos, recurrentes, transferencias, hoyISO()),
    [cuentas, gastos, ingresos, recurrentes, transferencias],
  )
}
