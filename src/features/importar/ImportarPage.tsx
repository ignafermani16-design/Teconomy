import { useMemo, useRef, useState, type DragEvent } from 'react'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Collapse,
  Divider,
  FormControlLabel,
  LinearProgress,
  MenuItem,
  NativeSelect,
  Paper,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { alpha } from '@mui/material/styles'
import { Link as RouterLink } from 'react-router-dom'
import {
  aprenderCategorias,
  armarMovimientos,
  detectarColumnas,
  firmaDe,
  lecturaCompleta,
  normalizar,
  opcionesSugeridas,
  type Filas,
  type Lectura,
  type Movimiento,
  type Opciones,
  type Rol,
} from '../../core/importar'
import { ErrorClave, ErrorLectura, FORMATOS_ACEPTADOS, leerArchivo } from '../../core/lectores'
import { CATEGORIAS_GASTO, CATEGORIAS_INGRESO } from '../../core/models'
import { useAvisos } from '../../core/avisos'
import ChipCategoria from '../../shared/categorias'
import EncabezadoDia from '../../shared/EncabezadoDia'
import { colorIngreso } from '../../shared/estilos'
import { hoyISO } from '../../shared/fechas'
import { agruparPorDia } from '../../shared/dias'
import { moneda } from '../../shared/format'
import { IconoImportar } from '../../shared/Iconos'
import TituloPagina from '../../shared/TituloPagina'
import { useCuentasStore } from '../cuentas/cuentasStore'
import { useGastosStore } from '../gastos/gastosStore'
import { useIngresosStore } from '../ingresos/ingresosStore'

const ROLES: { rol: Rol; texto: string }[] = [
  { rol: 'ignorar', texto: 'No usar' },
  { rol: 'fecha', texto: 'Fecha' },
  { rol: 'descripcion', texto: 'Descripción' },
  { rol: 'monto', texto: 'Monto' },
  { rol: 'debito', texto: 'Sale dinero (débito)' },
  { rol: 'credito', texto: 'Entra dinero (crédito)' },
  { rol: 'saldo', texto: 'Saldo' },
  { rol: 'moneda', texto: 'Moneda' },
  { rol: 'estado', texto: 'Estado' },
]

// Se recuerda cómo es cada archivo: la próxima vez del mismo banco no se pregunta nada
const CLAVE_FORMATOS = 'teconomy-importar-formatos'
interface Formato {
  roles: Rol[]
  opciones: Opciones
  cuentaId: string
}
function leerFormatos(): Record<string, Formato> {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_FORMATOS) ?? '{}') as Record<string, Formato>
  } catch {
    return {}
  }
}
function guardarFormato(firma: string, f: Formato) {
  if (!firma) return
  try {
    localStorage.setItem(CLAVE_FORMATOS, JSON.stringify({ ...leerFormatos(), [firma]: f }))
  } catch {
    /* no se recuerda */
  }
}

const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

type Paso = 'elegir' | 'leyendo' | 'revisar' | 'listo'
const POR_PAGINA = 100

