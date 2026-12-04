// Importador universal: convierte cualquier tabla de movimientos (Excel, CSV, PDF, foto…)
// en gastos e ingresos listos para revisar. Es lógica pura: no toca la pantalla ni la base,
// así se puede probar con casos reales de bancos y billeteras.
import { CATEGORIAS_GASTO, CATEGORIAS_INGRESO, type Gasto, type Ingreso } from './models'

export type Celda = string | number | Date | null | undefined
export type Filas = Celda[][]

export type Rol = 'fecha' | 'descripcion' | 'monto' | 'debito' | 'credito' | 'saldo' | 'moneda' | 'estado' | 'ignorar'

export interface Lectura {
  filaEncabezado: number // -1 si el archivo no tiene encabezados
  roles: Rol[] // un rol por columna
  seguro: boolean // false: conviene que la persona confirme las columnas
  esTarjeta?: boolean // parece un resumen de tarjeta de crédito (los consumos vienen en positivo)
}

// Opciones iniciales según lo que se ve en el archivo. En un resumen de tarjeta los consumos vienen
// en positivo y los pagos en negativo (al revés que en una cuenta); si no hay ningún negativo,
// todo se toma como gasto sin necesidad de dar vuelta nada.
export function opcionesSugeridas(filas: Filas, lectura: Lectura): Opciones {
  const j = lectura.roles.indexOf('monto')
  const hayNegativos = j >= 0 && filas.some((f, i) => i > lectura.filaEncabezado && (leerMonto(f[j]) ?? 0) < 0)
  return { sinSigno: 'gasto', invertir: Boolean(lectura.esTarjeta && hayNegativos) }
}

export interface Opciones {
  // Cuando el archivo no dice qué es gasto y qué ingreso (todos los montos positivos)
  sinSigno: 'gasto' | 'ingreso'
  invertir: boolean // los signos vienen al revés (ej.: resumen de tarjeta)
}

export interface Movimiento {
  clave: string // identifica la fila (para casillas y edición)
  fecha: string // YYYY-MM-DD
  descripcion: string
  monto: number // siempre positivo
  tipo: 'gasto' | 'ingreso'
  categoria: string
  repetido: boolean // ya estaba anotado
  incluir: boolean
  aviso?: string // por qué quedó sin marcar (ej.: pago de la tarjeta)
}

export interface Resultado {
  movimientos: Movimiento[]
  descartadas: number // filas que no parecían movimientos
  fallidas?: number // operaciones rechazadas, canceladas o pendientes (no se importan)
  moneda?: string // si el archivo dice la moneda (ARS, USD…)
  otraMoneda?: { cantidad: number; monedas: string[] } // filas en otras monedas que quedaron afuera
}

// ---------- Texto ----------
export const normalizar = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9%&]+/g, ' ')
    .trim()

const texto = (c: Celda): string => {
  if (c == null) return ''
  if (c instanceof Date) return c.toISOString().slice(0, 10)
  return String(c).replace(/\s+/g, ' ').trim()
}

// ---------- Fechas ----------
const MESES: Record<string, number> = {
  ene: 1, jan: 1, feb: 2, mar: 3, abr: 4, apr: 4, may: 5, jun: 6, jul: 7, ago: 8, aug: 8,
  sep: 9, set: 9, oct: 10, nov: 11, dic: 12, dec: 12,
}

const dosDig = (n: number) => String(n).padStart(2, '0')

function armarFecha(a: number, m: number, d: number): string | null {
  if (a < 100) a += 2000
  if (m < 1 || m > 12 || d < 1 || d > 31 || a < 1990 || a > 2100) return null
  const f = new Date(a, m - 1, d)
  if (f.getMonth() !== m - 1) return null // 31/02 y similares
  return `${a}-${dosDig(m)}-${dosDig(d)}`
}

// Acepta "04/12/2026", "4-12-26", "2026-12-04", "2026-12-04T10:00:00", "04 dic 2026", "04/12"
// (sin año: se toma el año de `hoy`, o el anterior si la fecha quedaría en el futuro)
// y números de serie de Excel. Se asume día/mes, como en Argentina.
export function leerFecha(c: Celda, hoy: string): string | null {
  if (c == null || c === '') return null
  if (c instanceof Date) return isNaN(c.getTime()) ? null : armarFecha(c.getFullYear(), c.getMonth() + 1, c.getDate())
  if (typeof c === 'number') {
    if (c > 20000 && c < 80000) {
      const f = new Date(Date.UTC(1899, 11, 30) + Math.floor(c) * 86400000)
      return armarFecha(f.getUTCFullYear(), f.getUTCMonth() + 1, f.getUTCDate())
    }
    return null
  }
  const s = c.trim().toLowerCase()
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)
  if (m) return armarFecha(+m[1], +m[2], +m[3])
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?!\d)/)
  if (m) return armarFecha(+m[3], +m[2], +m[1])
  m = s.match(/^(\d{1,2})[\s\-/.]+([a-z]{3})([a-z]*)\.?[\s\-/.]+(\d{2,4})(?!\d)/)
  if (m && MESES[m[2]]) {
    // Resúmenes de tarjeta (Prisma): "26 Setiem 05" es año 26, septiembre, día 5. Se reconoce por el mes
    // escrito con 4 letras o más y dos números de dos cifras, cuando el primero es un año posible.
    const anioCorto = +hoy.slice(2, 4)
    const esPrisma = m[1].length === 2 && m[4].length === 2 && (m[2] + m[3]).length >= 4 && +m[1] <= anioCorto && +m[1] >= anioCorto - 5
    return esPrisma ? armarFecha(+m[1], MESES[m[2]], +m[4]) : armarFecha(+m[4], MESES[m[2]], +m[1])
  }
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})$/) ?? s.match(/^(\d{1,2})[\s\-/.]+([a-z]{3})[a-z]*\.?$/)
  if (m) {
    const mes = /\d/.test(m[2]) ? +m[2] : MESES[m[2]]
    if (!mes) return null
    const anio = +hoy.slice(0, 4)
    const f = armarFecha(anio, mes, +m[1])
    return f && f > hoy ? armarFecha(anio - 1, mes, +m[1]) : f
  }
  return null
}

