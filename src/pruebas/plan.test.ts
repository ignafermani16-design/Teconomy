import { describe, expect, it } from 'vitest'
import { INCLUYE_GRATIS, INCLUYE_PRO, planDeMetadatos } from '../features/suscripcion/plan'

describe('plan Gratis / Pro', () => {
  it('sin datos el plan es Gratis', () => {
    expect(planDeMetadatos(undefined)).toEqual({ plan: 'gratis', desde: null })
    expect(planDeMetadatos({ plan: 'otro' })).toEqual({ plan: 'gratis', desde: null })
  })
  it('lee Pro y la fecha de activación', () => {
    expect(planDeMetadatos({ plan: 'pro', plan_desde: '2026-12-04' })).toEqual({ plan: 'pro', desde: '2026-12-04' })
  })
  it('al volver a Gratis no queda fecha', () => {
    expect(planDeMetadatos({ plan: 'gratis', plan_desde: '2026-12-04' })).toEqual({ plan: 'gratis', desde: null })
  })
  it('Pro incluye todo lo de Gratis', () => {
    expect(INCLUYE_PRO[0]).toBe('Todo lo del plan Gratis')
    expect(INCLUYE_GRATIS.length).toBeGreaterThan(0)
  })
})
