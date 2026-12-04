import { useMemo, useState, type ReactNode } from 'react'
import { CssBaseline, ThemeProvider } from '@mui/material'
import { crearTema, type Escala, type Modo } from '../theme'
import { AccesibilidadContext } from './accesibilidadContext'
import { ModoContext } from './modoContext'
import { animarSiempreGuardado, CLAVE_ANIMAR, marcarAnimar } from './movimiento'

const CLAVE = 'teconomy-modo'
const CLAVE_ESCALA = 'teconomy-escala'
const CLAVE_CONTRASTE = 'teconomy-contraste'

// Usa lo que el usuario eligió; si nunca eligió, el modo del sistema operativo
function modoInicial(): Modo {
  try {
    const guardado = localStorage.getItem(CLAVE)
    if (guardado === 'light' || guardado === 'dark') return guardado
  } catch {
    /* sin acceso a localStorage: seguimos con el modo del sistema */
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function escalaInicial(): Escala {
  try {
    const g = localStorage.getItem(CLAVE_ESCALA)
    if (g === 'normal' || g === 'grande' || g === 'muygrande') return g
  } catch {
    /* sin acceso: tamaño normal */
  }
  return 'normal'
}

function contrasteInicial(): boolean {
  try {
    return localStorage.getItem(CLAVE_CONTRASTE) === 'si'
  } catch {
    return false
  }
}

function guardar(clave: string, valor: string) {
  try {
    localStorage.setItem(clave, valor)
  } catch {
    /* si no se puede guardar, el cambio vale solo para esta sesión */
  }
}

export default function Tema({ children }: { children: ReactNode }) {
  const [modo, setModo] = useState<Modo>(modoInicial)
  const [escala, setEscalaState] = useState<Escala>(escalaInicial)
  const [contraste, setContraste] = useState(contrasteInicial)
  const [animarSiempre, setAnimarSiempre] = useState(() => {
    const v = animarSiempreGuardado()
    marcarAnimar(v)
    return v
  })
  const tema = useMemo(() => crearTema(modo, { escala, contraste }), [modo, escala, contraste])

  const alternar = () => {
    const nuevo: Modo = modo === 'dark' ? 'light' : 'dark'
    setModo(nuevo)
    guardar(CLAVE, nuevo)
  }

  const setEscala = (e: Escala) => {
    setEscalaState(e)
    guardar(CLAVE_ESCALA, e)
  }

  const alternarContraste = () => {
    const nuevo = !contraste
    setContraste(nuevo)
    guardar(CLAVE_CONTRASTE, nuevo ? 'si' : 'no')
  }

  const alternarAnimar = () => {
    const nuevo = !animarSiempre
    setAnimarSiempre(nuevo)
    marcarAnimar(nuevo)
    guardar(CLAVE_ANIMAR, nuevo ? 'si' : 'no')
  }

  return (
    <ModoContext.Provider value={{ modo, alternar }}>
      <AccesibilidadContext.Provider value={{ escala, setEscala, contraste, alternarContraste, animarSiempre, alternarAnimar }}>
        <ThemeProvider theme={tema}>
          <CssBaseline enableColorScheme />
          {children}
        </ThemeProvider>
      </AccesibilidadContext.Provider>
    </ModoContext.Provider>
  )
}
