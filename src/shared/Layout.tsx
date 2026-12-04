import { useState } from 'react'
import {
  Alert,
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Button,
  ButtonBase,
  Divider,
  Drawer,
  Paper,
  Fab,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Snackbar,
  Typography,
  useMediaQuery,
} from '@mui/material'
import { alpha, useTheme } from '@mui/material/styles'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import GastoRapido from '../features/gastos/GastoRapido'
import PanelDerecho from '../features/panel/PanelDerecho'
import { useAvisos } from '../core/avisos'
import SinConexion from './SinConexion'
import {
  IconoAjustes,
  IconoAsistente,
  IconoCuentas,
  IconoEstrella,
  IconoGastos,
  IconoImportar,
  IconoIngresos,
  IconoInicio,
  IconoMenu,
  IconoMas,
  IconoOjo,
  IconoOjoTachado,
  IconoFlechaIzquierda,
  IconoPresupuestos,
  IconoReportes,
  IconoSuscripciones,
  IconoTransferencias,
} from './Iconos'
import Logo from './Logo'
import { useAccesibilidad } from './accesibilidadContext'
import { ANCHO_MIN_PANEL, useAjustes } from './ajustesStore'
import DialogoEdicion from './DialogoEdicion'
import { useOcultar } from './ocultarStore'
import PanelAjustes from './PanelAjustes'
import { EtiquetaPro } from '../features/suscripcion/SoloPro'
import { usePlan } from '../features/suscripcion/plan'

const ANCHO = '16.5rem'

const grupos: { titulo: string; items: { texto: string; ruta: string; Icono: typeof IconoInicio; pro?: boolean }[] }[] = [
  { titulo: '', items: [{ texto: 'Inicio', ruta: '/inicio', Icono: IconoInicio }] },
  {
    titulo: 'Mi dinero',
    items: [
      { texto: 'Cuentas', ruta: '/cuentas', Icono: IconoCuentas },
      { texto: 'Transferencias', ruta: '/transferencias', Icono: IconoTransferencias },
    ],
  },
  {
    titulo: 'Día a día',
    items: [
      { texto: 'Ingresos', ruta: '/ingresos', Icono: IconoIngresos },
      { texto: 'Gastos', ruta: '/gastos', Icono: IconoGastos },
      { texto: 'Importar', ruta: '/importar', Icono: IconoImportar, pro: true },
    ],
  },
  {
    titulo: 'Planificar',
    items: [
      { texto: 'Pagos fijos', ruta: '/recurrentes', Icono: IconoSuscripciones },
      { texto: 'Límites', ruta: '/presupuestos', Icono: IconoPresupuestos },
    ],
  },
  {
    titulo: 'Análisis',
    items: [
      { texto: 'Reportes', ruta: '/reportes', Icono: IconoReportes, pro: false },
      { texto: 'Asistente', ruta: '/asistente', Icono: IconoAsistente },
    ],
  },
]

// Pestañas fijas abajo en el celular (lo más usado); el resto está en "Menú"
const pestanas = [
  { texto: 'Inicio', ruta: '/inicio', Icono: IconoInicio },
  { texto: 'Gastos', ruta: '/gastos', Icono: IconoGastos },
  { texto: 'Ingresos', ruta: '/ingresos', Icono: IconoIngresos },
  { texto: 'Cuentas', ruta: '/cuentas', Icono: IconoCuentas },
]

// Logo que repite su animación (una vez) cada vez que se lo toca
function LogoToque({ size, toques }: { size: number; toques: number }) {
  return <Logo key={toques} size={size} animado={toques > 0} />
}

function Marca({ onClick }: { onClick?: () => void }) {
  const [toques, setToques] = useState(0)
  return (
    <Box
      component={NavLink}
      to="/inicio"
      onClick={() => {
        setToques((n) => n + 1)
        onClick?.()
      }}
      aria-label="Teconomy, ir al Inicio"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        px: 1,
        py: 1.5,
        mb: 2,
        color: 'inherit',
        textDecoration: 'none',
        borderRadius: 2,
      }}
    >
      <LogoToque size={36} toques={toques} />
      <Typography variant="h6" component="span">
        Teconomy
      </Typography>
    </Box>
  )
}

