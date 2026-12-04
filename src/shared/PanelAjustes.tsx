import { useRef, useState, type ReactNode } from 'react'
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Drawer,
  FormControlLabel,
  IconButton,
  Stack,
  Switch,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import { useAuth } from '../features/auth/authContext'
import { useAvisos } from '../core/avisos'
import { cargarTodo } from '../core/datosNube'
import { aplicarRestauracion, leerExistente, prepararRestauracion, totalAAgregar, type Plan } from '../core/restaurar'
import { useAccesibilidad } from './accesibilidadContext'
import { ANCHO_MIN_PANEL, useAjustes } from './ajustesStore'
import { descargarCopia, descargarCsv } from './exportar'
import { IconoCerrar, IconoLuna, IconoSalir } from './Iconos'
import FormularioSugerencia from './FormularioSugerencia'
import InstalarApp from './InstalarApp'
import { useInstalar } from './useInstalar'
import { useModo } from './modoContext'

function Seccion({ titulo, ayuda, children }: { titulo: string; ayuda?: string; children: ReactNode }) {
  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 700 }}>
        {titulo}
      </Typography>
      {ayuda && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          {ayuda}
        </Typography>
      )}
      {children}
    </Box>
  )
}

const TAMANOS = [
  { valor: 'normal', etiqueta: 'Normal', px: 16 },
  { valor: 'grande', etiqueta: 'Grande', px: 22 },
  { valor: 'muygrande', etiqueta: 'Muy grande', px: 28 },
] as const

