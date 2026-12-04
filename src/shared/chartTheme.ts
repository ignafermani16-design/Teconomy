import { useTheme } from '@mui/material/styles'
import { hayMontosOcultos } from './format'

export interface ColoresGrafico {
  serie1: string // ingresos / serie única
  serie2: string // gastos
  tintaPrimaria: string
  tintaSecundaria: string
  grilla: string
  base: string
  positivo: string
  negativo: string
  hover: string
}

// Paletas validadas (azul + naranja) para cada modo
const CLARO: ColoresGrafico = {
  serie1: '#2a78d6',
  serie2: '#eb6834',
  tintaPrimaria: '#1f2328',
  tintaSecundaria: '#5b6470',
  grilla: '#e5e7eb',
  base: '#c3c2b7',
  positivo: '#006300',
  negativo: '#d03b3b',
  hover: 'rgba(11, 11, 11, 0.05)',
}

const OSCURO: ColoresGrafico = {
  serie1: '#3987e5',
  serie2: '#d95926',
  tintaPrimaria: '#f0efec',
  tintaSecundaria: '#c3c2b7',
  grilla: '#2c2c2a',
  base: '#383835',
  positivo: '#0ca30c',
  negativo: '#e66767',
  hover: 'rgba(255, 255, 255, 0.06)',
}

// Devuelve los colores del gráfico según el modo (claro/oscuro) actual
export function useColores(): ColoresGrafico {
  const tema = useTheme()
  const base = tema.palette.mode === 'dark' ? OSCURO : CLARO
  // los textos y la grilla siguen al tema (así también funciona el modo de alto contraste)
  return {
    ...base,
    tintaPrimaria: tema.palette.text.primary,
    tintaSecundaria: tema.palette.text.secondary,
    grilla: tema.palette.divider,
  }
}

// El texto de los gráficos hereda la fuente de la app
export const FUENTE = 'inherit'

// 1500 -> "1,5 mil", 2.300.000 -> "2,3 M"
const formatoCompacto = new Intl.NumberFormat('es-AR', { notation: 'compact', maximumFractionDigits: 1 })
export const compacto = { format: (n: number) => (hayMontosOcultos() ? '••' : formatoCompacto.format(n)) }