// ---------- Montos ----------
// Entiende "$ 1.234,56", "-1234.56", "(500)", "500-", "1,234.56", "U$S 10" y números ya leídos del Excel
export function leerMonto(c: Celda): number | null {
  if (c == null || c === '') return null
  if (typeof c === 'number') return isFinite(c) ? c : null
  if (c instanceof Date) return null
  let s = c.trim()
  if (!s) return null
  let negativo = false
  if (/^\(.*\)$/.test(s)) {
    negativo = true
    s = s.slice(1, -1)
  }
  if (/-\s*$/.test(s)) {
    negativo = true
    s = s.replace(/-\s*$/, '')
  }
  s = s.replace(/^\+\s*/, '').replace(/^(ars|usd|u\$s|us\$|\$)\s*/i, '').replace(/\s*(ars|usd)$/i, '')
  if (/^-/.test(s.replace(/\s/g, ''))) {
    negativo = !negativo
    s = s.replace(/^\s*-\s*/, '')
  }
  s = s.replace(/^\$\s*/, '').replace(/\s/g, '')
  if (!/^\d[\d.,]*$/.test(s)) return null
  const ultPunto = s.lastIndexOf('.')
  const ultComa = s.lastIndexOf(',')
  let n: number
  if (ultPunto >= 0 && ultComa >= 0) {
    // el último separador es el decimal
    n = ultComa > ultPunto ? +s.replace(/\./g, '').replace(',', '.') : +s.replace(/,/g, '')
  } else if (ultComa >= 0) {
    const dec = s.length - ultComa - 1
    n = (s.match(/,/g)!.length === 1 && dec !== 3) || dec <= 2 ? +s.replace(',', '.') : +s.replace(/,/g, '')
  } else if (ultPunto >= 0) {
    const dec = s.length - ultPunto - 1
    // "1.234" o "1.234.567": puntos de miles (formato argentino)
    n = dec === 3 || s.match(/\./g)!.length > 1 ? +s.replace(/\./g, '') : +s
  } else n = +s
  if (!isFinite(n)) return null
  return negativo ? -n : n
}

// ---------- Columnas ----------
const PISTAS: Record<Exclude<Rol, 'ignorar'>, string[]> = {
  fecha: ['fecha', 'f operacion', 'fecha operacion', 'fecha de operacion', 'fecha de origen', 'fecha movimiento', 'date', 'release date', 'dia', 'fecha valor'],
  descripcion: ['descripcion', 'concepto', 'detalle', 'movimiento', 'comercio', 'establecimiento', 'description', 'motivo', 'referencia', 'transaction type', 'operacion', 'observaciones', 'leyenda', 'nombre'],
  monto: ['monto', 'importe', 'valor', 'amount', 'net amount', 'transaction net amount', 'monto neto', 'importe en pesos', 'pesos', 'total'],
  debito: ['debito', 'debitos', 'debe', 'egreso', 'egresos', 'salida', 'salidas', 'cargo', 'retiro', 'gasto', 'gastos', 'debit', 'debit amount', 'net debit amount', 'withdrawal'],
  credito: ['credito', 'creditos', 'haber', 'ingreso', 'ingresos', 'entrada', 'entradas', 'deposito', 'abono', 'credit', 'credit amount', 'net credit amount'],
  saldo: ['saldo', 'balance', 'partial balance', 'saldo parcial', 'saldo disponible', 'balance amount', 'saldo en cuenta'],
  moneda: ['moneda', 'currency', 'divisa'],
  estado: ['estado', 'status', 'tipo de movimiento'],
}

// Qué columna es según su título. Gana la pista más larga; a igual largo, la que está al principio
// ("Saldo Pesos" es saldo, no monto). "prioridad" es la posición de la pista en su lista (menor = más típica).
function encabezado(c: Celda): { rol: Rol; prioridad: number } | null {
  const t = normalizar(texto(c))
  if (!t || t.length > 40) return null
  let mejor: { rol: Rol; puntos: number; prioridad: number } | null = null
  for (const [rol, pistas] of Object.entries(PISTAS) as [Rol, string[]][]) {
    pistas.forEach((p, prioridad) => {
      const coincide = t === p || t.startsWith(p + ' ') || t.endsWith(' ' + p) || t.includes(' ' + p + ' ')
      const puntos = p.length + (t === p ? 1 : t.startsWith(p) ? 0.5 : 0)
      if (coincide && (!mejor || puntos > mejor.puntos)) mejor = { rol, puntos, prioridad }
    })
  }
  return mejor ? { rol: (mejor as { rol: Rol }).rol, prioridad: (mejor as { prioridad: number }).prioridad } : null
}
const rolDeEncabezado = (c: Celda): Rol | null => encabezado(c)?.rol ?? null

const tieneDatos = (fila: Celda[]) => fila.some((c) => texto(c) !== '')

