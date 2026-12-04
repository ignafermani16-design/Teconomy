import { useEffect, useMemo, useRef, useState } from 'react'
import { Accordion, AccordionDetails, AccordionSummary, Box, Button, Chip, IconButton, Paper, Stack, TextField, Typography } from '@mui/material'
import { alpha, useTheme } from '@mui/material/styles'
import { Link as RouterLink } from 'react-router-dom'
import {
  GRUPOS,
  INICIALES,
  PREGUNTAS,
  buscarPregunta,
  preguntaPorId,
  type Contexto,
  type Pregunta,
  type Respuesta,
} from '../../core/asistente'
import { useAvisos } from '../../core/avisos'
import { enviarSugerencia } from '../../core/sugerencias'
import { configurado } from '../../core/supabase'
import { hoyISO } from '../../shared/fechas'
import { IconoEnviar } from '../../shared/Iconos'
import Logo from '../../shared/Logo'
import { reducirMovimiento } from '../../shared/movimiento'
import TituloPagina from '../../shared/TituloPagina'
import { useCuentasStore } from '../cuentas/cuentasStore'
import { useSaldos } from '../cuentas/useSaldos'
import { useGastosStore } from '../gastos/gastosStore'
import { useIngresosStore } from '../ingresos/ingresosStore'
import { useTransferenciasStore } from '../transferencias/transferenciasStore'
import { usePresupuestosStore } from '../presupuestos/presupuestosStore'
import { useGastosConProyeccion } from '../recurrentes/proyeccion'
import { useRecurrentesStore } from '../recurrentes/recurrentesStore'

type Mensaje =
  | { clave: number; rol: 'yo'; texto: string }
  | { clave: number; rol: 'asistente'; respuesta: Respuesta; chips: Pregunta[]; noEntendi?: string }

const MAX_MENSAJES = 40

