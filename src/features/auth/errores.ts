// Traduce los mensajes de error de Supabase a mensajes claros en español
export function traducirError(mensaje: string): string {
  const m = mensaje.toLowerCase()
  if (m.includes('limite_sugerencias')) return 'Ya mandaste varias sugerencias hoy. Probá de nuevo mañana, ¡gracias!'
  if (m.includes('sugerencias') && (m.includes('does not exist') || m.includes('schema cache')))
    return 'Todavía no está activada la sección de sugerencias.'
  if (m.includes('invalid login credentials')) return 'Email o contraseña incorrectos.'
  if (m.includes('email not confirmed'))
    return 'Confirmá tu email antes de ingresar: te enviamos un enlace.'
  if (m.includes('already registered')) return 'Ya existe una cuenta con ese email.'
  if (m.includes('password should be at least'))
    return 'La contraseña debe tener al menos 8 caracteres.'
  if (m.includes('should be different from the old password'))
    return 'La contraseña nueva tiene que ser distinta a la anterior.'
  if (m.includes('auth session missing') || m.includes('invalid or has expired'))
    return 'El enlace venció o ya se usó. Pedí uno nuevo desde "¿Olvidaste tu contraseña?".'
  if (m.includes('only request this after'))
    return 'Esperá unos segundos antes de pedir otro enlace.'
  if (m.includes('rate limit') || m.includes('too many'))
    return 'Hiciste demasiados intentos. Esperá un momento y volvé a probar.'
  if (m.includes('failed to fetch') || m.includes('network'))
    return 'No se pudo conectar con el servidor. Revisá tu conexión.'
  if (m.includes('provider is not enabled') || m.includes('unsupported provider'))
    return 'El ingreso con Google todavía no está activado en Supabase.'
  if (m.includes('foreign key'))
    return 'Esa cuenta no existe o todavía tiene movimientos.'
  if (m.includes('row-level security') || m.includes('permission denied'))
    return 'No tenés permiso para hacer eso. ¿Corriste el SQL de las tablas en Supabase?'
  if (m.includes('does not exist') || m.includes('schema cache'))
    return 'Faltan las tablas en Supabase. Corré el archivo schema.sql en el SQL Editor.'
  if (m.includes('duplicate key')) return 'Ya existe un registro igual.'
  return mensaje
}