// Busca la fila de encabezados entre las primeras 40 (los bancos ponen logos y datos arriba)
function buscarEncabezado(filas: Filas): number {
  let mejor = -1
  let puntos = 1
  for (let i = 0; i < Math.min(filas.length, 40); i++) {
    const roles = new Set(filas[i].map(rolDeEncabezado).filter(Boolean))
    const p = roles.size + (roles.has('fecha') ? 1 : 0) + (roles.has('monto') || roles.has('debito') ? 1 : 0)
    if (p > puntos) {
      puntos = p
      mejor = i
    }
  }
  return puntos >= 3 ? mejor : -1
}

// Cuánto de cada columna parece fecha / número / texto (para archivos sin encabezados o con nombres raros)
function perfilColumnas(filas: Filas, desde: number, hoy: string) {
  const ancho = Math.max(0, ...filas.map((f) => f.length))
  const enc = desde > 0 ? normalizar(filas[desde - 1].map(texto).join('|')) : ''
  const llenasEnc = desde > 0 ? filas[desde - 1].filter((c) => texto(c) !== '').length : 0
  const muestra = filas
    .slice(desde, desde + 200)
    .filter((f) => {
      const llenas = f.filter((c) => texto(c) !== '').length
      return llenas > 0 && (llenasEnc < 4 || llenas >= 2) && normalizar(f.map(texto).join('|')) !== enc
    })
  return Array.from({ length: ancho }, (_, j) => {
    let fechas = 0, numeros = 0, textos = 0, negativos = 0, llenas = 0
    const distintos = new Set<string>()
    for (const f of muestra) {
      const c = f[j]
      const t = texto(c)
      if (!t) continue
      llenas++
      distintos.add(t)
      if (leerFecha(c, hoy)) fechas++
      else {
        const n = leerMonto(c)
        if (n !== null) {
          numeros++
          if (n < 0) negativos++
        } else if (/[a-z]/i.test(t)) textos++
      }
    }
    const tot = Math.max(1, llenas)
    return { fecha: fechas / tot, numero: numeros / tot, texto: textos / tot, negativos, llenas, distintos: distintos.size }
  })
}

export function detectarColumnas(filas: Filas, hoy: string, nombreArchivo = ''): Lectura {
  const enc = buscarEncabezado(filas)
  const perfil = perfilColumnas(filas, enc + 1, hoy)
  const roles: Rol[] = perfil.map(() => 'ignorar')
  if (enc >= 0) {
    const elegidas = new Map<Rol, { j: number; prioridad: number }>()
    filas[enc].forEach((c, j) => {
      const e = encabezado(c)
      if (!e || j >= roles.length) return
      if (e.rol === 'descripcion' && perfil[j].llenas > 0 && perfil[j].texto < 0.3) return // "Referencia" con números
      const antes = elegidas.get(e.rol)
      if (!antes || e.prioridad < antes.prioridad) elegidas.set(e.rol, { j, prioridad: e.prioridad })
    })
    for (const [r, { j }] of elegidas) roles[j] = r
    // un encabezado "fecha" sin fechas debajo no sirve (pasa con "fecha valor" vacía, por ejemplo)
    roles.forEach((r, j) => {
      if (r === 'fecha' && perfil[j].fecha < 0.5) roles[j] = 'ignorar'
      if ((r === 'monto' || r === 'debito' || r === 'credito' || r === 'saldo') && perfil[j].numero < 0.3) roles[j] = 'ignorar'
    })
  }
  // Lo que falte se completa mirando el contenido
  const libre = (j: number) => roles[j] === 'ignorar'
  if (!roles.includes('fecha')) {
    const j = perfil.findIndex((p, k) => libre(k) && p.fecha >= 0.6)
    if (j >= 0) roles[j] = 'fecha'
  }
  if (!roles.includes('monto') && !roles.includes('debito') && !roles.includes('credito')) {
    const nums = perfil.map((p, k) => ({ p, k })).filter(({ p, k }) => libre(k) && p.numero >= 0.6)
    if (nums.length > 0) {
      // si hay varias, la de saldo suele ser la última y la que nunca es negativa; el monto, la que tiene signos
      const conSigno = nums.find(({ p }) => p.negativos > 0)
      const elegida = conSigno ?? (nums.length > 1 ? nums[nums.length - 2] : nums[0])
      roles[elegida.k] = 'monto'
      if (nums.length > 1 && !roles.includes('saldo')) {
        const ultima = nums[nums.length - 1]
        if (ultima.k !== elegida.k) roles[ultima.k] = 'saldo'
      }
    }
  }
  if (!roles.includes('descripcion')) {
    const cand = perfil
      .map((p, k) => ({ p, k }))
      .filter(({ p, k }) => libre(k) && p.texto >= 0.5)
      .sort((a, b) => b.p.distintos - a.p.distintos)
    if (cand.length > 0) roles[cand[0].k] = 'descripcion'
  }
  const hayMonto = roles.includes('monto') || roles.includes('debito') || roles.includes('credito')
  const seguro = enc >= 0 && roles.includes('fecha') && hayMonto && roles.includes('descripcion')
  return { filaEncabezado: enc, roles, seguro, esTarjeta: pareceTarjeta(filas, enc, roles, nombreArchivo) }
}

