import { create } from 'zustand'
import { configurado, supabase } from '../../core/supabase'
import { traducirError } from '../auth/errores'
import { useAuth } from '../auth/authContext'

// Planes de Teconomy. Es una DEMOSTRACIÓN: no se cobra nada, cualquiera puede pasar a Pro y volver.
export type Plan = 'gratis' | 'pro'

export interface EstadoPlan {
  plan: Plan
  desde: string | null // fecha (AAAA-MM-DD) en que se activó Pro
}

// Lo que incluye cada plan (se muestra en la página Suscripción)
export const INCLUYE_GRATIS = [
  'Inicio con el cierre del mes, avisos y próximos pagos',
  'Cuentas, transferencias, gastos e ingresos',
  'Pagos fijos y límites por categoría',
  'Resumen del mes y gastos por categoría',
  'Cotizaciones del dólar y otras monedas',
  'Asistente',
  'Exportar tus datos y copia de seguridad',
  'Ocultar montos y opciones de accesibilidad',
]

export const INCLUYE_PRO = [
  'Todo lo del plan Gratis',
  'Importar movimientos desde Excel, PDF o fotos de tu banco',
  'Tus gastos comparados con la inflación',
  'Ingresos y gastos de los últimos 6 meses',
  'Cómo evolucionó tu saldo',
  'Gastos chicos que suman mucho',
  'Convertir entre monedas',
]

// Sin Supabase (modo local) el plan se guarda en este navegador
const CLAVE = 'teconomy-plan'

function leerLocal(): EstadoPlan {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as EstadoPlan | null
    if (v && (v.plan === 'pro' || v.plan === 'gratis')) return v
  } catch {
    /* sin datos */
  }
  return { plan: 'gratis', desde: null }
}

const usePlanLocal = create<EstadoPlan & { poner: (e: EstadoPlan) => void }>()((set) => ({
  ...leerLocal(),
  poner: (e) => {
    set(e)
    try {
      localStorage.setItem(CLAVE, JSON.stringify(e))
    } catch {
      /* vale solo para esta sesión */
    }
  },
}))

// Lee el plan guardado en los datos del usuario (sirve en todos sus dispositivos)
export function planDeMetadatos(meta: Record<string, unknown> | undefined): EstadoPlan {
  const plan = meta?.plan === 'pro' ? 'pro' : 'gratis'
  const desde = plan === 'pro' && typeof meta?.plan_desde === 'string' ? meta.plan_desde : null
  return { plan, desde }
}

export function usePlan() {
  const { user } = useAuth()
  const local = usePlanLocal()
  const estado = configurado ? planDeMetadatos(user?.user_metadata) : { plan: local.plan, desde: local.desde }

  // Devuelve un mensaje de error, o null si salió bien
  const cambiar = async (plan: Plan): Promise<string | null> => {
    const desde = plan === 'pro' ? new Date().toLocaleDateString('sv-SE') : null
    if (configurado && supabase) {
      const { error } = await supabase.auth.updateUser({ data: { plan, plan_desde: desde } })
      return error ? traducirError(error.message) : null
    }
    local.poner({ plan, desde })
    return null
  }

  return { ...estado, esPro: estado.plan === 'pro', cambiar }
}
