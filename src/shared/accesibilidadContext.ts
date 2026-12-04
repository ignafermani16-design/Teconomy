import { createContext, useContext } from 'react'
import type { Escala } from '../theme'

interface AccesibilidadValue {
  escala: Escala
  setEscala: (e: Escala) => void
  contraste: boolean
  alternarContraste: () => void
  animarSiempre: boolean // mantener las animaciones aunque el dispositivo pida menos movimiento
  alternarAnimar: () => void
}

export const AccesibilidadContext = createContext<AccesibilidadValue>({
  escala: 'normal',
  setEscala: () => {},
  contraste: false,
  alternarContraste: () => {},
  animarSiempre: false,
  alternarAnimar: () => {},
})

export const useAccesibilidad = () => useContext(AccesibilidadContext)