// Resumen de tarjeta de crédito: no tiene saldo, los consumos vienen en positivo
// y aparece el pago del resumen (en negativo) o el nombre de la tarjeta.
const PAGO_TARJETA = /(^| )(su pago|pago recibido|pago de (la )?tarjeta|pago tarjeta|pago del resumen|pago resumen|pago en (pesos|dolares)|payment received)( |$)/
function pareceTarjeta(filas: Filas, enc: number, roles: Rol[], nombreArchivo: string): boolean {
  if (roles.includes('saldo') || roles.includes('debito') || roles.includes('credito')) return false
  const jM = roles.indexOf('monto')
  const jD = roles.indexOf('descripcion')
  if (jM < 0) return false
  let pos = 0, neg = 0, pago = false
  filas.forEach((f, i) => {
    if (i <= enc) return
    const n = leerMonto(f[jM])
    if (n === null || n === 0) return
    if (n > 0) pos++
    else {
      neg++
      if (jD >= 0 && PAGO_TARJETA.test(normalizar(texto(f[jD])))) pago = true
    }
  })
  const descs = jD >= 0 ? filas.slice(enc + 1, enc + 40).map((f) => texto(f[jD])) : []
  const encabezado = normalizar([nombreArchivo, ...filas.slice(0, Math.max(enc, 0) + 1).flat().map(texto), ...descs].join(' '))
  const nombreTarjeta = /(^| )(tarjeta|visa|mastercard|master|amex|american express|cabal|credit card|naranja)( |$)/.test(encabezado)
  const cuotas = descs.filter((d) => /\(cuota \d+ de \d+\)|\s\d{2}\/\d{2}$/.test(d)).length
  return pos > 0 && pos >= neg * 2 && (pago || nombreTarjeta || cuotas >= 2)
}

export const lecturaCompleta = (roles: Rol[]) =>
  roles.includes('fecha') && (roles.includes('monto') || roles.includes('debito') || roles.includes('credito'))

// ---------- Categorías ----------
const PALABRAS_GASTO: Record<string, string[]> = {
  Alimentos: ['coto', 'carrefour', 'dia %', 'supermercado', 'super', 'jumbo', 'disco', 'vea', 'changomas', 'walmart', 'la anonima', 'almacen', 'verduleria', 'carniceria', 'panaderia', 'rappi', 'pedidosya', 'pedidos ya', 'mcdonald', 'burger', 'starbucks', 'cafe', 'kiosco', 'maxikiosco', 'restaurant', 'resto', 'pizzeria', 'heladeria', 'dietetica', 'fiambreria', 'autoservicio', 'mayorista', 'makro', 'diarco', 'vital'],
  Transporte: ['sube', 'ypf', 'shell', 'axion', 'puma', 'uber', 'cabify', 'didi', 'peaje', 'ausa', 'estacionamiento', 'cochera', 'trenes', 'nafta', 'combustible', 'taxi', 'remis', 'aerolineas', 'flybondi', 'jetsmart', 'despegar'],
  Vivienda: ['alquiler', 'expensas', 'consorcio', 'inmobiliaria', 'hipoteca', 'easy', 'sodimac', 'ferreteria', 'pintureria'],
  Servicios: ['edenor', 'edesur', 'epec', 'edea', 'metrogas', 'naturgy', 'camuzzi', 'ecogas', 'aysa', 'aguas', 'personal', 'claro', 'movistar', 'telecentro', 'fibertel', 'telecom', 'flow', 'directv', 'abl', 'arba', 'agip', 'afip', 'arca', 'municipalidad', 'seguro', 'monotributo', 'internet', 'luz', 'gas', 'microsoft', 'google', 'apple', 'icloud', 'adobe', 'openai', 'chatgpt', 'claude'],
  Salud: ['farmacia', 'farmacity', 'osde', 'swiss medical', 'galeno', 'medife', 'omint', 'sancor salud', 'ioma', 'pami', 'hospital', 'clinica', 'sanatorio', 'odontolog', 'laboratorio', 'optica', 'medico', 'kinesio', 'psicolog'],
  Educación: ['universidad', 'facultad', 'colegio', 'escuela', 'instituto', 'udemy', 'coursera', 'platzi', 'libreria', 'cuota escolar', 'matricula', 'curso'],
  Ocio: ['netflix', 'spotify', 'disney', 'hbo', 'max', 'paramount', 'prime video', 'youtube', 'steam', 'playstation', 'xbox', 'nintendo', 'cine', 'cinemark', 'hoyts', 'showcase', 'ticketek', 'all access', 'passline', 'bar', 'cerveceria', 'boliche', 'teatro', 'gimnasio', 'megatlon', 'sportclub'],
  Ropa: ['zara', 'adidas', 'nike', 'puma store', 'dexter', 'grimoldi', 'h&m', 'indumentaria', 'zapateria', 'calzado', 'ropa', 'vestimenta', 'mimo', 'cheeky', 'equus', 'kosiuko'],
}

const PALABRAS_INGRESO: Record<string, string[]> = {
  Sueldo: ['sueldo', 'haberes', 'salario', 'remuneracion', 'aguinaldo', 'sac', 'acreditacion de haberes'],
  Freelance: ['honorarios', 'factura', 'freelance', 'servicios prestados'],
  Ventas: ['venta', 'ventas', 'cobro', 'mercado libre', 'mercadolibre'],
  Inversiones: ['plazo fijo', 'intereses', 'interes', 'rendimiento', 'rendimientos', 'dividendo', 'fci', 'rescate', 'cedear'],
  Regalos: ['regalo', 'cumpleanos'],
}

// Palabras que indican que entró dinero aunque el archivo no tenga signo
const SENIALES_INGRESO = ['acreditacion', 'transferencia recibida', 'recibiste', 'deposito', 'reintegro', 'devolucion', 'cobro', 'haberes', 'sueldo', 'ingreso de dinero', 'rendimiento', 'intereses ganados']

const contiene = (norm: string, p: string) => {
  const n = normalizar(p).replace(/ %$/, '')
  return new RegExp(`(^| )${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}( |$)`).test(norm)
}