// Panel que se abre con la tuerca: tamaño de letra, contraste, modo oscuro, panel de resumen y cuenta
export default function PanelAjustes() {
  const { abierto, cerrar, panelVisible, alternarPanel } = useAjustes()
  const { escala, setEscala, contraste, alternarContraste, animarSiempre, alternarAnimar } = useAccesibilidad()
  const enApp = useInstalar().instalada
  const { modo, alternar } = useModo()
  const { configurado, user, cerrarSesion } = useAuth()
  const { avisar, informar } = useAvisos()
  const archivo = useRef<HTMLInputElement>(null)
  const [plan, setPlan] = useState<Plan | null>(null)
  const [restaurando, setRestaurando] = useState(false)

  const elegirArchivo = async (f: File | undefined) => {
    if (archivo.current) archivo.current.value = ''
    if (!f) return
    let json: unknown
    try {
      json = JSON.parse(await f.text())
    } catch {
      avisar('No pudimos leer ese archivo. Tiene que ser la copia completa (.json) que descargaste desde acá.')
      return
    }
    const r = prepararRestauracion(json, leerExistente())
    if ('error' in r) return avisar(r.error)
    setPlan(r.plan)
  }

  const confirmarRestaurar = async () => {
    if (!plan || !user) return
    setRestaurando(true)
    const error = await aplicarRestauracion(plan)
    if (error) {
      setRestaurando(false)
      return avisar(error)
    }
    await cargarTodo(user.id, true)
    setRestaurando(false)
    informar(`Listo: se agregaron ${totalAAgregar(plan)} registros de tu copia.`, undefined, 'exito')
    setPlan(null)
  }

  return (
    <Drawer
      anchor="right"
      open={abierto}
      onClose={cerrar}
      slotProps={{ paper: { sx: { width: 'min(100%, 26rem)', p: 3 }, 'aria-label': 'Ajustes' } }}
    >
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h5" component="h2">
          Ajustes
        </Typography>
        <IconButton onClick={cerrar} aria-label="Cerrar ajustes">
          <IconoCerrar />
        </IconButton>
      </Stack>

      {!enApp && (
        <Seccion titulo="Instalar la app" ayuda="Tenela con su propio ícono en el celular o en la computadora, y que se abra en su ventana.">
          <InstalarApp />
        </Seccion>
      )}

      <Seccion titulo="Tamaño de letra" ayuda="Elegí el tamaño que te resulte más cómodo para leer.">
        <ToggleButtonGroup
          exclusive
          fullWidth
          value={escala}
          onChange={(_, v) => v && setEscala(v)}
          aria-label="Tamaño de letra"
        >
          {TAMANOS.map((t) => (
            <ToggleButton
              key={t.valor}
              value={t.valor}
              aria-label={`Letra ${t.etiqueta.toLowerCase()}`}
              sx={{ flexDirection: 'column', py: 1, gap: 0.25 }}
            >
              <Box component="span" sx={{ fontSize: t.px, fontWeight: 700, lineHeight: 1.2 }}>
                A
              </Box>
              <Box component="span" sx={{ fontSize: 12 }}>
                {t.etiqueta}
              </Box>
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <Typography sx={{ mt: 1.5, p: 1.5, borderRadius: 2, border: 1, borderColor: 'divider' }}>
          Así se va a ver el texto de la aplicación.
        </Typography>
      </Seccion>

      <Seccion titulo="Animaciones">
        <FormControlLabel
          control={<Switch checked={animarSiempre} onChange={alternarAnimar} />}
          label="Mostrar animaciones"
          sx={{ display: 'flex', ml: 0, mb: 0.5 }}
        />
        <Typography variant="body2" color="text.secondary">
          Son movimientos cortos y suaves. Si te molestan o te marean, apagalo y la app queda quieta.
        </Typography>
      </Seccion>

      <Seccion titulo="Colores">
        <FormControlLabel
          control={<Switch checked={contraste} onChange={alternarContraste} />}
          label="Alto contraste (letras más oscuras y bordes marcados)"
          sx={{ display: 'flex', ml: 0, mb: 1 }}
        />
        <FormControlLabel
          control={<Switch checked={modo === 'dark'} onChange={alternar} />}
          label={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <IconoLuna fontSize="small" />
              Modo oscuro
            </Box>
          }
          sx={{ display: 'flex', ml: 0 }}
        />
      </Seccion>

      {/* Solo se ofrece donde el panel de resumen entra (pantallas anchas) */}
      <Box
        sx={{
          display: 'none',
          [`@media (min-width: ${ANCHO_MIN_PANEL[escala]}px)`]: { display: 'block' },
        }}
      >
        <Seccion titulo="Panel de resumen" ayuda="La columna de la derecha con tu saldo, tus próximos pagos y el dólar.">
          <FormControlLabel
            control={<Switch checked={panelVisible} onChange={alternarPanel} />}
            label="Mostrar el panel de resumen"
            sx={{ display: 'flex', ml: 0 }}
          />
        </Seccion>
      </Box>

      <Seccion
        titulo="Mis datos"
        ayuda="Descargá una copia de lo que cargaste. La planilla se abre en Excel; la copia completa sirve para guardarla."
      >
        <Stack spacing={1.5}>
          <Button variant="outlined" onClick={descargarCsv} sx={{ minHeight: 44 }}>
            Descargar planilla (Excel / CSV)
          </Button>
          <Button variant="outlined" onClick={descargarCopia} sx={{ minHeight: 44 }}>
            Descargar copia completa
          </Button>
          {configurado && user && (
            <>
              <Button variant="outlined" onClick={() => archivo.current?.click()} sx={{ minHeight: 44 }}>
                Restaurar desde una copia
              </Button>
              <input ref={archivo} type="file" accept=".json,application/json" hidden onChange={(e) => elegirArchivo(e.target.files?.[0])} />
            </>
          )}
        </Stack>
      </Seccion>

      {configurado && user && (
        <Seccion titulo="Sugerencias" ayuda="¿Algo que no se entiende o que te gustaría que tenga? Contanos: leemos todo.">
          <FormularioSugerencia />
        </Seccion>
      )}

      {configurado && user && (
        <>
          <Divider sx={{ mb: 2 }} />
          <Seccion titulo="Mi cuenta">
            <Typography color="text.secondary" sx={{ mb: 1.5, overflowWrap: 'anywhere' }}>
              {user.email}
            </Typography>
            <Button
              variant="outlined"
              color="error"
              startIcon={<IconoSalir />}
              onClick={() => {
                cerrar()
                void cerrarSesion()
              }}
              sx={{ minHeight: 44 }}
            >
              Cerrar sesión
            </Button>
          </Seccion>
        </>
      )}
      <Dialog open={!!plan} onClose={() => !restaurando && setPlan(null)} fullWidth maxWidth="xs">
        <DialogTitle>Restaurar desde una copia</DialogTitle>
        <DialogContent>
          {plan && totalAAgregar(plan) > 0 ? (
            <DialogContentText>
              Se van a agregar {totalAAgregar(plan)} registros que todavía no tenés cargados
              {plan.yaExistian > 0 ? ` (${plan.yaExistian} ya estaban y se saltean)` : ''}
              {plan.descartados > 0 ? `. ${plan.descartados} tenían datos inválidos y se ignoran` : ''}. No se borra ni se
              modifica nada de lo que ya tenés.
            </DialogContentText>
          ) : (
            <DialogContentText>No hay nada nuevo para agregar: todo lo de esa copia ya está cargado.</DialogContentText>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPlan(null)} disabled={restaurando}>
            {plan && totalAAgregar(plan) > 0 ? 'Cancelar' : 'Cerrar'}
          </Button>
          {plan && totalAAgregar(plan) > 0 && (
            <Button variant="contained" onClick={confirmarRestaurar} disabled={restaurando}>
              {restaurando ? 'Restaurando…' : 'Restaurar'}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Drawer>
  )
}