export default function AsistentePage() {
  const tema = useTheme()
  const cuentas = useCuentasStore((s) => s.cuentas)
  const { saldos } = useSaldos()
  const gastos = useGastosStore((s) => s.gastos)
  const ingresos = useIngresosStore((s) => s.ingresos)
  const transferencias = useTransferenciasStore((s) => s.transferencias)
  const presupuestos = usePresupuestosStore((s) => s.presupuestos)
  const recurrentes = useRecurrentesStore((s) => s.recurrentes)
  const { todos } = useGastosConProyeccion()

  const ctx: Contexto = useMemo(() => {
    const hoy = hoyISO()
    return { hoy, cuentas, saldos, gastos, ingresos, transferencias, presupuestos, recurrentes, proximos: todos.filter((g) => g.fecha > hoy) }
  }, [cuentas, saldos, gastos, ingresos, transferencias, presupuestos, recurrentes, todos])

  const clave = useRef(1)
  const [mensajes, setMensajes] = useState<Mensaje[]>(() => [
    {
      clave: 0,
      rol: 'asistente',
      respuesta: { parrafos: ['¡Hola! Soy el asistente de Teconomy. Te cuento cosas de tu dinero con tus propios datos y te explico cómo usar la app. Elegí una pregunta o escribí la tuya:'] },
      chips: INICIALES.map((id) => preguntaPorId(id)!),
    },
  ])
  const [texto, setTexto] = useState('')
  const [todas, setTodas] = useState(false)
  const ultimoRef = useRef<HTMLDivElement>(null)
  const primera = useRef(true)

  useEffect(() => {
    if (primera.current) {
      primera.current = false
      return
    }
    ultimoRef.current?.scrollIntoView({ block: 'start', behavior: reducirMovimiento() ? 'auto' : 'smooth' })
  }, [mensajes.length])

  const preguntar = (entrada: string) => {
    const t = entrada.trim()
    if (!t) return
    const { pregunta, parecidas, entrada: limpia } = buscarPregunta(t)
    let respuesta: Respuesta
    let chips: Pregunta[]
    let noEntendi: string | undefined
    if (pregunta) {
      respuesta = pregunta.responder(ctx, limpia)
      const rel = (respuesta.sugerencias ?? []).map((id) => preguntaPorId(id)).filter((p): p is Pregunta => !!p)
      chips = rel.length > 0 ? rel.slice(0, 3) : parecidas
    } else {
      respuesta = {
        parrafos: ['No estoy seguro de haber entendido. Todavía no sé responder todo, pero puedo ayudarte con cosas como estas:'],
      }
      chips = parecidas.length > 0 ? parecidas : INICIALES.slice(0, 4).map((id) => preguntaPorId(id)!)
      noEntendi = t
    }
    setMensajes((m) =>
      [...m, { clave: clave.current++, rol: 'yo' as const, texto: t }, { clave: clave.current++, rol: 'asistente' as const, respuesta, chips, noEntendi }].slice(-MAX_MENSAJES),
    )
    setTexto('')
    setTodas(false)
  }

  const ultimo = mensajes[mensajes.length - 1]

  return (
    <Stack spacing={2}>
      <TituloPagina
        titulo="Asistente"
        ayuda="Responde con tus propios datos usando reglas simples. No usa inteligencia artificial externa ni manda tu información a ningún servidor."
      />
      <Typography variant="body2" color="text.secondary">
        Pregunta por tus gastos, límites o pagos, o cómo se usa la app. Los números salen de lo que cargaste.
      </Typography>

      <Stack spacing={1.5} role="log" aria-live="polite" aria-label="Conversación con el asistente">
        {mensajes.map((m) =>
          m.rol === 'yo' ? (
            <Box key={m.clave} sx={{ alignSelf: 'flex-end', maxWidth: '85%', animation: 'fadeUp 0.25s ease backwards' }}>
              <Paper sx={{ px: 1.75, py: 1, bgcolor: alpha(tema.palette.primary.main, tema.palette.mode === 'dark' ? 0.25 : 0.12), borderColor: alpha(tema.palette.primary.main, 0.3), borderRadius: '16px 16px 4px 16px' }}>
                <Typography sx={{ overflowWrap: 'anywhere' }}>{m.texto}</Typography>
              </Paper>
            </Box>
          ) : (
            <Stack key={m.clave} ref={m === ultimo ? ultimoRef : undefined} direction="row" spacing={1} sx={{ alignItems: 'flex-start', maxWidth: { xs: '100%', sm: '92%' }, animation: 'fadeUp 0.25s ease backwards', scrollMarginTop: 12 }}>
              <Box sx={{ pt: 0.5 }}>
                <Logo size={28} />
              </Box>
              <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                <Paper sx={{ px: 1.75, py: 1.25, borderRadius: '4px 16px 16px 16px' }}>
                  <Stack spacing={1}>
                    {m.respuesta.parrafos.map((p, i) => (
                      <Typography key={i} sx={{ overflowWrap: 'anywhere' }}>
                        {p}
                      </Typography>
                    ))}
                    {m.respuesta.filas && (
                      <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 0.5 }}>
                        {m.respuesta.filas.map((f, i) => (
                          <Stack key={i} direction="row" sx={{ justifyContent: 'space-between', gap: 2, py: 0.5, alignItems: 'baseline' }}>
                            <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                              {f.izq}
                            </Typography>
                            <Typography variant="body2" sx={{ fontWeight: 600, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                              {f.der}
                            </Typography>
                          </Stack>
                        ))}
                      </Box>
                    )}
                    {m.noEntendi && configurado && <MandarPregunta texto={m.noEntendi} />}
                    {m.respuesta.enlace && (
                      <Box>
                        <Button size="small" component={RouterLink} to={m.respuesta.enlace.ruta} sx={{ px: 0, minHeight: 36 }}>
                          {m.respuesta.enlace.texto} →
                        </Button>
                      </Box>
                    )}
                  </Stack>
                </Paper>
                {m === ultimo && m.chips.length > 0 && (
                  <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mt: 1 }}>
                    {m.chips.map((p) => (
                      <Chip key={p.id} label={p.texto} onClick={() => preguntar(p.texto)} clickable color="primary" variant="outlined" sx={{ height: 'auto', minHeight: 36, py: 0.5, '& .MuiChip-label': { whiteSpace: 'normal' } }} />
                    ))}
                  </Stack>
                )}
              </Box>
            </Stack>
          ),
        )}
      </Stack>

      <Box
        sx={{
          position: 'sticky',
          bottom: { xs: 64, md: 0 },
          zIndex: 2,
          bgcolor: 'background.default',
          pt: 1,
          pb: { xs: 1, md: 2 },
        }}
      >
        {todas && (
          <Paper sx={{ mb: 1, maxHeight: '50vh', overflowY: 'auto' }}>
            {GRUPOS.map((g, gi) => (
              <Accordion key={g} defaultExpanded={gi === 0} disableGutters elevation={0} square sx={{ '&:before': { display: 'none' }, bgcolor: 'transparent', border: 0, borderBottom: gi < GRUPOS.length - 1 ? 1 : 0, borderColor: 'divider' }}>
                <AccordionSummary expandIcon={<span aria-hidden>▾</span>}>
                  <Typography sx={{ fontWeight: 700 }}>{g}</Typography>
                </AccordionSummary>
                <AccordionDetails sx={{ pt: 0 }}>
                  <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                    {PREGUNTAS.filter((p) => p.grupo === g && !p.oculta).map((p) => (
                      <Chip key={p.id} label={p.texto} onClick={() => preguntar(p.texto)} clickable variant="outlined" sx={{ height: 'auto', minHeight: 36, py: 0.5, '& .MuiChip-label': { whiteSpace: 'normal' } }} />
                    ))}
                  </Stack>
                </AccordionDetails>
              </Accordion>
            ))}
          </Paper>
        )}
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault()
            preguntar(texto)
          }}
          sx={{ display: 'flex', gap: 1, alignItems: 'center' }}
        >
          <TextField
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Escribí tu pregunta…"
            size="small"
            fullWidth
            autoComplete="off"
            slotProps={{ htmlInput: { 'aria-label': 'Escribí tu pregunta', maxLength: 200 } }}
            sx={{ bgcolor: 'background.paper', borderRadius: 1 }}
          />
          <IconButton type="submit" color="primary" aria-label="Enviar pregunta" disabled={!texto.trim()} sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', '&:hover': { bgcolor: 'primary.dark' }, '&.Mui-disabled': { bgcolor: 'action.disabledBackground' }, width: 44, height: 44 }}>
            <IconoEnviar />
          </IconButton>
        </Box>
        <Button size="small" onClick={() => setTodas((v) => !v)} aria-expanded={todas} sx={{ mt: 0.5, px: 0.5 }}>
          {todas ? 'Ocultar las preguntas' : 'Ver todas las preguntas que sé responder'}
        </Button>
      </Box>
    </Stack>
  )
}

// Cuando no entiende: deja mandar la frase como sugerencia para enseñarle esa forma de preguntar
function MandarPregunta({ texto }: { texto: string }) {
  const [estado, setEstado] = useState<'listo' | 'enviando' | 'enviada'>('listo')
  const avisar = useAvisos((a) => a.avisar)
  const enviar = async () => {
    setEstado('enviando')
    const fallo = await enviarSugerencia(`[El asistente no entendió] ${texto}`, '', 'asistente')
    if (fallo) {
      avisar(fallo)
      setEstado('listo')
    } else setEstado('enviada')
  }
  return (
    <Box>
      <Typography variant="body2" color="text.secondary">
        Si querés que aprenda a entenderte, mandanos tu pregunta como sugerencia.
      </Typography>
      <Button size="small" onClick={() => void enviar()} disabled={estado !== 'listo'} sx={{ px: 0, minHeight: 36 }}>
        {estado === 'enviada' ? 'Enviada, ¡gracias! ✓' : estado === 'enviando' ? 'Enviando…' : 'Mandar mi pregunta como sugerencia'}
      </Button>
    </Box>
  )
}