const palabrasClave = (desc: string) =>
  normalizar(desc)
    .split(' ')
    .filter((w) => w.length >= 3 && !/^\d+$/.test(w))

// Aprende de lo que la persona ya anotó: "coto" → Alimentos si así lo cargó antes
export function aprenderCategorias(gastos: Pick<Gasto, 'descripcion' | 'categoria'>[], ingresos: Pick<Ingreso, 'descripcion' | 'categoria'>[]) {
  const armar = (items: { descripcion: string; categoria: string }[]) => {
    const conteo = new Map<string, Map<string, number>>()
    for (const it of items) {
      for (const w of palabrasClave(it.descripcion).slice(0, 3)) {
        const m = conteo.get(w) ?? new Map<string, number>()
        m.set(it.categoria, (m.get(it.categoria) ?? 0) + 1)
        conteo.set(w, m)
      }
    }
    const final = new Map<string, string>()
    conteo.forEach((m, w) => {
      const [cat] = [...m.entries()].sort((a, b) => b[1] - a[1])[0]
      if (cat !== 'Otros') final.set(w, cat)
    })
    return final
  }
  return { gasto: armar(gastos), ingreso: armar(ingresos) }
}

export type Aprendido = ReturnType<typeof aprenderCategorias>

export function sugerirCategoria(desc: string, tipo: 'gasto' | 'ingreso', aprendido?: Aprendido): string {
  const norm = normalizar(desc)
  const propio = aprendido?.[tipo]
  if (propio) for (const w of palabrasClave(desc)) {
    const c = propio.get(w)
    if (c) return c
  }
  const tabla = tipo === 'gasto' ? PALABRAS_GASTO : PALABRAS_INGRESO
  const validas: readonly string[] = tipo === 'gasto' ? CATEGORIAS_GASTO : CATEGORIAS_INGRESO
  for (const [cat, palabras] of Object.entries(tabla)) {
    if (validas.includes(cat) && palabras.some((p) => contiene(norm, p))) return cat
  }
  return 'Otros'
}

// ---------- Armado de movimientos ----------
const FALLIDA = /(fail|fallid|rechaz|cancel|pendient|pending|reject|declin|revert|anulad|expired|vencid)/
// Rótulos de totales y saldos (no son movimientos). "TOTAL DISTRIBUIDORA SA" o "SALDO A FAVOR AFIP" sí lo son.
export const ROTULO_DE_TOTAL =
  /^((sub)?total(es)?( (de |del |a )?(los )?(debitos|creditos|movimientos|consumos|periodo|mes|pagar|general|pesos|dolares|cuotas|transportar|en pesos|en dolares)\b.*)?|saldo (anterior|inicial|final|actual|al\b.*|de apertura|de cierre|promedio.*|del periodo|a transportar)|transporte|subtotal.*|saldo)$/
const FILA_DE_TOTAL = /^(total|totales|saldo anterior|saldo inicial|saldo final|saldo al|subtotal|saldo de apertura|saldo de cierre)/

