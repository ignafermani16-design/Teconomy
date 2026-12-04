import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CADA_10_MIN, programarRefresco } from '../features/mercado/refresco'

describe('programarRefresco', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('pide de nuevo cada 10 minutos', () => {
    const pedir = vi.fn()
    programarRefresco(pedir, CADA_10_MIN, () => true)
    vi.advanceTimersByTime(CADA_10_MIN - 1)
    expect(pedir).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(pedir).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(CADA_10_MIN * 2)
    expect(pedir).toHaveBeenCalledTimes(3)
  })

  it('no pide si la pantalla está en segundo plano', () => {
    const pedir = vi.fn()
    programarRefresco(pedir, CADA_10_MIN, () => false)
    vi.advanceTimersByTime(CADA_10_MIN * 3)
    expect(pedir).not.toHaveBeenCalled()
  })

  it('al cancelar deja de pedir', () => {
    const pedir = vi.fn()
    const parar = programarRefresco(pedir, CADA_10_MIN, () => true)
    parar()
    vi.advanceTimersByTime(CADA_10_MIN * 3)
    expect(pedir).not.toHaveBeenCalled()
  })
})
