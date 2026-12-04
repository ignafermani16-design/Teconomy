import { createTheme } from '@mui/material/styles'

export type Modo = 'light' | 'dark'

export const FUENTE_APP =
  '"Inter Variable", "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

export type Escala = 'normal' | 'grande' | 'muygrande'
export const FACTOR_ESCALA: Record<Escala, number> = { normal: 1, grande: 1.18, muygrande: 1.36 }

export interface OpcionesTema {
  escala?: Escala
  contraste?: boolean // modo de alto contraste: textos más oscuros/claros y bordes marcados
}

export function crearTema(modo: Modo, { escala = 'normal', contraste = false }: OpcionesTema = {}) {
  const oscuro = modo === 'dark'

  return createTheme({
    palette: {
      mode: modo,
      primary: { main: contraste ? (oscuro ? '#a9cdf8' : '#0b3d7a') : oscuro ? '#6da7ec' : '#1c5cab' },
      secondary: { main: '#c94e1a' },
      error: { main: contraste ? (oscuro ? '#ff9a9a' : '#a31515') : oscuro ? '#e66767' : '#d03b3b' },
      warning: { main: '#fab219' },
      success: { main: '#0ca30c' },
      background: oscuro
        ? { default: '#0f0f0f', paper: '#1a1a19' }
        : { default: '#efece5', paper: '#faf8f4' },
      text: contraste
        ? oscuro
          ? { primary: '#ffffff', secondary: '#f0efec' }
          : { primary: '#000000', secondary: '#1f2328' }
        : oscuro
          ? { primary: '#f0efec', secondary: '#c3c2b7' }
          : { primary: '#26231e', secondary: '#5c564d' },
      divider: contraste ? (oscuro ? '#9a9a94' : '#4b5563') : oscuro ? '#2c2c2a' : '#e3dfd6',
    },
    shape: { borderRadius: 12 },
    typography: {
      fontFamily: FUENTE_APP,
      h4: { fontWeight: 700, letterSpacing: '-0.02em', '@media (max-width:599.95px)': { fontSize: '1.65rem' } },
      h5: { fontWeight: 700, letterSpacing: '-0.01em' },
      h6: { fontWeight: 600 },
      button: { textTransform: 'none', fontWeight: 600 },
    },
    components: {
      MuiCssBaseline: {
        // Animaciones globales (sutiles) y respeto por "reducir movimiento" del sistema
        styleOverrides: `
          html { font-size: ${FACTOR_ESCALA[escala] * 100}%; }
          @media (max-width: 599.95px) { html { font-size: ${escala === 'normal' ? 93.75 : FACTOR_ESCALA[escala] * 100}%; } }
          :focus-visible { outline: 3px solid ${contraste ? (oscuro ? '#ffd24a' : '#b45309') : oscuro ? '#6da7ec' : '#1c5cab'}; outline-offset: 2px; }
          @keyframes fadeUp { from { opacity: 0; transform: translateY(10px); } }
          @keyframes fadeIn { from { opacity: 0; } }
          @keyframes crecerBarra { from { transform: translateX(-100%); } }
          body { transition: background-color 0.3s ease, color 0.3s ease; }
          @media (prefers-reduced-motion: reduce) {
            :root:not([data-animar]) *, :root:not([data-animar]) *::before, :root:not([data-animar]) *::after {
              animation-duration: 0.01ms !important;
              animation-delay: 0ms !important;
              transition-duration: 0.01ms !important;
            }
          }
        `,
      },
      MuiPaper: {
        styleOverrides: {
          root: ({ theme }) => ({
            backgroundImage: 'none',
            border: `1px solid ${theme.palette.divider}`,
            boxShadow: oscuro ? 'none' : '0 1px 2px rgba(60, 50, 30, 0.05), 0 8px 24px rgba(60, 50, 30, 0.04)',
            transition: 'background-color 0.3s ease, border-color 0.3s ease',
          }),
        },
      },
      MuiAlert: {
        styleOverrides: {
          // los avisos informativos usan el azul de la app en vez del celeste de fábrica
          root: ({ ownerState, theme }) =>
            ownerState.severity === 'info' && (ownerState.variant ?? 'standard') === 'standard'
              ? {
                  backgroundColor: oscuro ? 'rgba(109, 167, 236, 0.14)' : '#e6eef8',
                  color: theme.palette.text.primary,
                  '& .MuiAlert-icon': { color: theme.palette.primary.main },
                }
              : {},
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            borderRadius: 10,
            minHeight: 40,
            transition:
              'background-color 0.2s ease, box-shadow 0.2s ease, transform 0.1s ease',
            '&:active': { transform: 'scale(0.97)' },
          },
        },
      },
      MuiToggleButton: {
        styleOverrides: { root: { textTransform: 'none', fontWeight: 600 } },
      },
      MuiTableCell: {
        styleOverrides: {
          body: { fontSize: '0.95rem', fontVariantNumeric: 'tabular-nums', padding: '14px 10px', '&:first-of-type': { paddingLeft: 20 }, '&:last-of-type': { paddingRight: 12 } },
          head: ({ theme }) => ({
            color: theme.palette.text.secondary,
            fontWeight: 600,
            fontSize: '0.8rem',
            backgroundColor: 'transparent',
            padding: '12px 10px',
            '&:first-of-type': { paddingLeft: 20 },
            '&:last-of-type': { paddingRight: 12 },
          }),
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: {
            '&:last-child td': { borderBottom: 0 },
          },
        },
      },
    },
  })
}