export function armarMovimientos(
  filas: Filas,
  lectura: Lectura,
  opciones: Opciones,
  hoy: string,
  existentes: { gastos: Pick<Gasto, 'fecha' | 'monto'>[]; ingresos: Pick<Ingreso, 'fecha' | 'monto'>[] },
  aprendido?: Aprendido,
): Resultado {
  const col = (r: Rol) => lectura.roles.indexOf(r)
  const jFecha = col('fecha'), jDesc = col('descripcion'), jMonto = col('monto'), jDeb = col('debito'), jCred = col('credito'), jSaldo = col('saldo')
  const jMoneda = col('moneda'), jEstado = col('estado')
  // Si hay columna de moneda: se importa una sola (pesos si hay, si no la más usada)
  let monedaElegida: string | undefined
  const otras = new Map<string, number>()
  if (jMoneda >= 0) {
    const conteo = new Map<string, number>()
    filas.forEach((f, i) => {
      if (i <= lectura.filaEncabezado) return
      const m = texto(f[jMoneda]).toUpperCase()
      if (m) conteo.set(m, (conteo.get(m) ?? 0) + 1)
    })
    const pesos = [...conteo.keys()].find((m) => /^(ARS|\$|PESOS?)$/.test(m))
    monedaElegida = pesos ?? [...conteo.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
  }
  let fallidas = 0
  const yaEsta = new Set([
    ...existentes.gastos.map((g) => `g|${g.fecha}|${g.monto.toFixed(2)}`),
    ...existentes.ingresos.map((i) => `i|${i.fecha}|${i.monto.toFixed(2)}`),
  ])
  const movimientos: Movimiento[] = []
  let descartadas = 0
  let saldoAnterior: number | null = null
  let ultimaFecha: string | null = null

  // Si el archivo va del más nuevo al más viejo, se recorre al revés para que el saldo anterior sea el correcto
  const fechasEnOrden = filas
    .map((f, i) => (i > lectura.filaEncabezado && jFecha >= 0 ? leerFecha(f[jFecha], hoy) : null))
    .filter((f): f is string => f !== null)
  let bajan = 0, suben = 0
  fechasEnOrden.forEach((f, k) => {
    if (k === 0) return
    if (f < fechasEnOrden[k - 1]) bajan++
    else if (f > fechasEnOrden[k - 1]) suben++
  })
  const descendente = bajan > suben
  const indices = filas.map((_, i) => i)
  if (descendente) indices.reverse()

  indices.forEach((i) => {
    const fila = filas[i]
    if (i <= lectura.filaEncabezado || !tieneDatos(fila)) return
    const desc = jDesc >= 0 ? texto(fila[jDesc]) : ''
    let fecha = jFecha >= 0 ? leerFecha(fila[jFecha], hoy) : null
    // Fecha solo en el primer movimiento del día: los siguientes la heredan (si tienen importe y la celda está vacía)
    if (!fecha && !descendente && ultimaFecha && jFecha >= 0 && texto(fila[jFecha]) === '' && desc && !ROTULO_DE_TOTAL.test(normalizar(desc)))
      fecha = ultimaFecha
    const saldo = jSaldo >= 0 ? leerMonto(fila[jSaldo]) : null
    if (jEstado >= 0 && FALLIDA.test(normalizar(texto(fila[jEstado])))) {
      fallidas++
      return
    }
    if (monedaElegida && jMoneda >= 0) {
      const m = texto(fila[jMoneda]).toUpperCase()
      if (m && m !== monedaElegida) {
        otras.set(m, (otras.get(m) ?? 0) + 1)
        return
      }
    }
    if (!fecha || (FILA_DE_TOTAL.test(normalizar(desc)) && ROTULO_DE_TOTAL.test(normalizar(desc).replace(/[\d.,$/:-]+/g, ' ').replace(/\s+/g, ' ').trim()))) {
      if (tieneDatos(fila)) descartadas++
      if (saldo !== null) saldoAnterior = saldo
      return
    }
    let valor: number | null = null
    let conSigno = false
    if (jMonto >= 0) {
      valor = leerMonto(fila[jMonto])
      conSigno = valor !== null && valor < 0
    }
    if (valor === null || valor === 0) {
      const d = jDeb >= 0 ? leerMonto(fila[jDeb]) : null
      const c = jCred >= 0 ? leerMonto(fila[jCred]) : null
      if (d) valor = -Math.abs(d)
      else if (c) valor = Math.abs(c)
      conSigno = valor !== null
    }
    if (valor === null || valor === 0) {
      descartadas++
      return
    }
    let tipo: 'gasto' | 'ingreso'
    if (conSigno || filasConNegativos(filas, jMonto, lectura.filaEncabezado)) tipo = valor < 0 ? 'gasto' : 'ingreso'
    else if (saldo !== null && saldoAnterior !== null && Math.abs(Math.abs(saldo - saldoAnterior) - Math.abs(valor)) < 0.02)
      tipo = saldo < saldoAnterior ? 'gasto' : 'ingreso'
    else if (SENIALES_INGRESO.some((p) => contiene(normalizar(desc), p))) tipo = 'ingreso'
    else tipo = opciones.sinSigno
    if (opciones.invertir) tipo = tipo === 'gasto' ? 'ingreso' : 'gasto'
    if (saldo !== null) saldoAnterior = saldo
    ultimaFecha = fecha

    const monto = Math.round(Math.abs(valor) * 100) / 100
    const repetido = yaEsta.has(`${tipo === 'gasto' ? 'g' : 'i'}|${fecha}|${monto.toFixed(2)}`)
    // En un resumen de tarjeta, el pago del resumen no es un ingreso: es plata que ya salió de otra cuenta
    const esPagoTarjeta = (tipo === 'ingreso' || lectura.esTarjeta === true) && PAGO_TARJETA.test(normalizar(desc))
    movimientos.push({
      clave: `f${i}`,
      fecha,
      descripcion: desc.slice(0, 120),
      monto,
      tipo,
      categoria: sugerirCategoria(desc, tipo, aprendido),
      repetido,
      incluir: !repetido && !esPagoTarjeta && fecha <= hoy,
      ...(esPagoTarjeta ? { aviso: 'Es el pago de la tarjeta: no es un gasto ni un ingreso nuevo.' } : {}),
    })
  })
  if (descendente) movimientos.reverse() // se muestran en el mismo orden que el archivo
  const resultado: Resultado = { movimientos, descartadas }
  if (fallidas) resultado.fallidas = fallidas
  if (monedaElegida) resultado.moneda = monedaElegida
  if (otras.size) resultado.otraMoneda = { cantidad: [...otras.values()].reduce((a, b) => a + b, 0), monedas: [...otras.keys()] }
  return resultado
}

const cacheNeg = new WeakMap<Filas, Map<string, boolean>>()
// ¿La columna de monto trae negativos en algún lado? Si sí, el signo manda en todas las filas
function filasConNegativos(filas: Filas, j: number, enc: number): boolean {
  if (j < 0) return false
  let m = cacheNeg.get(filas)
  if (!m) cacheNeg.set(filas, (m = new Map()))
  const k = `${j}|${enc}`
  if (!m.has(k)) m.set(k, filas.some((f, i) => i > enc && (leerMonto(f[j]) ?? 0) < 0))
  return m.get(k)!
}

// ---------- Texto suelto (PDF y fotos) → filas ----------
// Convierte renglones como "04/12 COTO SUC 123   -18.500,00   1.200.000,00"
// en filas [fecha, descripción, monto, saldo?].
// Si se conoce la altura de cada renglón (PDF), los renglones de texto sin fecha ni montos
// (descripciones partidas en dos o tres líneas) se pegan al movimiento que tienen más cerca.
export interface Renglon {
  texto: string
  y?: number // posición vertical (mayor = más abajo); entre páginas sigue creciendo
}

const RE_MONTO = /\(?-?\$?\s?\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?\)?-?|\(?-?\$?\s?\d+(?:[.,]\d{1,2})?\)?-?/g
const RE_FECHA_INICIO = /^\s*(\d{1,2}[-/.]\d{1,2}(?:[-/.]\d{2,4})?|\d{4}-\d{2}-\d{2}|\d{1,2}[\s-][a-zA-Z]{3}[a-zA-Z]*\.?(?:[\s-]\d{2,4})?)\s+/
const RE_ID = /(^|\s)\d{9,}(?=\s|$)/g // números de operación o de comprobante (no son montos)
const pareceMonto = (t: string) => /[.,]\d{2}\)?-?$/.test(t) || /[.,]\d{3}/.test(t) || /\d{4,}/.test(t)
const RUIDO = /^(\d+\s*\/\s*\d+|p[aá]gina \d+.*|fecha\b.*|descripci[oó]n\b.*|id de la|operaci[oó]n|valor|saldo|importe|detalle de movimientos.*)$/i

