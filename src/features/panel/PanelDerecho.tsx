import { useState } from 'react'
import { Box, Button, MenuItem, Paper, Skeleton, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material'
import DialogoEdicion from '../../shared/DialogoEdicion'
import { IconoFlechaDerecha, IconoTransferencias } from '../../shared/Iconos'
import { useLocation } from 'react-router-dom'
import { useAjustes } from '../../shared/ajustesStore'
import { aNumero, mesActual, moneda } from '../../shared/format'
import { useOcultar } from '../../shared/ocultarStore'
import { useContador } from '../../shared/useContador'
import { useSaldos } from '../cuentas/useSaldos'
import { useCuentasStore } from '../cuentas/cuentasStore'
import { useIngresosStore } from '../ingresos/ingresosStore'
import { useDolar, type Cotizacion } from '../mercado/useDolar'
import { MONEDAS, useMonedas, type CotizacionMoneda } from '../mercado/useMonedas'
import { useGastosConProyeccion } from '../recurrentes/proyeccion'
import ListaProximosPagos from './ListaProximosPagos'
import { totalDelMes } from '../reportes/datos'
import { EtiquetaPro } from '../suscripcion/SoloPro'
import { usePlan } from '../suscripcion/plan'
import { useNavigate } from 'react-router-dom'


function Tarjeta({ titulo, accion, children }: { titulo: string; accion?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Paper sx={{ p: 2 }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
          {titulo}
        </Typography>
        {accion}
      </Stack>
      <Box sx={{ mt: 0.5 }}>{children}</Box>
    </Paper>
  )
}

function Fila({ izq, der, tenue }: { izq: React.ReactNode; der: React.ReactNode; tenue?: boolean }) {
  return (
    <Stack
      direction="row"
      sx={{ justifyContent: 'space-between', alignItems: 'baseline', gap: 1, py: 0.5 }}
    >
      <Typography
        variant="body2"
        component="div"
        color={tenue ? 'text.secondary' : 'text.primary'}
        noWrap
      >
        {izq}
      </Typography>
      <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
        {der}
      </Typography>
    </Stack>
  )
}

function MiPlata() {
  const cuentas = useCuentasStore((s) => s.cuentas)
  const ingresos = useIngresosStore((s) => s.ingresos)
  const { saldos } = useSaldos()
  const { todos: gastos } = useGastosConProyeccion()
  const mes = mesActual()

  const total = cuentas.reduce((acc, c) => acc + (saldos.get(c.id) ?? 0), 0)
  const animado = useContador(total)
  const ingresosMes = totalDelMes(ingresos, mes)
  const gastosMes = totalDelMes(gastos, mes)
  const mostradas = cuentas.slice(0, 4)

  return (
    <Tarjeta titulo="Tu dinero hoy">
      <Typography variant="h4" component="p" sx={{ fontVariantNumeric: 'tabular-nums' }}>
        {moneda.format(animado)}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        Entre {cuentas.length === 1 ? 'tu cuenta' : `tus ${cuentas.length} cuentas`}
      </Typography>

      {mostradas.length > 0 && (
        <Box sx={{ mt: 1.5 }}>
          {mostradas.map((c) => (
            <Fila key={c.id} izq={c.nombre} der={moneda.format(saldos.get(c.id) ?? 0)} tenue />
          ))}
          {cuentas.length > mostradas.length && (
            <Typography variant="caption" color="text.secondary">
              y {cuentas.length - mostradas.length} más
            </Typography>
          )}
        </Box>
      )}

      <Box sx={{ mt: 1.5, pt: 1, borderTop: 1, borderColor: 'divider' }}>
        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
          Este mes
        </Typography>
        <Fila izq="Entró" der={moneda.format(ingresosMes)} />
        <Fila izq="Salió" der={moneda.format(gastosMes)} />
        {ingresosMes > 0 && (
          <Fila
            izq={<b>{ingresosMes >= gastosMes ? 'Te queda' : 'Gastaste de más'}</b>}
            der={<b>{moneda.format(Math.abs(ingresosMes - gastosMes))}</b>}
          />
        )}
      </Box>
    </Tarjeta>
  )
}

function ProximosPagos() {
  return (
    <Tarjeta titulo="Próximos pagos">
      <ListaProximosPagos />
    </Tarjeta>
  )
}

const CASAS: { casa: string; etiqueta: string; detalle: string }[] = [
  { casa: 'oficial', etiqueta: 'Oficial', detalle: 'En bancos' },
  { casa: 'blue', etiqueta: 'Blue', detalle: 'Informal' },
  { casa: 'bolsa', etiqueta: 'MEP', detalle: 'Por la bolsa' },
]

const numero = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })
const numeroChico = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
// El peso chileno o el uruguayo valen pocos pesos: ahí hacen falta los decimales
const cifra = (n: number) => (n < 100 ? numeroChico.format(n) : numero.format(n))
const pesos = (n: number) => `$ ${cifra(n)}`