export default function ImportarPage() {
  const cuentas = useCuentasStore((s) => s.cuentas)
  const gastos = useGastosStore((s) => s.gastos)
  const ingresos = useIngresosStore((s) => s.ingresos)
  const importarGastos = useGastosStore((s) => s.importar)
  const importarIngresos = useIngresosStore((s) => s.importar)
  const quitarGastos = useGastosStore((s) => s.quitarVarios)
  const quitarIngresos = useIngresosStore((s) => s.quitarVarios)
  const informar = useAvisos((s) => s.informar)
  const hoy = hoyISO()

  const [paso, setPaso] = useState<Paso>('elegir')
  const [error, setError] = useState<string | null>(null)
  const [pedirClave, setPedirClave] = useState<{ archivo: File; incorrecta: boolean } | null>(null)
  const [clave, setClave] = useState('')
  const [progreso, setProgreso] = useState<{ texto: string; pc?: number }>({ texto: '' })
  const [nombreArchivo, setNombreArchivo] = useState('')
  const [filas, setFilas] = useState<Filas>([])
  const [lectura, setLectura] = useState<Lectura | null>(null)
  const [opciones, setOpciones] = useState<Opciones>({ sinSigno: 'gasto', invertir: false })
  const [cuentaId, setCuentaId] = useState('')
  const [verColumnas, setVerColumnas] = useState(false)
  const [cambios, setCambios] = useState<Record<string, Partial<Movimiento>>>({})
  const [mostrar, setMostrar] = useState(POR_PAGINA)
  const [importados, setImportados] = useState(0)
  const [arrastrando, setArrastrando] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const aprendido = useMemo(() => aprenderCategorias(gastos, ingresos), [gastos, ingresos])

  // Movimientos detectados + lo que la persona cambió a mano (casillas, categorías)
  const resultado = useMemo(() => {
    if (!lectura || !lecturaCompleta(lectura.roles)) return null
    const r = armarMovimientos(filas, lectura, opciones, hoy, { gastos, ingresos }, aprendido)
    return { ...r, movimientos: r.movimientos.map((m) => ({ ...m, ...cambios[m.clave] })) }
    // gastos/ingresos no van: si se recalcula después de importar, todo aparecería como repetido
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filas, lectura, opciones, cambios, aprendido])

  const movimientos = resultado?.movimientos ?? []
  const elegidos = movimientos.filter((m) => m.incluir)
  const gastosElegidos = elegidos.filter((m) => m.tipo === 'gasto')
  const ingresosElegidos = elegidos.filter((m) => m.tipo === 'ingreso')
  const repetidos = movimientos.filter((m) => m.repetido).length
  const suma = (l: Movimiento[]) => l.reduce((a, m) => a + m.monto, 0)

  async function abrir(archivo: File, clave?: string) {
    setError(null)
    setPedirClave(null)
    setNombreArchivo(archivo.name)
    setPaso('leyendo')
    setProgreso({ texto: 'Leyendo el archivo…' })
    try {
      const { filas: f } = await leerArchivo(archivo, (texto, pc) => setProgreso({ texto, pc }), clave)
      if (f.length === 0) throw new ErrorLectura('El archivo está vacío.')
      let l = detectarColumnas(f, hoy, archivo.name)
      const recordado = leerFormatos()[firmaDe(f, l)]
      let cuenta = ''
      if (recordado && recordado.roles.length === l.roles.length) {
        l = { ...l, roles: recordado.roles, seguro: true }
        setOpciones(recordado.opciones)
        if (cuentas.some((c) => c.id === recordado.cuentaId)) cuenta = recordado.cuentaId
      } else setOpciones(opcionesSugeridas(f, l))
      if (!cuenta) cuenta = adivinarCuenta(archivo.name)
      setFilas(f)
      setLectura(l)
      setCuentaId(cuenta)
      setCambios({})
      setMostrar(POR_PAGINA)
      setVerColumnas(!l.seguro)
      setPaso('revisar')
    } catch (e) {
      if (e instanceof ErrorClave) {
        setPedirClave({ archivo, incorrecta: e.incorrecta })
        setClave('')
        setPaso('elegir')
        return
      }
      setError(
        e instanceof ErrorLectura
          ? e.message
          : 'No pudimos leer ese archivo. Probá con el Excel o CSV que descargás desde tu banco o billetera.',
      )
      setPaso('elegir')
    }
  }

  function adivinarCuenta(nombre: string): string {
    if (cuentas.length === 1) return cuentas[0].id
    const n = normalizar(nombre)
    const porNombre = cuentas.find((c) => normalizar(c.nombre).split(' ').some((w) => w.length >= 4 && n.includes(w)))
    if (porNombre) return porNombre.id
    if (/mercado|mp /.test(n)) return cuentas.find((c) => /mercado/.test(normalizar(c.nombre)))?.id ?? ''
    return ''
  }

  function cambiarRol(j: number, rol: Rol) {
    if (!lectura) return
    const roles = lectura.roles.map((r, k) => (k === j ? rol : rol !== 'ignorar' && r === rol ? 'ignorar' : r))
    setLectura({ ...lectura, roles })
    setCambios({})
  }

  function editar(clave: string, c: Partial<Movimiento>) {
    setCambios((prev) => ({ ...prev, [clave]: { ...prev[clave], ...c } }))
  }

  function marcarTodos(valor: boolean) {
    const nuevo: Record<string, Partial<Movimiento>> = { ...cambios }
    movimientos.forEach((m) => (nuevo[m.clave] = { ...nuevo[m.clave], incluir: valor }))
    setCambios(nuevo)
  }

  function importar() {
    if (!lectura || !cuentaId || elegidos.length === 0) return
    const base = (m: Movimiento) => ({ monto: m.monto, categoria: m.categoria, cuentaId, fecha: m.fecha, descripcion: m.descripcion })
    const idsG = importarGastos(gastosElegidos.map(base))
    const idsI = importarIngresos(ingresosElegidos.map(base))
    guardarFormato(firmaDe(filas, lectura), { roles: lectura.roles, opciones, cuentaId })
    const n = elegidos.length
    setImportados(n)
    setPaso('listo')
    informar(
      `Listo: importaste ${n} ${n === 1 ? 'movimiento' : 'movimientos'}.`,
      {
        texto: 'Deshacer',
        ejecutar: () => {
          quitarGastos(idsG)
          quitarIngresos(idsI)
          informar('Se deshizo la importación. No quedó nada del archivo.')
        },
      },
      'exito',
    )
  }

  function reiniciar() {
    setPaso('elegir')
    setPedirClave(null)
    setFilas([])
    setLectura(null)
    setError(null)
    if (input.current) input.current.value = ''
  }

  const soltar = (e: DragEvent) => {
    e.preventDefault()
    setArrastrando(false)
    const f = e.dataTransfer.files[0]
    if (f) void abrir(f)
  }

  // ---------- Pantallas ----------
  if (cuentas.length === 0)
    return (
      <Stack spacing={3}>
        <TituloPagina titulo="Importar movimientos" />
        <Paper sx={{ p: { xs: 2.5, sm: 4 } }}>
          <Typography sx={{ fontSize: '1.1rem' }}>Para importar, primero creá la cuenta a la que van los movimientos (por ejemplo, tu banco o Mercado Pago).</Typography>
          <Button component={RouterLink} to="/cuentas" variant="contained" sx={{ mt: 2, minHeight: 44 }}>
            Crear una cuenta
          </Button>
        </Paper>
      </Stack>
    )

  return (
    <Stack spacing={3} sx={{ pb: paso === 'revisar' ? 10 : 0 }}>
      <TituloPagina
        titulo="Importar movimientos"
        ayuda="Subí el archivo que descargás de tu banco o billetera virtual (Excel, CSV, PDF, OFX) o una foto. Teconomy reconoce las fechas, los montos y las categorías, y te muestra todo antes de guardar."
      />
      <input ref={input} type="file" hidden accept={FORMATOS_ACEPTADOS} onChange={(e) => e.target.files?.[0] && void abrir(e.target.files[0])} />

      {paso === 'elegir' && (
        <>
          {error && <Alert severity="info">{error}</Alert>}
          {pedirClave && (
            <Paper
              component="form"
              onSubmit={(e) => {
                e.preventDefault()
                if (clave) void abrir(pedirClave.archivo, clave)
              }}
              sx={{ p: { xs: 2.5, sm: 3 } }}
            >
              <Typography variant="h6" component="h2" sx={{ mb: 0.5 }}>
                Este PDF tiene contraseña
              </Typography>
              <Typography color="text.secondary" sx={{ mb: 2 }}>
                Muchos bancos protegen el resumen con tu número de documento, sin puntos. La contraseña se usa solo para abrir el archivo en tu dispositivo y no se guarda.
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ alignItems: { sm: 'flex-start' } }}>
                <TextField
                  label="Contraseña del PDF"
                  type="password"
                  autoComplete="off"
                  autoFocus
                  value={clave}
                  onChange={(e) => setClave(e.target.value)}
                  error={pedirClave.incorrecta}
                  helperText={pedirClave.incorrecta ? 'Esa contraseña no abre el PDF. Probá de nuevo.' : pedirClave.archivo.name}
                  sx={{ flex: 1 }}
                />
                <Button type="submit" variant="contained" disabled={!clave} sx={{ minHeight: 56 }}>
                  Abrir el PDF
                </Button>
                <Button onClick={() => setPedirClave(null)} sx={{ minHeight: 56 }}>
                  Elegir otro archivo
                </Button>
              </Stack>
            </Paper>
          )}
          <Box
            component="section"
            onDragOver={(e) => {
              e.preventDefault()
              setArrastrando(true)
            }}
            onDragLeave={() => setArrastrando(false)}
            onDrop={soltar}
            sx={(t) => ({
              p: { xs: 3, sm: 6 },
              borderRadius: 4,
              textAlign: 'center',
              border: `2px dashed ${arrastrando ? t.palette.primary.main : alpha(t.palette.primary.main, 0.35)}`,
              bgcolor: arrastrando ? alpha(t.palette.primary.main, 0.06) : 'background.paper',
              transition: 'background-color .15s ease, border-color .15s ease',
            })}
          >
            <Box sx={{ width: 64, height: 64, mx: 'auto', mb: 2, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: 'primary.main', color: 'primary.contrastText' }}>
              <IconoImportar sx={{ fontSize: 32 }} />
            </Box>
            <Typography variant="h5" component="h2">
              Elegí un archivo o arrastralo acá
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1, maxWidth: '46ch', mx: 'auto' }}>
              Sirve el Excel o CSV de tu banco o de Mercado Pago, el PDF del resumen, un archivo OFX o una foto clara del resumen.
            </Typography>
            <Button variant="contained" size="large" onClick={() => input.current?.click()} sx={{ mt: 3, minHeight: 52, px: 4, fontSize: '1.05rem' }}>
              Elegir archivo
            </Button>
          </Box>
          <Paper sx={{ p: { xs: 2, sm: 3 } }}>
            <Typography variant="h6" component="h2" sx={{ fontSize: '1.1rem', mb: 1 }}>
              ¿De dónde saco el archivo?
            </Typography>
            <Stack component="ul" spacing={1} sx={{ m: 0, pl: 2.5 }}>
              <Typography component="li">En tu homebanking o en la app de tu billetera, buscá "Movimientos" y una opción como "Descargar", "Exportar" o "Resumen".</Typography>
              <Typography component="li">Si podés elegir el formato, Excel o CSV funcionan mejor que PDF o foto.</Typography>
              <Typography component="li">El archivo se lee en tu dispositivo: no se sube a ningún lado. Solo se guardan los movimientos que confirmes.</Typography>
            </Stack>
          </Paper>
        </>
      )}

      {paso === 'leyendo' && (
        <Paper sx={{ p: { xs: 3, sm: 5 } }} aria-live="polite">
          <Typography sx={{ fontSize: '1.1rem', mb: 2 }}>{progreso.texto}</Typography>
          <LinearProgress variant={progreso.pc !== undefined ? 'determinate' : 'indeterminate'} value={progreso.pc ?? 0} sx={{ height: 8, borderRadius: 4 }} />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            {nombreArchivo}
          </Typography>
        </Paper>
      )}

      {paso === 'listo' && (
        <Paper sx={{ p: { xs: 3, sm: 5 } }}>
          <Typography variant="h5" component="h2">
            Listo: importaste {importados} {importados === 1 ? 'movimiento' : 'movimientos'}.
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Ya aparecen en tus gastos, ingresos y reportes. Si algo no quedó bien, tocá "Deshacer" en el aviso de abajo y se borra todo lo importado.
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 3 }}>
            <Button component={RouterLink} to="/gastos" variant="contained" sx={{ minHeight: 48 }}>
              Ver mis gastos
            </Button>
            <Button variant="outlined" onClick={reiniciar} sx={{ minHeight: 48 }}>
              Importar otro archivo
            </Button>
          </Stack>
        </Paper>
      )}

      {paso === 'revisar' && lectura && (
        <>
          <Paper sx={{ p: { xs: 2, sm: 3 } }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'flex-end' } }}>
              <TextField
                select
                label="¿De qué cuenta son estos movimientos?"
                value={cuentaId}
                onChange={(e) => setCuentaId(e.target.value)}
                error={!cuentaId}
                helperText={!cuentaId ? 'Elegí la cuenta para poder importar.' : undefined}
                sx={{ flex: 1, minWidth: 0 }}
              >
                {cuentas.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.nombre}
                  </MenuItem>
                ))}
              </TextField>
              <Box sx={{ pb: { sm: cuentaId ? 0.5 : 3 } }}>
                <Button onClick={reiniciar} sx={{ minHeight: 44, px: { xs: 0, sm: 1 } }}>
                  Elegir otro archivo
                </Button>
              </Box>
            </Stack>

            <Typography aria-live="polite" sx={{ fontSize: '1.1rem', mt: 1 }}>
              {movimientos.length === 0 ? (
                'No encontramos movimientos con estas columnas. Revisá abajo cómo leímos el archivo.'
              ) : (
                <>
                  En <b>{nombreArchivo}</b> encontramos {movimientos.length} {movimientos.length === 1 ? 'movimiento' : 'movimientos'}.{' '}
                  {elegidos.length === 0 ? (
                    'No hay movimientos marcados para importar.'
                  ) : (
                    <>
                      Vas a importar{' '}
                      {gastosElegidos.length > 0 && (
                        <>
                          <b>{cuantos(gastosElegidos.length, 'gasto', 'gastos')}</b> por {moneda.format(suma(gastosElegidos))}
                        </>
                      )}
                      {gastosElegidos.length > 0 && ingresosElegidos.length > 0 && ' y '}
                      {ingresosElegidos.length > 0 && (
                        <>
                          <b>{cuantos(ingresosElegidos.length, 'ingreso', 'ingresos')}</b> por {moneda.format(suma(ingresosElegidos))}
                        </>
                      )}
                      .
                    </>
                  )}
                </>
              )}
            </Typography>
            {repetidos > 0 && (
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                {repetidos === 1 ? '1 ya estaba anotado y quedó' : `${repetidos} ya estaban anotados y quedaron`} sin marcar, para que no se dupliquen.
              </Typography>
            )}
            {lectura.esTarjeta && (
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                Parece el resumen de una tarjeta de crédito: los consumos se toman como gastos y el pago del resumen queda sin marcar.
              </Typography>
            )}
            {resultado?.moneda && !/^(ARS|\$|PESOS?)$/.test(resultado.moneda) && (
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                Los montos de este archivo están en {resultado.moneda}. Elegí una cuenta en esa moneda, o tenelo en cuenta antes de importar.
              </Typography>
            )}
            {resultado?.otraMoneda && (
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                {resultado.otraMoneda.cantidad === 1 ? '1 movimiento' : `${resultado.otraMoneda.cantidad} movimientos`} en {resultado.otraMoneda.monedas.join(' y ')}{' '}
                {resultado.otraMoneda.cantidad === 1 ? 'quedó' : 'quedaron'} afuera: solo se importan los de {resultado.moneda}.
              </Typography>
            )}
            {(resultado?.fallidas ?? 0) > 0 && (
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                {resultado!.fallidas} {resultado!.fallidas === 1 ? 'operación rechazada o pendiente no se importa' : 'operaciones rechazadas o pendientes no se importan'}.
              </Typography>
            )}
            {(resultado?.descartadas ?? 0) > 0 && (
              <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                {resultado!.descartadas === 1
                  ? 'Dejamos afuera 1 renglón que no parecía un movimiento (título, saldo o total).'
                  : `Dejamos afuera ${resultado!.descartadas} renglones que no parecían movimientos (títulos, saldos o totales).`}
              </Typography>
            )}

            <Divider sx={{ my: 2 }} />
            <Button onClick={() => setVerColumnas((v) => !v)} aria-expanded={verColumnas} sx={{ px: 0 }}>
              {verColumnas ? 'Ocultar cómo leímos el archivo' : '¿Algo no se ve bien? Revisá cómo leímos el archivo'}
            </Button>
            <Collapse in={verColumnas}>
              <Columnas filas={filas} lectura={lectura} onRol={cambiarRol} />
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={{ xs: 1, md: 4 }} sx={{ mt: 2 }}>
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    Si un monto no dice si entró o salió, tomarlo como:
                  </Typography>
                  <RadioGroup row value={opciones.sinSigno} onChange={(e) => setOpciones({ ...opciones, sinSigno: e.target.value as Opciones['sinSigno'] })}>
                    <FormControlLabel value="gasto" control={<Radio />} label="Gasto" />
                    <FormControlLabel value="ingreso" control={<Radio />} label="Ingreso" />
                  </RadioGroup>
                </Box>
                <FormControlLabel
                  control={<Checkbox checked={opciones.invertir} onChange={(e) => setOpciones({ ...opciones, invertir: e.target.checked })} />}
                  label="Los gastos y los ingresos aparecen al revés"
                />
              </Stack>
            </Collapse>
          </Paper>

          {movimientos.length > 0 && (
            <Paper sx={{ p: { xs: 2, sm: 3 } }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 1, mb: 1 }}>
                <Typography variant="h6" component="h2" sx={{ fontSize: '1.15rem' }}>
                  Revisá los movimientos
                </Typography>
                <Stack direction="row" spacing={1}>
                  <Button size="small" onClick={() => marcarTodos(true)}>
                    Marcar todos
                  </Button>
                  <Button size="small" onClick={() => marcarTodos(false)}>
                    Desmarcar todos
                  </Button>
                </Stack>
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Podés cambiar la categoría o pasar un movimiento de gasto a ingreso con el menú de cada fila.
              </Typography>
              <ListaMovimientos movimientos={movimientos.slice(0, mostrar)} hoy={hoy} onEditar={editar} />
              {movimientos.length > mostrar && (
                <Button onClick={() => setMostrar((m) => m + POR_PAGINA)} sx={{ mt: 2 }}>
                  Mostrar {Math.min(POR_PAGINA, movimientos.length - mostrar)} más (quedan {movimientos.length - mostrar})
                </Button>
              )}
            </Paper>
          )}

          {/* Barra fija para confirmar, siempre a mano */}
          <Paper
            elevation={6}
            sx={{
              position: 'sticky',
              bottom: { xs: 'calc(88px + env(safe-area-inset-bottom))', md: 16 },
              p: { xs: 1.5, sm: 2 },
              display: 'flex',
              flexWrap: { xs: 'nowrap', sm: 'wrap' },
              alignItems: 'center',
              gap: 1.5,
              zIndex: 2,
            }}
          >
            <Typography sx={{ flex: '1 1 14rem', display: { xs: 'none', sm: 'block' } }}>
              {!cuentaId ? 'Elegí la cuenta de arriba para importar.' : elegidos.length === 0 ? 'No hay movimientos marcados.' : `${elegidos.length} ${elegidos.length === 1 ? 'movimiento marcado' : 'movimientos marcados'}.`}
            </Typography>
            <Button onClick={reiniciar} sx={{ minHeight: 48 }}>
              Cancelar
            </Button>
            <Button variant="contained" size="large" disabled={!cuentaId || elegidos.length === 0} onClick={importar} sx={{ minHeight: 48, flex: { xs: 1, sm: 'none' } }}>
              Importar {elegidos.length > 0 ? elegidos.length : ''} {elegidos.length === 1 ? 'movimiento' : 'movimientos'}
            </Button>
          </Paper>
        </>
      )}
    </Stack>
  )
}