function separar(linea: string) {
  // "$ -1.500,00" → "-1.500,00"; "$ 4,59" → "4,59"
  let resto = linea
    .replace(/u\$s|us\$/gi, '') // los dólares se marcan aparte
    .replace(/([+-])\s*\$\s*/g, '$1') // "- $ 500" → "-500"
    .replace(/\$\s*-\s*/g, '-') // "$ -500" → "-500"
    .replace(/\$\s*/g, '')
    .replace(/(^|\s)\+\s*(?=\d)/g, '$1') // "+ 1.000" → "1.000"
    .replace(RE_ID, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const montos: string[] = []
  for (;;) {
    const fin = resto.match(new RegExp(`(?:^|\\s)(${RE_MONTO.source})\\s*$`))
    if (!fin || montos.length >= 3) break
    const cand = fin[1].trim()
    // un número suelto como "12" (sucursal, cuota) no es un monto: tiene que tener decimales, miles o 4+ cifras
    if (!pareceMonto(cand)) break
    const conDecimales = (t: string) => /[.,]\d{2}\)?-?$/.test(t)
    if (montos.length > 0 && conDecimales(montos[0]) && !conDecimales(cand)) break
    if (/^0\d+$/.test(cand)) break // "0042": número de sucursal o estación
    montos.unshift(cand)
    resto = resto.slice(0, resto.length - fin[0].length).trim()
  }
  return { resto, montos }
}

// Arma la descripción de un renglón de PDF o foto y le saca lo que no sirve
function limpiarDescripcion(partes: { y: number; t: string }[]): string {
  return [...partes]
    .sort((a, b) => a.y - b.y)
    .map((p) => p.t)
    .join(' ')
    .replace(/^(naranja x|visa|mastercard|cabal)\s+\d{1,6}\s+/i, '') // "Naranja X 518 CHANGOMAS" → "CHANGOMAS"
    .replace(/^\d{4,8}\*?\s+/, '') // número de comprobante al principio ("104521*")
    .replace(/\s(u\$s|us|usd)\s+\d[\d.,]*$/i, '') // "NETFLIX.COM USD 9,99"
    .replace(/^(u\$s|us|usd)\s+/i, '')
    .replace(/\s(u\$s|us|usd)$/i, '')
    .replace(/\s(?:c\.|cuota|cta\.?)\s?(\d{1,2})\s?(?:\/|de)\s?(\d{1,2})$/i, (_, a: string, b: string) => ` (cuota ${+a} de ${+b})`)
    .replace(/\s(\d{1,2})\/(\d{1,2})$/, (_, a: string, b: string) => ` (cuota ${+a} de ${+b})`)
    .replace(/\s[+-]$/, '')
    .trim()
}

