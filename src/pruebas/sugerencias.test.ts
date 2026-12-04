import { describe, expect, it } from 'vitest'
import { MAX_SUGERENCIA, validarSugerencia } from '../core/sugerencias'
import { traducirError } from '../features/auth/errores'

describe('validarSugerencia', () => {
  it('acepta un mensaje y recorta los espacios', () => {
    const v = validarSugerencia('  Me gustaría ver metas de ahorro  ')
    expect(v).toEqual({ ok: true, mensaje: 'Me gustaría ver metas de ahorro', contacto: null })
  })
  it('rechaza un mensaje vacío o de solo espacios', () => {
    expect(validarSugerencia('   ').ok).toBe(false)
    expect(validarSugerencia('').ok).toBe(false)
  })
  it('rechaza mensajes que pasan el máximo', () => {
    expect(validarSugerencia('a'.repeat(MAX_SUGERENCIA)).ok).toBe(true)
    expect(validarSugerencia('a'.repeat(MAX_SUGERENCIA + 1)).ok).toBe(false)
  })
  it('el correo es opcional, pero si se escribe tiene que parecer un correo', () => {
    expect(validarSugerencia('hola', '').ok).toBe(true)
    expect(validarSugerencia('hola', 'a@b.com')).toMatchObject({ ok: true, contacto: 'a@b.com' })
    expect(validarSugerencia('hola', 'nacho@').ok).toBe(false)
    expect(validarSugerencia('hola', 'sin arroba').ok).toBe(false)
  })
})

describe('errores de sugerencias', () => {
  it('avisa con calma si pasó el tope diario', () => {
    expect(traducirError('limite_sugerencias')).toMatch(/mañana/)
  })
  it('avisa si todavía no se corrió el SQL', () => {
    expect(traducirError('relation "public.sugerencias" does not exist')).toMatch(/no está activada/)
  })
})