export default function Layout() {
  const theme = useTheme()
  const movil = useMediaQuery(theme.breakpoints.down('md'))
  const [abierto, setAbierto] = useState(false)
  const { panelVisible, alternarPanel, abrir: abrirAjustes } = useAjustes()
  const { escala } = useAccesibilidad()
  const { pathname } = useLocation()
  const { mensaje, tipo, accion, cerrar } = useAvisos()
  const { oculto, alternar: alternarOculto } = useOcultar()
  const [rapido, setRapido] = useState(false)
  const [toquesLogo, setToquesLogo] = useState(0)
  const { esPro } = usePlan()

  const menu = (
    <Box component="nav" aria-label="Menú principal" sx={{ display: 'flex', flexDirection: 'column', height: '100%', p: 2 }}>
      <Marca onClick={() => setAbierto(false)} />
      <List component="div" sx={{ flexGrow: 1, overflowY: 'auto', minHeight: 0 }}>
        {grupos.map((g, gi) => (
          <Box key={g.items[0].ruta} role="group">
            {/* los grupos se separan con una línea fina, sin títulos (menos texto) */}
            {gi > 0 && <Divider sx={{ my: 1, mx: 1.5 }} />}
            {g.items.map((i) => (
          <ListItemButton
            key={i.ruta}
            component={NavLink}
            to={i.ruta}
            onClick={() => setAbierto(false)}
            sx={{
              borderRadius: 2,
              mb: 0.25,
              py: 0.5,
              minHeight: 44,
              color: 'text.secondary',
              fontWeight: 500,
              transition: 'background-color 0.2s ease, color 0.2s ease',
              '&.active': {
                bgcolor: alpha(theme.palette.primary.main, 0.12),
                color: 'primary.main',
                fontWeight: 600,
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 40, color: 'inherit' }}>
              <i.Icono />
            </ListItemIcon>
            <ListItemText primary={i.texto} slotProps={{ primary: { sx: { fontWeight: 'inherit' } } }} />
            {i.pro && !esPro && <EtiquetaPro />}
          </ListItemButton>
            ))}
          </Box>
        ))}
      </List>
      <ListItemButton
        component={NavLink}
        to="/suscripcion"
        onClick={() => setAbierto(false)}
        sx={{
          borderRadius: 2,
          color: 'text.secondary',
          fontWeight: 500,
          mb: 0.5,
          flexGrow: 0,
          '&.active': { bgcolor: alpha(theme.palette.primary.main, 0.12), color: 'primary.main', fontWeight: 600 },
        }}
      >
        <ListItemIcon sx={{ minWidth: 40, color: 'inherit' }}>
          <IconoEstrella />
        </ListItemIcon>
        <ListItemText
          primary="Tu plan"
          secondary={esPro ? 'Pro' : 'Gratis'}
          slotProps={{ primary: { sx: { fontWeight: 'inherit' } } }}
        />
      </ListItemButton>
      <ListItemButton
        onClick={alternarOculto}
        aria-pressed={oculto}
        sx={{ borderRadius: 2, color: 'text.secondary', fontWeight: 500, mb: 0.5, flexGrow: 0 }}
      >
        <ListItemIcon sx={{ minWidth: 40, color: 'inherit' }}>{oculto ? <IconoOjo /> : <IconoOjoTachado />}</ListItemIcon>
        <ListItemText
          primary={oculto ? 'Mostrar montos' : 'Ocultar montos'}
          slotProps={{ primary: { sx: { fontWeight: 'inherit' } } }}
        />
      </ListItemButton>
      <ListItemButton
        onClick={() => {
          setAbierto(false)
          abrirAjustes()
        }}
        sx={{ borderRadius: 2, color: 'text.secondary', fontWeight: 500, flexGrow: 0 }}
      >
        <ListItemIcon sx={{ minWidth: 40, color: 'inherit' }}>
          <IconoAjustes />
        </ListItemIcon>
        <ListItemText primary="Ajustes" slotProps={{ primary: { sx: { fontWeight: 'inherit' } } }} />
      </ListItemButton>
    </Box>
  )

  const papelDrawer = {
    '& .MuiDrawer-paper': {
      width: ANCHO,
      boxSizing: 'border-box',
      borderRight: `1px solid ${theme.palette.divider}`,
      bgcolor: 'background.paper',
    },
  }

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', '@supports (height: 100dvh)': { minHeight: '100dvh' } }}>
      {movil ? (
        <Drawer
          variant="temporary"
          open={abierto}
          onClose={() => setAbierto(false)}
          slotProps={{ root: { keepMounted: true } }}
          sx={papelDrawer}
        >
          {menu}
        </Drawer>
      ) : (
        <Drawer variant="permanent" sx={{ width: ANCHO, flexShrink: 0, ...papelDrawer }}>
          {menu}
        </Drawer>
      )}

      <Box component="main" sx={{ flexGrow: 1, minWidth: 0 }}>
        {movil && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              px: 2,
              py: 1,
              bgcolor: 'background.paper',
              borderBottom: `1px solid ${theme.palette.divider}`,
            }}
          >
            <Button
              onClick={() => setAbierto(true)}
              aria-label="Abrir el menú"
              startIcon={<IconoMenu />}
              variant="outlined"
              color="inherit"
              sx={{ borderColor: 'divider', fontWeight: 600, minHeight: 40, px: 1.5 }}
            >
              Menú
            </Button>
            <Box
              component={NavLink}
              to="/inicio"
              onClick={() => setToquesLogo((n) => n + 1)}
              aria-label="Teconomy, ir al Inicio"
              sx={{ flexGrow: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, color: 'inherit', textDecoration: 'none' }}
            >
              <LogoToque size={26} toques={toquesLogo} />
              <Typography variant="h6" component="span">
                Teconomy
              </Typography>
            </Box>
            <IconButton
              onClick={alternarOculto}
              aria-label={oculto ? 'Mostrar montos' : 'Ocultar montos'}
              aria-pressed={oculto}
            >
              {oculto ? <IconoOjo /> : <IconoOjoTachado />}
            </IconButton>
            <IconButton onClick={abrirAjustes} aria-label="Ajustes">
              <IconoAjustes />
            </IconButton>
          </Box>
        )}
        <Box sx={{ maxWidth: 1100, mx: 'auto', p: { xs: 2, md: 5 }, pb: { xs: 'calc(168px + env(safe-area-inset-bottom))', md: 5 } }}>
          {/* key = ruta: cada pantalla entra con un fundido suave al navegar */}
          <SinConexion />
          <Box key={`${pathname}-${oculto}`} sx={{ animation: 'fadeUp 0.35s cubic-bezier(0.2, 0.8, 0.2, 1) backwards' }}>
            <Outlet />
          </Box>
        </Box>
      </Box>

      {/* Panel derecho: solo aparece en pantallas anchas */}
      {panelVisible && (
      <Box
        component="aside"
        sx={{
          display: 'none',
          [`@media (min-width: ${ANCHO_MIN_PANEL[escala]}px)`]: { display: 'block' },
          width: '20rem',
          flexShrink: 0,
          position: 'sticky',
          top: 0,
          alignSelf: 'flex-start',
          height: '100vh',
          overflowY: 'auto',
          p: 2,
          borderLeft: `1px solid ${theme.palette.divider}`,
        }}
      >
        <PanelDerecho key={String(oculto)} />
      </Box>
      )}

      {/* Pestaña para volver a mostrar el panel (con el panel abierto, "Ocultar" está arriba del panel) */}
      {!panelVisible && (
        <ButtonBase
          onClick={alternarPanel}
          aria-label="Mostrar el resumen"
          aria-expanded={false}
          sx={{
            display: 'none',
            [`@media (min-width: ${ANCHO_MIN_PANEL[escala]}px)`]: { display: 'flex' },
            position: 'fixed',
            top: '50%',
            right: 0,
            transform: 'translateY(-50%)',
            zIndex: theme.zIndex.appBar,
            flexDirection: 'column',
            alignItems: 'center',
            gap: 1,
            py: 2,
            px: 0.75,
            borderRadius: '12px 0 0 12px',
            bgcolor: 'background.paper',
            border: `1px solid ${theme.palette.divider}`,
            borderRight: 0,
            color: 'text.secondary',
            boxShadow: 1,
            fontWeight: 600,
            fontSize: '0.875rem',
            transition: 'background-color 0.2s ease, color 0.2s ease',
            '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.12), color: 'primary.main' },
          }}
        >
          <IconoFlechaIzquierda fontSize="small" />
          <Box component="span" sx={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
            Ver resumen
          </Box>
        </ButtonBase>
      )}

      {/* Anotar un gasto desde cualquier pantalla (en Inicio ya están los botones grandes) */}
      {pathname !== '/inicio' && !(movil && pathname === '/gastos') && pathname !== '/asistente' && pathname !== '/importar' && (
        <Fab
          color="secondary"
          variant="extended"
          onClick={() => setRapido(true)}
          aria-label="Anotar un gasto rápido"
          sx={{
            position: 'fixed',
            bottom: movil ? 80 : 24,
            right: movil ? 16 : 24,
            zIndex: theme.zIndex.fab,
            [`@media (min-width: ${ANCHO_MIN_PANEL[escala]}px)`]: {
              right: panelVisible ? 'calc(20rem + 24px)' : 24,
            },
          }}
        >
          <IconoMas sx={{ mr: 1 }} />
          Anotar gasto
        </Fab>
      )}
      <DialogoEdicion titulo="Anotar un gasto" abierto={rapido} onCerrar={() => setRapido(false)}>
        {rapido && <GastoRapido onTerminar={() => setRapido(false)} />}
      </DialogoEdicion>

      {movil && (
        <Paper
          component="nav"
          aria-label="Secciones principales"
          square
          sx={{ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: theme.zIndex.appBar, borderLeft: 0, borderRight: 0, borderBottom: 0 }}
        >
          <BottomNavigation
            showLabels
            value={pestanas.find((p) => pathname.startsWith(p.ruta))?.ruta ?? false}
            sx={{ height: 64, bgcolor: 'transparent', '& .MuiBottomNavigationAction-root': { minWidth: 0, px: 0.5, color: 'text.secondary' }, '& .Mui-selected': { color: 'primary.main' }, '& .MuiBottomNavigationAction-label': { fontSize: '0.75rem', fontWeight: 600 } }}
          >
            {pestanas.map((p) => (
              <BottomNavigationAction key={p.ruta} value={p.ruta} label={p.texto} icon={<p.Icono />} component={NavLink} to={p.ruta} />
            ))}
            <BottomNavigationAction label="Menú" icon={<IconoMenu />} onClick={() => setAbierto(true)} />
          </BottomNavigation>
        </Paper>
      )}

      <PanelAjustes />

      <Snackbar
        open={Boolean(mensaje)}
        autoHideDuration={accion ? 10000 : tipo === 'error' ? 7000 : 5000}
        onClose={(_, motivo) => {
          if (motivo !== 'clickaway') cerrar()
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={tipo === 'error' ? 'warning' : tipo === 'exito' ? 'success' : 'info'}
          variant="filled"
          onClose={cerrar}
          action={
            accion ? (
              <Button
                color="inherit"
                size="small"
                sx={{ fontWeight: 700, textDecoration: 'underline' }}
                onClick={() => {
                  accion.ejecutar()
                }}
              >
                {accion.texto}
              </Button>
            ) : undefined
          }
          sx={{ width: '100%', alignItems: 'center' }}
        >
          {mensaje}
        </Alert>
      </Snackbar>
    </Box>
  )
}
