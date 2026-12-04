import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { cargarTodo, vaciarTodo } from '../../core/datosNube'
import { configurado, supabase } from '../../core/supabase'
import { AuthContext, type AuthValue, type ResultadoRegistro } from './authContext'
import { traducirError } from './errores'

const SIN_CONFIGURAR = 'Supabase no está configurado todavía.'

async function iniciarSesion(email: string, password: string): Promise<string | null> {
  if (!supabase) return SIN_CONFIGURAR
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  return error ? traducirError(error.message) : null
}

async function registrar(email: string, password: string): Promise<ResultadoRegistro> {
  if (!supabase) return { error: SIN_CONFIGURAR }
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: window.location.origin },
  })
  if (error) return { error: traducirError(error.message) }
  // Con la confirmación por email activada, Supabase no da error si el email ya existe:
  // devuelve un usuario sin identidades
  if (data.user && data.user.identities?.length === 0) {
    return { error: 'Ya existe una cuenta con ese email.' }
  }
  return { requiereConfirmacion: !data.session }
}

async function conGoogle(): Promise<string | null> {
  if (!supabase) return SIN_CONFIGURAR
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin },
  })
  return error ? traducirError(error.message) : null
}

// Manda el mail con el enlace para elegir una contraseña nueva (vuelve a /restablecer)
async function recuperar(email: string): Promise<string | null> {
  if (!supabase) return SIN_CONFIGURAR
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/restablecer`,
  })
  return error ? traducirError(error.message) : null
}

async function cambiarPassword(password: string): Promise<string | null> {
  if (!supabase) return SIN_CONFIGURAR
  const { error } = await supabase.auth.updateUser({ password })
  return error ? traducirError(error.message) : null
}

async function cerrarSesion(): Promise<void> {
  await supabase?.auth.signOut()
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [cargando, setCargando] = useState(configurado)

  useEffect(() => {
    if (!supabase) return
    let activo = true

    // Recupera la sesión guardada en el navegador (y la que vuelve del login con Google)
    supabase.auth.getSession().then(({ data }) => {
      if (!activo) return
      setSession(data.session)
      setCargando(false)
    })

    const { data } = supabase.auth.onAuthStateChange((_evento, nueva) => setSession(nueva))
    return () => {
      activo = false
      data.subscription.unsubscribe()
    }
  }, [])

  // Al entrar (o cambiar de usuario) se cargan sus datos; al salir se vacían
  const userId = session?.user.id ?? null
  useEffect(() => {
    if (!configurado || cargando) return
    if (userId) void cargarTodo(userId)
    else vaciarTodo()
  }, [userId, cargando])

  const valor = useMemo<AuthValue>(
    () => ({
      configurado,
      cargando,
      session,
      user: session?.user ?? null,
      iniciarSesion,
      registrar,
      conGoogle,
      recuperar,
      cambiarPassword,
      cerrarSesion,
    }),
    [cargando, session],
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}