export function renglonesAFilas(renglones: (string | Renglon)[]): Filas {
  const lista: Renglon[] = renglones.map((r) => (typeof r === 'string' ? { texto: r } : r))
  type Mov = { fecha: string; partes: { y: number; t: string }[]; y: number; montos: string[]; usd: boolean }
  const movs: Mov[] = []
  const sueltos: { y: number; t: string }[] = []
  const candidatos: { fecha: string; partes: { y: number; t: string }[]; y: number; montos: string[]; usd: boolean }[] = []
  let saldoInicial: string | null = null
  lista.forEach((r, i) => {
    const y = r.y ?? i
    // "Saldo anterior 100.000,00" o "Saldo inicial: $ 7.956,11": sirve para saber si el primer movimiento entró o salió
    const si = r.texto.match(/saldo (anterior|inicial)[^\d-]*(-?\s*\$?\s*-?[\d.,]+)/i)
    if (si && saldoInicial === null && movs.length === 0) saldoInicial = si[2]
    const m = r.texto.match(RE_FECHA_INICIO)
    if (m) {
      const { resto, montos } = separar(r.texto.slice(m[0].length))
      if (montos.length > 0) {
        movs.push({ fecha: m[1], partes: resto ? [{ y, t: resto }] : [], y, montos, usd: /u\$s|usd|us\$/i.test(r.texto) })
        return
      }
    }
    const t = r.texto.replace(RE_ID, ' ').replace(/\s+/g, ' ').trim()
    if (!t || RUIDO.test(t) || !/[a-zA-ZáéíóúñÁÉÍÓÚÑ]/.test(t)) return
    const sep = separar(t)
    if (sep.montos.length === 0) {
      sueltos.push({ y, t })
      return
    }
    // Renglón sin fecha pero con importe y saldo, justo debajo de otro movimiento: el banco no repite la fecha del día
    const previo = movs[movs.length - 1]
    if (previo && sep.montos.length >= 2 && sep.resto.length <= 80 && !ROTULO_DE_TOTAL.test(normalizar(sep.resto).replace(/[\d.,$/:-]+/g, ' ').replace(/\s+/g, ' ').trim())) {
      const cerca = r.y === undefined || (y > previo.y && y - previo.y <= 60)
      if (cerca) candidatos.push({ fecha: previo.fecha, partes: [{ y, t: sep.resto }], y, montos: sep.montos, usd: /u\$s|usd|us\$/i.test(r.texto) })
    }
  })
  // Solo valen si la mayoría de los movimientos con fecha también trae importe y saldo
  if (candidatos.length > 0 && movs.filter((m) => m.montos.length >= 2).length >= movs.length * 0.6) {
    movs.push(...candidatos)
    movs.sort((a, b) => a.y - b.y)
  }
  // Descripciones en varias líneas: cada línea suelta va con el movimiento más cercano (si está cerca)
  if (movs.length > 1 && lista.some((r) => r.y !== undefined)) {
    const pasos = movs.slice(1).map((m, k) => m.y - movs[k].y).filter((d) => d > 0).sort((a, b) => a - b)
    const tope = (pasos[Math.floor(pasos.length / 2)] ?? 20) * 0.75
    // Alto de un renglón: la menor distancia entre dos renglones seguidos
    const ys = [...new Set(lista.map((r, i) => r.y ?? i))].sort((a, b) => a - b)
    const altos = ys.slice(1).map((y, k) => y - ys[k]).filter((d) => d > 0.5)
    const renglon = altos.length ? Math.min(...altos) * 1.4 : 0
    // Primero se pegan las líneas que siguen sin cortes al movimiento de arriba (lo más común en los bancos);
    // si no, la más cercana (Mercado Pago pone el nombre arriba y abajo del importe)
    const orden = [...sueltos].sort((a, b) => a.y - b.y)
    const ultimoY = new Map<Mov, number>()
    const usados = new Set<{ y: number; t: string }>()
    for (const s of orden) {
      const arriba = movs.filter((m) => m.y < s.y).pop()
      const abajo = movs.find((m) => m.y > s.y)
      if (!arriba || !renglon) continue
      const desdeArriba = s.y - (ultimoY.get(arriba) ?? arriba.y)
      const hastaAbajo = abajo ? abajo.y - s.y : Infinity
      if (desdeArriba <= renglon && desdeArriba <= hastaAbajo) {
        arriba.partes.push(s)
        ultimoY.set(arriba, s.y)
        usados.add(s)
      }
    }
    for (const s of sueltos) {
      if (usados.has(s)) continue
      let mejor: Mov | null = null
      for (const m of movs) if (!mejor || Math.abs(m.y - s.y) < Math.abs(mejor.y - s.y)) mejor = m
      if (mejor && Math.abs(mejor.y - s.y) <= tope) mejor.partes.push(s)
    }
  }
  const hayDolares = movs.some((m) => m.usd)
  // Resumen de tarjeta: no hay saldo por renglón; el importe es el último número (pesos o dólares)
  const todo = normalizar(lista.map((r) => r.texto).join(' '))
  const esTarjeta =
    [/pago minimo/, /limite de compra/, /cierre actual/, /proximo cierre/, /vencimiento actual/, /total consumos/, /(^| )su pago en /, /resumen de (tu |la )?tarjeta/]
      .filter((re) => re.test(todo)).length >= 2
  if (esTarjeta) {
    const filas: Filas = [['Resumen de tarjeta de crédito'], ['Fecha', 'Descripción', 'Monto', ...(hayDolares ? ['Moneda'] : [])]]
    for (const m of movs) filas.push([m.fecha, limpiarDescripcion(m.partes), m.montos[m.montos.length - 1], ...(hayDolares ? [m.usd ? 'USD' : 'ARS'] : [])])
    return filas
  }
  const filas: Filas = [['Fecha', 'Descripción', 'Monto', 'Saldo', ...(hayDolares ? ['Moneda'] : [])]]
  if (saldoInicial && movs.some((m) => m.montos.length >= 2)) filas.push(['', 'Saldo anterior', '', separar(saldoInicial).montos[0] ?? saldoInicial, ...(hayDolares ? ['ARS'] : [])])
  // Una columna que repite siempre la misma palabra (el canal "Web", la sucursal "0001") no es parte del detalle
  const primeras = movs.map((m) => [...m.partes].sort((a, b) => a.y - b.y)[0]?.t ?? '')
  const comun = (f: (t: string) => string | undefined) => {
    const v = primeras.map(f)
    return movs.length >= 3 && v[0] && v[0].length <= 12 && v.every((x) => x === v[0]) ? v[0] : null
  }
  const finComun = comun((t) => (t.includes(' ') ? t.split(' ').pop() : undefined))
  const inicioComun = comun((t) => (t.includes(' ') ? t.split(' ')[0] : undefined))
  for (const m of movs) {
    const p0 = [...m.partes].sort((a, b) => a.y - b.y)[0]
    if (p0 && finComun && p0.t.endsWith(' ' + finComun)) p0.t = p0.t.slice(0, -finComun.length - 1)
    if (p0 && inicioComun && p0.t.startsWith(inicioComun + ' ')) p0.t = p0.t.slice(inicioComun.length + 1)
  }
  for (const m of movs) {
    const desc = limpiarDescripcion(m.partes)
    const { montos } = m
    filas.push([m.fecha, desc, montos.length >= 2 ? montos[montos.length - 2] : montos[0], montos.length >= 2 ? montos[montos.length - 1] : '', ...(hayDolares ? [m.usd ? 'USD' : 'ARS'] : [])])
  }
  return filas
}

// ---------- Memoria de archivos ya vistos ----------
export const firmaDe = (filas: Filas, lectura: Lectura) =>
  lectura.filaEncabezado >= 0 ? normalizar(filas[lectura.filaEncabezado].map(texto).join('|')).slice(0, 200) : ''