const CLAVE_MONEDA = 'teconomy-moneda'
const OPCIONES = [{ codigo: 'USD', nombre: 'Dólar' }, ...MONEDAS]
// Símbolo y nombre en plural de cada moneda, para escribir "100 dólares son $ 145.000"
const SIMBOLO: Record<string, string> = { USD: 'US$', EUR: '€', BRL: 'R$', CLP: 'CLP$', UYU: '$U' }
const mayus = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const PLURAL: Record<string, string> = { USD: 'dólares', EUR: 'euros', BRL: 'reales', CLP: 'pesos chilenos', UYU: 'pesos uruguayos' }

function monedaGuardada(): string {
  try {
    const g = localStorage.getItem(CLAVE_MONEDA)
    if (g && OPCIONES.some((o) => o.codigo === g)) return g
  } catch {
    /* sin acceso: dólar */
  }
  return 'USD'
}

const anchoNum = { width: 78, textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' } as const

export function TarjetaCotizaciones() {
  const [sel, setSel] = useState(monedaGuardada)
  const [cantidad, setCantidad] = useState('100')
  const [convertir, setConvertir] = useState(false)
  const { esPro } = usePlan()
  const navegar = useNavigate()
  const [haciaPesos, setHaciaPesos] = useState(true)
  const esDolar = sel === 'USD'
  const dolar = useDolar()
  const otras = useMonedas(!esDolar)
  const { datos, cargando, error, recargar } = esDolar ? dolar : otras
  const oculto = useOcultar((s) => s.oculto)
  const cuentas = useCuentasStore((s) => s.cuentas)
  const { saldos } = useSaldos()
  const miPlata = cuentas.reduce((acc, c) => acc + (saldos.get(c.id) ?? 0), 0)

  const cambiar = (v: string) => {
    setSel(v)
    try {
      localStorage.setItem(CLAVE_MONEDA, v)
    } catch {
      /* no se recuerda la elección */
    }
  }

  const filas: { casa: string; etiqueta: string; detalle?: string; cot?: { compra: number; venta: number } }[] = esDolar
    ? CASAS.map((c) => ({ ...c, cot: (dolar.datos as Cotizacion[] | null)?.find((d) => d.casa === c.casa) }))
    : [{ casa: sel, etiqueta: 'Oficial', detalle: 'En bancos y casas de cambio', cot: (otras.datos as CotizacionMoneda[] | null)?.find((d) => d.moneda === sel) }]
  const hora = esDolar
    ? dolar.datos?.find((d) => d.casa === 'blue')?.fechaActualizacion
    : otras.datos?.find((d) => d.moneda === sel)?.fechaActualizacion
  const simbolo = SIMBOLO[sel] ?? sel
  const plural = PLURAL[sel] ?? sel
  // Para comparar con el peso se usa el precio oficial de compra (lo que pagás en el banco)
  const base = filas[0]?.cot
  // Cotizaciones que llegaron bien (en el dólar: oficial, blue y MEP)
  const conPrecio = filas.filter((f): f is typeof f & { cot: { compra: number; venta: number } } => Boolean(f.cot))
  const cant = aNumero(cantidad)
  const cantOk = Number.isFinite(cant) && cant > 0

  return (
    <Tarjeta
      titulo="Cotizaciones"
      accion={
        <TextField
          select
          variant="standard"
          size="small"
          value={sel}
          onChange={(e) => cambiar(e.target.value)}
          slotProps={{ htmlInput: { 'aria-label': 'Elegir moneda' } }}
          sx={{ minWidth: 0, '& .MuiInputBase-root': { fontSize: '0.875rem', fontWeight: 600 } }}
        >
          {OPCIONES.map((o) => (
            <MenuItem key={o.codigo} value={o.codigo}>
              {o.nombre}
            </MenuItem>
          ))}
        </TextField>
      }
    >
      {cargando && !datos ? (
        <Stack spacing={1}>
          <Skeleton height={36} />
          <Skeleton height={22} />
          <Skeleton height={22} />
        </Stack>
      ) : error && !datos ? (
        <>
          <Typography variant="body2" color="text.secondary">
            No pudimos traer la cotización ahora. Probá de nuevo en un rato.
          </Typography>
          <Button size="small" onClick={recargar} sx={{ px: 0 }}>
            Reintentar
          </Button>
        </>
      ) : (
        <>
          {/* Lo principal en una línea: cuántos pesos cuesta 1 unidad */}
          {base && (
            <Box sx={{ mb: 1 }}>
              <Typography variant="h5" component="p" sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}>
                1 {simbolo} = {pesos(base.venta)}
              </Typography>
              <Typography variant="caption" color="text.secondary" component="p" sx={{ lineHeight: 1.4 }}>
                Lo que pagás por 1 {OPCIONES.find((o) => o.codigo === sel)?.nombre.toLowerCase()} (oficial)
              </Typography>
            </Box>
          )}

          <Stack direction="row" sx={{ justifyContent: 'flex-end', gap: 1 }}>
            <Typography variant="caption" color="text.secondary" sx={anchoNum}>
              Si vendés
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={anchoNum}>
              Si comprás
            </Typography>
          </Stack>
          {filas.map(({ casa, etiqueta, detalle, cot }) => (
            <Stack key={casa} direction="row" sx={{ alignItems: 'baseline', gap: 1, py: 0.4 }}>
              <Tooltip title={detalle ?? ''} placement="left" arrow>
                <Typography variant="body2" noWrap sx={{ flexGrow: 1, minWidth: 0, fontWeight: 600, cursor: 'help' }}>
                  {etiqueta}
                </Typography>
              </Tooltip>
              <Typography variant="body2" sx={anchoNum}>
                {cot ? pesos(cot.compra) : '—'}
              </Typography>
              <Typography variant="body2" sx={{ ...anchoNum, fontWeight: 600 }}>
                {cot ? pesos(cot.venta) : '—'}
              </Typography>
            </Stack>
          ))}


          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1, mt: 1 }}>
            <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.3 }}>
              {hora
                ? `${new Date(hora).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · `
                : ''}
              DolarApi
            </Typography>
            {base && (
              <Button
                size="small"
                variant="outlined"
                startIcon={<IconoTransferencias />}
                onClick={() => (esPro ? setConvertir(true) : navegar('/suscripcion'))}
                sx={{ flexShrink: 0, gap: 0.5 }}
              >
                Convertir
                {!esPro && <EtiquetaPro />}
              </Button>
            )}
          </Stack>
        </>
      )}
      {/* La calculadora se abre aparte para que la tarjeta quede corta y no haya que bajar */}
      <DialogoEdicion titulo="Convertir moneda" abierto={convertir} onCerrar={() => setConvertir(false)}>
        <TextField
          select
          fullWidth
          label="Moneda"
          value={sel}
          onChange={(e) => cambiar(e.target.value)}
          sx={{ mb: 2 }}
        >
          {OPCIONES.map((o) => (
            <MenuItem key={o.codigo} value={o.codigo}>
              {o.nombre}
            </MenuItem>
          ))}
        </TextField>
        {base ? (
          <>
              <ToggleButtonGroup
                exclusive
                fullWidth
                size="small"
                value={haciaPesos ? 'a' : 'b'}
                onChange={(_, v) => v && setHaciaPesos(v === 'a')}
                aria-label="Sentido de la conversión"
                sx={{ mb: 2 }}
              >
                <ToggleButton value="a">{mayus(plural)} → pesos</ToggleButton>
                <ToggleButton value="b">Pesos → {plural}</ToggleButton>
              </ToggleButtonGroup>
              <TextField
                autoFocus
                fullWidth
                label={haciaPesos ? `Cantidad en ${plural}` : 'Cantidad en pesos argentinos'}
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
                slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              />
              {!cantOk ? (
                <Typography variant="body1" sx={{ mt: 2 }} color="text.secondary">
                  Escribí una cantidad para ver el resultado.
                </Typography>
              ) : (
                <Box sx={{ mt: 2 }} aria-live="polite">
                  <Typography variant="h6" component="p">
                    {haciaPesos ? `${cifra(cant)} ${plural}` : pesos(cant)} {conPrecio.length > 1 ? 'son:' : 'son'}
                    {conPrecio.length === 1 && (
                      <b>{' '}{haciaPesos ? pesos(cant * conPrecio[0].cot.venta) : `${simbolo} ${cifra(cant / conPrecio[0].cot.venta)}`}</b>
                    )}
                  </Typography>
                  {conPrecio.length > 1 &&
                    conPrecio.map(({ casa, etiqueta, cot }) => (
                      <Stack key={casa} direction="row" sx={{ alignItems: 'baseline', gap: 2, py: 0.5, borderBottom: 1, borderColor: 'divider' }}>
                        <Typography variant="body1" sx={{ flexGrow: 1, fontWeight: 600 }}>
                          {etiqueta}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                          a {pesos(cot.venta)}
                        </Typography>
                        <Typography variant="h6" component="p" sx={{ minWidth: 130, textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                          {haciaPesos ? pesos(cant * cot.venta) : `${simbolo} ${cifra(cant / cot.venta)}`}
                        </Typography>
                      </Stack>
                    ))}
                </Box>
              )}
              {cuentas.length > 0 && miPlata > 0 && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                  Tu dinero ({moneda.format(miPlata)}) equivale a unos{' '}
                  {conPrecio.map(({ casa, etiqueta, cot }, k) => (
                    <span key={casa}>
                      {k > 0 && (k === conPrecio.length - 1 ? ' o ' : ', ')}
                      <b style={{ whiteSpace: 'nowrap' }}>{oculto ? `${simbolo} ••••` : `${simbolo} ${cifra(miPlata / cot.venta)}`}</b>
                      {conPrecio.length > 1 && ` (${etiqueta.toLowerCase() === 'mep' ? 'MEP' : etiqueta.toLowerCase()})`}
                    </span>
                  ))}
                  .
                </Typography>
              )}
              <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1 }}>
                Se usa el precio de compra: lo que pagás por 1 {simbolo}.
              </Typography>
          </>
        ) : error ? (
          <Typography variant="body2" color="text.secondary">
            No pudimos traer esta cotización ahora. Probá con otra moneda o en un rato.
          </Typography>
        ) : (
          <Stack spacing={1}>
            <Skeleton height={40} />
            <Skeleton height={56} />
          </Stack>
        )}
              <Stack direction="row" sx={{ justifyContent: 'flex-end', mt: 2 }}>
                <Button variant="contained" onClick={() => setConvertir(false)}>
                  Listo
                </Button>
              </Stack>
      </DialogoEdicion>
    </Tarjeta>
  )
}

// Columna fija de la derecha (solo en pantallas anchas): lo importante de un vistazo.
// En Inicio no repite el saldo (ya está grande en la página).
export default function PanelDerecho() {
  const { pathname } = useLocation()
  const ocultar = useAjustes((s) => s.alternarPanel)
  return (
    <Stack spacing={2}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', pl: 0.5 }}>
        <Typography variant="h6" component="p" sx={{ fontSize: '1.05rem' }}>
          Resumen
        </Typography>
        <Button size="small" color="inherit" onClick={ocultar} aria-label="Ocultar el resumen" endIcon={<IconoFlechaDerecha />} sx={{ color: 'text.secondary', minHeight: 40 }}>
          Ocultar
        </Button>
      </Stack>
      {pathname !== '/inicio' && <MiPlata />}
      <ProximosPagos />
      <TarjetaCotizaciones />
    </Stack>
  )
}
