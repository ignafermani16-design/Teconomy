import { createContext, useContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'

export interface ResultadoRegistro {
  error?: string
  requiereConfirmacion?: boolean // true si Supabase pide confirmar el email antes de ingresar
}

export interface AuthValue {
  configurado: boolean // false = modo local, sin login
  cargando: boolean // true mientras se recupera la sesión guardada
  session: Session | null
  user: User | null
  iniciarSesion: (email: string, password: string) => Promise<string | null>
  registrar: (email: string, password: string) => Promise<ResultadoRegistro>
  conGoogle: () => Promise<string | null>
  recuperar: (email: string) => Promise<string | null>
  cambiarPassword: (password: string) => Promise<string | null>
  cerrarSesion: () => Promise<void>
}

const SIN_CONFIGURAR = 'Supabase no está configurado todavía.'

export const AuthContext = createContext<AuthValue>({
  configurado: false,
  cargando: false,
  session: null,
  user: null,
  iniciarSesion: async () => SIN_CONFIGURAR,
  registrar: async () => ({ error: SIN_CONFIGURAR }),
  conGoogle: async () => SIN_CONFIGURAR,
  recuperar: async () => SIN_CONFIGURAR,
  cambiarPassword: async () => SIN_CONFIGURAR,
  cerrarSesion: async () => {},
})

export const useAuth = () => useContext(AuthContext)
