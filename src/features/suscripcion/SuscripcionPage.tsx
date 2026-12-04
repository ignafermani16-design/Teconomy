import { useState } from 'react'
import { Alert, Box, Button, Chip, Paper, Stack, Typography } from '@mui/material'
import { alpha, useTheme } from '@mui/material/styles'
import TituloPagina from '../../shared/TituloPagina'
import { IconoEstrella, IconoHecho } from '../../shared/Iconos'
import { useAvisos } from '../../core/avisos'
import { INCLUYE_GRATIS, INCLUYE_PRO, usePlan, type Plan } from './plan'

// "2026-12-04" → "4 de diciembre de 2026"
function fechaLarga(f: string): string {
  const [a, m, d] = f.split('-').map(Number)
  return new Date(a, m - 1, d).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })
}

function Columna({ nombre, lema, items, actual, destacado, boton }: {
  nombre: string
  lema: string
  items: string[]
  actual: boolean
  destacado?: boolean
  boton?: React.ReactNode
}) {
  const tema = useTheme()
  const c = tema.palette.primary.main
  return (
    <Paper
      component="section"
      aria-label={`Plan ${nombre}`}
      sx={{
        p: 3,
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        border: `${actual ? 2 : 1}px solid ${actual ? c : tema.palette.divider}`,
        bgcolor: destacado ? alpha(c, 0.04) : 'background.paper',
      }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5 }}>
        {destacado && <IconoEstrella color="primary" />}
        <Typography variant="h5" component="h2">
          {nombre}
        </Typography>
        {actual && <Chip label="Tu plan" size="small" color="primary" sx={{ fontWeight: 600 }} />}
      </Stack>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        {lema}
      </Typography>
      <Stack component="ul" spacing={1.25} sx={{ listStyle: 'none', p: 0, m: 0, mb: 3, flexGrow: 1 }}>
        {items.map((i) => (
          <Stack component="li" key={i} direction="row" spacing={1.25} sx={{ alignItems: 'flex-start' }}>
            <IconoHecho color="primary" sx={{ fontSize: 20, mt: '2px' }} />
            <Typography>{i}</Typography>
          </Stack>
        ))}
      </Stack>
      {boton}
    </Paper>
  )
}

export default function SuscripcionPage() {
  const { plan, desde, esPro, cambiar } = usePlan()
  const { avisar, informar } = useAvisos()
  const [guardando, setGuardando] = useState(false)

  const pasarA = async (nuevo: Plan) => {
    setGuardando(true)
    const error = await cambiar(nuevo)
    setGuardando(false)
    if (error) avisar(error)
    else informar(nuevo === 'pro' ? 'Listo, ya tenés Pro.' : 'Listo, volviste al plan Gratis. Tus datos siguen igual.', undefined, 'exito')
  }

  return (
    <Stack spacing={3}>
      <TituloPagina
        titulo="Suscripción"
        ayuda="Compará lo que incluye cada plan. Gratis te ayuda a ordenar tu dinero; Pro suma herramientas para entenderlo mejor y cargar todo más rápido."
      />

      <Alert severity="info" variant="outlined">
        Es una demostración: no se cobra nada y podés cambiar de plan cuando quieras. Tus datos no se tocan.
      </Alert>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: 'stretch' }}>
        <Columna
          nombre="Gratis"
          lema="Para anotar y ordenar tu dinero."
          items={INCLUYE_GRATIS}
          actual={plan === 'gratis'}
          boton={
            esPro && (
              <Button variant="outlined" onClick={() => pasarA('gratis')} disabled={guardando} sx={{ minHeight: 48 }}>
                Volver a Gratis
              </Button>
            )
          }
        />
        <Columna
          nombre="Pro"
          lema="Para entender tu dinero y cargar todo más rápido."
          items={INCLUYE_PRO}
          actual={esPro}
          destacado
          boton={
            esPro ? (
              <Box>
                <Typography color="text.secondary">
                  {desde ? `Tenés Pro desde el ${fechaLarga(desde)}.` : 'Tenés Pro.'}
                </Typography>
              </Box>
            ) : (
              <Button
                variant="contained"
                size="large"
                startIcon={<IconoEstrella />}
                onClick={() => pasarA('pro')}
                disabled={guardando}
                sx={{ minHeight: 48 }}
              >
                {guardando ? 'Activando…' : 'Activar Pro'}
              </Button>
            )
          }
        />
      </Stack>
    </Stack>
  )
}