// Primeras filas del archivo, con un selector arriba de cada columna
function Columnas({ filas, lectura, onRol }: { filas: Filas; lectura: Lectura; onRol: (j: number, r: Rol) => void }) {
  const datos = filas.slice(lectura.filaEncabezado + 1).filter((f) => f.some((c) => String(c ?? '').trim())).slice(0, 6)
  const celda = (c: unknown) => (c instanceof Date ? c.toLocaleDateString('es-AR') : String(c ?? ''))
  return (
    <Box sx={{ overflowX: 'auto', mt: 1 }}>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Elegí qué es cada columna. Con la fecha y el monto alcanza; la descripción ayuda a poner la categoría.
      </Typography>
      <Box component="table" sx={{ borderCollapse: 'collapse', minWidth: '100%', fontSize: '0.9rem', '& td, & th': { p: 1, borderBottom: 1, borderColor: 'divider', textAlign: 'left', verticalAlign: 'top', maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }}>
        <thead>
          <tr>
            {lectura.roles.map((r, j) => (
              <th key={j}>
                <NativeSelect value={r} onChange={(e) => onRol(j, e.target.value as Rol)} inputProps={{ 'aria-label': `Columna ${j + 1}` }} sx={{ fontWeight: r === 'ignorar' ? 400 : 700, minWidth: 170 }}>
                  {ROLES.map((o) => (
                    <option key={o.rol} value={o.rol}>
                      {o.texto}
                    </option>
                  ))}
                </NativeSelect>
                {lectura.filaEncabezado >= 0 && (
                  <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.5 }}>
                    {celda(filas[lectura.filaEncabezado][j])}
                  </Typography>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {datos.map((f, i) => (
            <tr key={i}>
              {lectura.roles.map((r, j) => (
                <td key={j} style={{ opacity: r === 'ignorar' ? 0.55 : 1 }}>
                  {celda(f[j])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </Box>
    </Box>
  )
}

function ListaMovimientos({ movimientos, hoy, onEditar }: { movimientos: Movimiento[]; hoy: string; onEditar: (clave: string, c: Partial<Movimiento>) => void }) {
  const conAnio = movimientos.some((m) => m.fecha.slice(0, 4) !== hoy.slice(0, 4))
  const ordenados = [...movimientos].sort((a, b) => b.fecha.localeCompare(a.fecha))
  return (
    <>
      {agruparPorDia(ordenados).map((g, gi) => (
        <Box key={g.fecha} sx={{ mt: gi > 0 ? 2 : 0 }}>
          <EncabezadoDia fecha={g.fecha} hoy={hoy} conAnio={conAnio} />
          {g.items.map((m, i) => (
            <Box key={m.clave}>
              {i > 0 && <Divider />}
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', py: 1, opacity: m.incluir ? 1 : 0.55 }}>
                <Checkbox
                  checked={m.incluir}
                  onChange={(e) => onEditar(m.clave, { incluir: e.target.checked })}
                  slotProps={{ input: { 'aria-label': `Importar ${m.descripcion || m.categoria} por ${moneda.format(m.monto)}` } }}
                  sx={{ '& .MuiSvgIcon-root': { fontSize: 28 } }}
                />
                <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
                  <ChipCategoria nombre={m.categoria} tam={36} conTexto={false} />
                </Box>
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography noWrap title={m.descripcion}>
                    {m.descripcion || 'Sin descripción'}
                  </Typography>
                  <NativeSelect
                    value={`${m.tipo}|${m.categoria}`}
                    onChange={(e) => {
                      const [tipo, categoria] = e.target.value.split('|')
                      onEditar(m.clave, { tipo: tipo as Movimiento['tipo'], categoria })
                    }}
                    inputProps={{ 'aria-label': 'Tipo y categoría' }}
                    sx={{ fontSize: '0.9rem', color: 'text.secondary', maxWidth: '100%' }}
                  >
                    <optgroup label="Gasto">
                      {CATEGORIAS_GASTO.map((c) => (
                        <option key={c} value={`gasto|${c}`}>
                          Gasto · {c}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Ingreso">
                      {CATEGORIAS_INGRESO.map((c) => (
                        <option key={c} value={`ingreso|${c}`}>
                          Ingreso · {c}
                        </option>
                      ))}
                    </optgroup>
                  </NativeSelect>
                  {m.repetido && (
                    <Typography variant="body2" color="text.secondary">
                      Ya estaba anotado
                    </Typography>
                  )}
                  {m.aviso && (
                    <Typography variant="body2" color="text.secondary">
                      {m.aviso}
                    </Typography>
                  )}
                  {m.fecha > hoy && (
                    <Typography variant="body2" color="text.secondary">
                      Fecha futura
                    </Typography>
                  )}
                </Box>
                <Typography sx={{ fontWeight: 600, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', color: m.tipo === 'gasto' ? 'text.primary' : colorIngreso }}>
                  {m.tipo === 'gasto' ? '−' : '+'}
                  {moneda.format(m.monto)}
                </Typography>
              </Stack>
            </Box>
          ))}
        </Box>
      ))}
    </>
  )
}
