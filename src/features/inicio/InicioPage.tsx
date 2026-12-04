import { useState, type ReactNode } from 'react'
import { Alert, Box, Button, ButtonBase, Divider, Paper, Stack, Typography } from '@mui/material'
import { alpha, type Theme } from '@mui/material/styles'
import { Link as RouterLink } from 'react-router-dom'
import ChipCategoria from '../../shared/categorias'
import DialogoEdicion from '../../shared/DialogoEdicion'
import EncabezadoDia from '../../shared/EncabezadoDia'
import { usoDeLimites } from '../../core/calculos'
import { colorIngreso } from '../../shared/estilos'
import { hoyISO } from '../../shared/fechas'
import { agruparPorDia } from '../../shared/dias'
import { moneda } from '../../shared/format'
import { useAccesibilidad } from '../../shared/accesibilidadContext'
import { ANCHO_MIN_PANEL, useAjustes } from '../../shared/ajustesStore'
import { IconoAjustes, IconoAsistente, IconoFlechaAbajo, IconoGastos, IconoIngresos } from '../../shared/Iconos'
import { useContador } from '../../shared/useContador'
import TituloPagina from '../../shared/TituloPagina'
import { useCuentasStore } from '../cuentas/cuentasStore'
import { useSaldos } from '../cuentas/useSaldos'
import GastoForm from '../gastos/GastoForm'
import { useGastosStore } from '../gastos/gastosStore'
import { usePresupuestosStore } from '../presupuestos/presupuestosStore'
import IngresoForm from '../ingresos/IngresoForm'
import { useIngresosStore } from '../ingresos/ingresosStore'
import AvisosSuaves from './AvisosSuaves'
import CierreDeMes from './CierreDeMes'
import ListaProximosPagos from '../panel/ListaProximosPagos'
import { TarjetaCotizaciones } from '../panel/PanelDerecho'
import PrimerosPasos from './PrimerosPasos'
import TarjetaEsteMes from './TarjetaEsteMes'

// Inicio en tres pasos, de arriba hacia abajo:
// 1) "Tu dinero hoy", el mes en una frase y las dos acciones, juntos en una tarjeta clara (sin bloques de color);
// 2) los avisos, solo si hay alguno;
// 3) el resto en dos columnas tranquilas que se apilan en pantallas chicas.

interface AccionProps {
  icono: ReactNode
  titulo: string
  texto: string
  onClick: () => void
}

// Botón grande: ícono, qué hace y para qué. Claro, con borde azul suave
function Accion({ icono, titulo, texto, onClick }: AccionProps) {
  return (
    <ButtonBase
      onClick={onClick}
      sx={(t) => ({
        flex: '1 1 14rem',
        justifyContent: 'flex-start',
        textAlign: 'left',
        gap: 1.5,
        p: { xs: 1.5, sm: 2 },
        minHeight: 72,
        borderRadius: 3,
        border: `1.5px solid ${alpha(t.palette.primary.main, 0.35)}`,
        bgcolor: 'background.paper',
        color: 'text.primary',
        transition: 'background-color .15s ease',
        '&:hover': { bgcolor: alpha(t.palette.primary.main, 0.06) },
        '&:focus-visible': { outline: `3px solid ${t.palette.primary.main}`, outlineOffset: 2 },
      })}
    >
      <Box sx={{ width: 44, height: 44, borderRadius: '50%', display: 'grid', placeItems: 'center', flexShrink: 0, bgcolor: 'primary.main', color: 'primary.contrastText' }}>
        {icono}
      </Box>
      <Box>
        <Typography component="span" sx={{ display: 'block', fontWeight: 700, fontSize: '1.1rem', lineHeight: 1.25 }}>
          {titulo}
        </Typography>
        <Typography component="span" variant="body2" color="text.secondary">
          {texto}
        </Typography>
      </Box>
    </ButtonBase>
  )
}

// Forma de los chips de cuentas: grises suaves, sin competir con el número
function estiloChip(t: Theme) {
  return {
    display: 'inline-flex',
    alignItems: 'center',
    minHeight: 32,
    px: 1.5,
    py: 0.5,
    borderRadius: 999,
    bgcolor: t.palette.action.hover,
    color: t.palette.text.primary,
    fontFamily: 'inherit',
    fontSize: '0.9rem',
    whiteSpace: 'nowrap',
    fontVariantNumeric: 'tabular-nums',
  } as const
}

