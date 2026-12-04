import { createClient } from '@supabase/supabase-js'

// Las claves van en el archivo .env.local (nunca en el código):
//   VITE_SUPABASE_URL=https://xxxx.supabase.co
//   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const clave = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined

// Si faltan las claves, la app funciona en "modo local" (sin login)
export const configurado = Boolean(url && clave)

export const supabase = configurado ? createClient(url!, clave!) : null
