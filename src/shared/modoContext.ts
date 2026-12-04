import { createContext, useContext } from 'react'
import type { Modo } from '../theme'

interface ModoContextValue {
  modo: Modo
  alternar: () => void
}

export const ModoContext = createContext<ModoContextValue>({ modo: 'light', alternar: () => {} })

export const useModo = () => useContext(ModoContext)
