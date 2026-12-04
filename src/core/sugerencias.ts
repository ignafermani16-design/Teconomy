import { traducirError } from '../features/auth/errores'
import { supabase } from './supabase'

export const MAX_SUGERENCIA = 1000
const MAX_CONTACTO = 200

export type OrigenSugerencia = 'ajustes' | 'asistente'

export type Validada = { ok: true; mensaje: string; contacto: string | null } | { ok: false; error: string }

const pareceCorreo = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)

// Limpia y valida lo que escribió la persona (el correo es opcional)
export function validarSugerencia(mensaje: string, contacto = ''): Validada {
  const m = mensaje.trim()
  if (!m) return { ok: false, error: 'Escribí tu sugerencia antes de enviarla.' }
  if (m.length > MAX_SUGERENCIA) return { ok: false, error: `Es un poco larga: el máximo es de ${MAX_SUGERENCIA} caracteres.` }
  const c = contacto.trim()
  if (c && (c.length > MAX_CONTACTO || !pareceCorreo(c))) return { ok: false, error: 'Revisá el correo: parece que le falta algo.' }
  return { ok: true, mensaje: m, contacto: c || null }
}

// Guarda la sugerencia en la base. Devuelve un texto de error, o null si salió bien.
export async function enviarSugerencia(mensaje: string, contacto: string, origen: OrigenSugerencia): Promise<string | null> {
  const v = validarSugerencia(mensaje, contacto)
  if (!v.ok) return v.error
  if (!supabase) return 'Supabase no está configurado.'
  try {
    const { error } = await supabase.from('sugerencias').insert({ mensaje: v.mensaje, contacto: v.contacto, origen })
    return error ? traducirError(error.message) : null
  } catch {
    return 'No hay conexión con el servidor. Revisá tu internet y probá de nuevo.'
  }
}