// Título chico de cada sección (en minúscula, sin mayúsculas sostenidas)
function Titulo({ children, accion }: { children: ReactNode; accion?: ReactNode }) {
  return (
    <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between', gap: 1, mb: 1 }}>
      <Typography variant="h6" component="h2" sx={{ fontSize: '1.1rem' }}>
        {children}
      </Typography>
      {accion}
    </Stack>
  )
}

export default function InicioPage() {
  const [dialogo, setDialogo] = useState<'gasto' | 'ingreso' | null>(null)
  const [todasLasCuentas, setTodasLasCuentas] = useState(false)
  const cuentas = useCuentasStore((s) => s.cuentas)
  const gastos = useGastosStore((s) => s.gastos)
  const ingresos = useIngresosStore((s) => s.ingresos)
  const { saldos } = useSaldos()
  const presupuestos = usePresupuestosStore((s) => s.presupuestos)
  const abrirAjustes = useAjustes((s) => s.abrir)
  const panelVisible = useAjustes((s) => s.panelVisible)
  const { escala } = useAccesibilidad()

  let total = 0
  saldos.forEach((s) => (total += s))
  const totalAnimado = useContador(total)

  // Las cuentas con más dinero primero; si son muchas, se muestran 3 y el resto con "y N más"
  const MAX_CUENTAS = 3
  const cuentasOrdenadas = [...cuentas].sort((a, b) => (saldos.get(b.id) ?? b.saldoInicial) - (saldos.get(a.id) ?? a.saldoInicial))
  const sobran = cuentasOrdenadas.length - MAX_CUENTAS
  const cuentasVisibles = todasLasCuentas || sobran <= 1 ? cuentasOrdenadas : cuentasOrdenadas.slice(0, MAX_CUENTAS)

  const hoy = hoyISO()
  const mes = hoy.slice(0, 7)
  const entroMes = ingresos.filter((i) => i.fecha.startsWith(mes) && i.fecha <= hoy).reduce((a, i) => a + i.monto, 0)
  const salioMes = gastos.filter((g) => g.fecha.startsWith(mes) && g.fecha <= hoy).reduce((a, g) => a + g.monto, 0)
  const quedaMes = entroMes - salioMes
  const ultimos = [
    ...gastos.filter((g) => g.fecha <= hoy).map((g) => ({ ...g, tipo: 'gasto' as const })),
    ...ingresos.filter((i) => i.fecha <= hoy).map((i) => ({ ...i, tipo: 'ingreso' as const })),
  ]
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, 5)
  const conAnio = ultimos.some((m) => m.fecha.slice(0, 4) !== hoy.slice(0, 4))

  // Límites cerca (80 %) o pasados: un aviso tranquilo, sin rojo
  const avisosLimites = usoDeLimites(presupuestos, gastos, hoy)
    .porCategoria.filter((x) => x.nivel !== 'ok')
    .sort((a, b) => b.pct - a.pct)

  const hora = new Date().getHours()
  const saludo = hora < 6 ? 'Buenas noches' : hora < 13 ? 'Buen día' : hora < 20 ? 'Buenas tardes' : 'Buenas noches'
  const fechaLarga = new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  // Con el panel de la derecha visible, los próximos pagos y las cotizaciones ya están ahí
  const soloSinPanel = {
    display: 'block',
    [`@media (min-width: ${ANCHO_MIN_PANEL[escala]}px)`]: { display: panelVisible ? 'none' : 'block' },
  }

  return (
    <Stack spacing={{ xs: 2.5, sm: 3 }}>
      <div>
        <TituloPagina titulo={saludo} />
        <Typography color="text.secondary" sx={{ mt: 0.5, '&::first-letter': { textTransform: 'uppercase' } }}>
          {fechaLarga}
        </Typography>
      </div>

      {/* 1. Lo principal: cuánto tengo, cómo va el mes y qué quiero anotar. Sin bloques de color */}
      <Paper component="section" aria-label="Tu dinero hoy" sx={{ p: { xs: 2.5, sm: 4 }, animation: 'fadeIn .5s ease both' }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          {/* el punto naranja del logo, como firma */}
          <Box aria-hidden sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#eb6834' }} />
          <Typography color="text.secondary">Tu dinero hoy</Typography>
        </Stack>

        {cuentas.length === 0 ? (
          <>
            <Typography variant="h5" component="p" sx={{ mt: 1, maxWidth: '34ch' }}>
              Empezá creando una cuenta, por ejemplo "Efectivo" o tu banco.
            </Typography>
            <Button component={RouterLink} to="/cuentas" variant="contained" sx={{ mt: 2, minHeight: 44 }}>
              Crear mi primera cuenta
            </Button>
          </>
        ) : (
          <>
            <Typography
              component="p"
              sx={{ fontWeight: 800, fontSize: { xs: '2.6rem', sm: '3.4rem' }, lineHeight: 1.1, letterSpacing: '-0.03em', color: 'primary.main', fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere' }}
            >
              {moneda.format(totalAnimado)}
            </Typography>
            {/* El mes en una frase, en palabras simples */}
            <Typography sx={{ mt: 1.5, fontSize: '1.1rem', maxWidth: '52ch' }}>
              {entroMes === 0 && salioMes === 0 ? (
                <>Este mes todavía no anotaste movimientos.</>
              ) : (
                <>
                  En lo que va del mes entraron <b>{moneda.format(entroMes)}</b> y salieron <b>{moneda.format(salioMes)}</b>.{' '}
                  {entroMes > 0 && (quedaMes >= 0 ? <>Te quedan <b>{moneda.format(quedaMes)}</b>.</> : <>Gastaste un poco más de lo que entró.</>)}
                </>
              )}
            </Typography>
            <Stack direction="row" id="cuentas-inicio" sx={{ flexWrap: 'wrap', gap: 1, mt: 2 }}>
              {cuentasVisibles.map((c) => (
                <Box
                  key={c.id}
                  component={RouterLink}
                  to="/cuentas"
                  sx={(t) => ({ ...estiloChip(t), textDecoration: 'none', '&:hover': { bgcolor: t.palette.action.selected } })}
                >
                  {c.nombre} · {moneda.format(saldos.get(c.id) ?? c.saldoInicial)}
                </Box>
              ))}
              {sobran > 1 && (
                <ButtonBase
                  onClick={() => setTodasLasCuentas((v) => !v)}
                  aria-expanded={todasLasCuentas}
                  aria-controls="cuentas-inicio"
                  sx={(t) => ({
                    ...estiloChip(t),
                    gap: 0.5,
                    border: `1px solid ${t.palette.divider}`,
                    bgcolor: 'transparent',
                    color: 'primary.main',
                    fontWeight: 600,
                    '&:hover': { bgcolor: t.palette.action.hover },
                    '&:focus-visible': { outline: `2px solid ${t.palette.primary.main}`, outlineOffset: 2 },
                  })}
                >
                  {todasLasCuentas ? 'Ver menos' : `y ${sobran} más`}
                  <IconoFlechaAbajo
                    fontSize="small"
                    sx={{ transition: 'transform .2s ease', transform: todasLasCuentas ? 'rotate(180deg)' : 'none' }}
                  />
                </ButtonBase>
              )}
            </Stack>
          </>
        )}

        <Divider sx={{ my: { xs: 2.5, sm: 3 } }} />
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1.5 }}>
          <Accion icono={<IconoGastos />} titulo="Anotar un gasto" texto="Algo que pagaste o compraste" onClick={() => setDialogo('gasto')} />
          <Accion icono={<IconoIngresos />} titulo="Anotar un ingreso" texto="Dinero que recibiste" onClick={() => setDialogo('ingreso')} />
        </Stack>
      </Paper>

      {/* 2. Avisos: solo aparecen cuando hay algo para contar */}
      <PrimerosPasos />
      <CierreDeMes />
      <AvisosSuaves onAnotarGasto={() => setDialogo('gasto')} onAnotarIngreso={() => setDialogo('ingreso')} />
      {avisosLimites.length > 0 && (
        <Alert
          severity="warning"
          action={
            <Button color="inherit" size="small" component={RouterLink} to="/presupuestos" sx={{ whiteSpace: 'nowrap' }}>
              Ver límites
            </Button>
          }
        >
          {avisosLimites.length > 1
            ? `Revisá tus límites en ${avisosLimites.map((a) => a.categoria).join(', ').replace(/, ([^,]*)$/, ' y $1')}: estás cerca o ya los pasaste.`
            : avisosLimites[0].pct > 100
              ? `En ${avisosLimites[0].categoria} pasaste el límite por ${moneda.format(avisosLimites[0].usado - avisosLimites[0].limite)}. Podés ajustarlo o tenerlo en cuenta para lo que queda del mes.`
              : `En ${avisosLimites[0].categoria} ya usaste el ${Math.floor(avisosLimites[0].pct)} % de tu límite.`}
        </Alert>
      )}

      {/* 3. El resto, en dos columnas que se apilan solas cuando no entran */}
      <Box sx={{ display: 'grid', gap: { xs: 2.5, sm: 3 }, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 22rem), 1fr))', alignItems: 'start' }}>
        <Paper component="section" sx={{ p: { xs: 2, sm: 3 } }}>
          <Titulo>
            Lo último que anotaste
          </Titulo>
          {ultimos.length === 0 ? (
            <Typography color="text.secondary">
              Todavía no anotaste nada. Usá "Anotar un gasto" o "Anotar un ingreso" para empezar.
            </Typography>
          ) : (
            agruparPorDia(ultimos).map((g, gi) => (
              <Box key={g.fecha} sx={{ mt: gi > 0 ? 1.5 : 0 }}>
                <EncabezadoDia fecha={g.fecha} hoy={hoy} conAnio={conAnio} />
                {g.items.map((m, i) => (
                  <Box key={m.id}>
                    {i > 0 && <Divider />}
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', py: 1 }}>
                      <ChipCategoria nombre={m.categoria} tam={40} conTexto={false} />
                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Typography noWrap>{m.descripcion || m.categoria}</Typography>
                        <Typography variant="body2" color="text.secondary">
                          {m.tipo === 'gasto' ? 'Gasto' : 'Ingreso'} · {m.categoria}
                        </Typography>
                      </Box>
                      <Typography sx={{ fontWeight: 600, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', color: m.tipo === 'gasto' ? 'text.primary' : colorIngreso }}>
                        {m.tipo === 'gasto' ? '−' : '+'}
                        {moneda.format(m.monto)}
                      </Typography>
                    </Stack>
                  </Box>
                ))}
              </Box>
            ))
          )}
        </Paper>

        <Stack spacing={{ xs: 2.5, sm: 3 }}>
          <TarjetaEsteMes />
          <Paper component="section" sx={{ p: { xs: 2, sm: 2.5 }, ...soloSinPanel }}>
            <Titulo>Próximos pagos</Titulo>
            <ListaProximosPagos />
          </Paper>
          <Box sx={soloSinPanel}>
            <TarjetaCotizaciones />
          </Box>
        </Stack>
      </Box>

      {/* Atajos de ayuda: discretos, al final */}
      <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1.5, justifyContent: 'center', pt: 1 }}>
        <Button component={RouterLink} to="/asistente" startIcon={<IconoAsistente />} sx={{ minHeight: 44 }}>
          Preguntale al asistente
        </Button>
        <Button onClick={abrirAjustes} startIcon={<IconoAjustes />} sx={{ minHeight: 44 }}>
          Agrandar la letra o cambiar colores
        </Button>
      </Stack>

      <DialogoEdicion titulo="Anotar un gasto" abierto={dialogo === 'gasto'} onCerrar={() => setDialogo(null)}>
        {dialogo === 'gasto' && <GastoForm simple onTerminar={() => setDialogo(null)} />}
      </DialogoEdicion>
      <DialogoEdicion titulo="Anotar un ingreso" abierto={dialogo === 'ingreso'} onCerrar={() => setDialogo(null)}>
        {dialogo === 'ingreso' && <IngresoForm simple onTerminar={() => setDialogo(null)} />}
      </DialogoEdicion>
    </Stack>
  )
}
