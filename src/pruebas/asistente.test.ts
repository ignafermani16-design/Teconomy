import { describe, expect, it } from 'vitest'
import { PREGUNTAS, buscarPregunta, corregir, prepararEntrada, categoriaDeTexto, normalizar, periodoDeTexto, preguntaPorId, type Contexto } from '../core/asistente'

const g = (id: string, monto: number, categoria: string, fecha: string, extra = {}) => ({ id, monto, categoria, fecha, cuentaId: 'c1', descripcion: '', ...extra })
const ctx: Contexto = {
  hoy: '2026-10-16',
  cuentas: [
    { id: 'c1', nombre: 'Efectivo', tipo: 'Efectivo', saldoInicial: 20000 },
    { id: 'c2', nombre: 'Banco', tipo: 'Banco', saldoInicial: 100000 },
  ],
  saldos: new Map([['c1', 12000], ['c2', 450000]]),
  gastos: [
    g('1', 30000, 'Alimentos', '2026-10-15'),
    g('2', 5000, 'Transporte', '2026-10-10'),
    g('3', 3000, 'Alimentos', '2026-10-01'),
    g('4', 40000, 'Alimentos', '2026-09-05'),
    g('5', 10000, 'Ocio', '2026-09-20'),
  ],
  ingresos: [{ id: 'i1', monto: 450000, categoria: 'Sueldo', fecha: '2026-10-01', cuentaId: 'c2', descripcion: '' }],
  transferencias: [
    { id: 't1', origenId: 'c2', destinoId: 'c1', monto: 20000, fecha: '2026-10-12', descripcion: 'Efectivo' },
    { id: 't2', origenId: 'c2', destinoId: 'c1', monto: 10000, fecha: '2026-09-28', descripcion: '' },
  ],
  presupuestos: [{ id: 'p1', categoria: 'Alimentos', limite: 50000 }],
  recurrentes: [{ id: 'r1', descripcion: 'Alquiler', monto: 100000, categoria: 'Vivienda', cuentaId: 'c1', dia: 5, desde: '2026-01-01', activa: true }],
  proximos: [
    g('p1', 100000, 'Vivienda', '2026-12-05', { descripcion: 'Alquiler', recurrenteId: 'r1' }),
    g('p2', 20000, 'Ropa', '2026-10-25', { descripcion: 'Zapatillas', cuotaGrupo: 'x', cuotaNro: 2, cuotaTotal: 3 }),
  ],
}
const vacio: Contexto = { ...ctx, cuentas: [], saldos: new Map(), gastos: [], ingresos: [], transferencias: [], presupuestos: [], recurrentes: [], proximos: [] }
const texto = (r: { parrafos: string[]; filas?: { izq: string; der: string }[] }) => [...r.parrafos, ...(r.filas ?? []).map((f) => `${f.izq} ${f.der}`)].join(' ')
const responder = (id: string, entrada = '', c = ctx) => preguntaPorId(id)!.responder(c, entrada)
const id = (t: string) => buscarPregunta(t).pregunta?.id

describe('buscarPregunta: entiende frases comunes', () => {
  const casos: [string, string][] = [
    ['cuánta plata tengo', 'saldo'],
    ['cuanto tengo en total?', 'saldo'],
    ['cómo voy este mes', 'resumen'],
    ['dame un resumen', 'resumen'],
    ['en qué estoy gastando más', 'top'],
    ['en que se me va la plata', 'top'],
    ['cuánto gasté este mes', 'gasto'],
    ['cuanto gaste ayer', 'gasto'],
    ['cuánto gasté en comida', 'gasto'],
    ['gasté mucho en nafta?', 'gasto'],
    ['cuánto me queda para gastar', 'restante'],
    ['cuánto puedo gastar por día', 'restante'],
    ['cómo voy con los límites', 'limites'],
    ['me pasé de algún límite', 'limites'],
    ['qué pagos tengo que pagar', 'proximos'],
    ['que vence esta semana', 'proximos'],
    ['qué es una cuenta', 'ayuda_cuenta'],
    ['cómo anoto un gasto', 'ayuda_gasto'],
    ['cómo cargo el sueldo fijo', 'ayuda_sueldo'],
    ['cómo hago una copia de seguridad', 'ayuda_copia'],
    ['quiero agrandar la letra', 'ayuda_letra'],
    ['qué es el dólar blue', 'ayuda_dolar'],
    ['cuánto ingresé este mes', 'ingresos'],
    ['compará con el mes pasado', 'comparar'],
    ['cuánto ahorré', 'balance'],
    ['mis datos están seguros', 'ayuda_priv'],
    ['tengo cuotas pendientes', 'cuotas'],
    // sin tildes y con errores de tipeo
    ['cuanta plata tengo', 'saldo'],
    ['cuanto gaste este mes', 'gasto'],
    ['en que gasto mas', 'top'],
    ['cuanto gsate en comida', 'gasto'],
    ['cuanto gaste en supermecado', 'gasto'],
    ['como voy con mis limtes', 'limites'],
    ['que pagos tengo proxmios', 'proximos'],
    ['cuanto ingrese', 'ingresos'],
    ['cuanto ahore este mes', 'balance'],
    // jerga y otras formas de decirlo
    ['cuanta guita tengo', 'saldo'],
    ['cuantas lucas gaste', 'gasto'],
    ['en q gasto mas', 'top'],
    ['cuanto llevo gastado', 'gasto'],
    ['me alcanza hasta fin de mes', 'restante'],
    ['que debo pagar', 'proximos'],
    ['donde se me va la plata', 'top'],
    ['cuanto me depositaron', 'ingresos'],
    ['quiero ver mis gastos', 'gasto'],
    ['cuanto pago de netflix', 'gasto'],
    ['como saco el efectivo del banco', 'ayuda_transf'],
    ['plata', 'saldo'],
    ['gaste mucho este mes?', 'gasto'],
    ['estoy gastando de mas', 'top'],
    ['cuando vence el alquiler', 'proximos'],
    ['como pongo modo oscuro', 'ayuda_letra'],
    ['hola', 'saludo'],
    ['gracias!', 'gracias'],
    ['como se usa esto', 'ayuda_asistente'],
  ]
  for (const [entrada, esperado] of casos) {
    it(`"${entrada}" → ${esperado}`, () => expect(id(entrada)).toBe(esperado))
  }
  it('el texto exacto de cada botón lleva a su pregunta', () => {
    for (const p of PREGUNTAS) expect(id(p.texto)).toBe(p.id)
  })
  it('si no entiende, no inventa una respuesta', () => {
    expect(buscarPregunta('xkcd qwerty').pregunta).toBeNull()
    expect(buscarPregunta('   ').pregunta).toBeNull()
  })
})

describe('corrección de errores', () => {
  it('arregla errores de tipeo en palabras largas', () => {
    expect(corregir('cuanto gsate')).toContain('gaste')
    expect(corregir('supermecado')).toBe('supermercado')
  })
  it('no toca palabras comunes ni cortas', () => {
    expect(corregir('cada cuenta')).toBe('cada cuenta')
    expect(corregir('mes pasado')).toBe('mes pasado')
  })
  it('traduce jerga', () => expect(prepararEntrada('Cuántas lucas gasté en q?')).toBe('cuantas plata gaste en que'))
  it('las respuestas usan el texto corregido (categoría y período)', () => {
    const { entrada } = buscarPregunta('cuanto gaste en supermecado el mes pasdo')
    expect(entrada).toMatch(/supermercado/)
  })
})

describe('utilidades', () => {
  it('normaliza tildes, signos y mayúsculas', () => {
    expect(normalizar('¿Cuánto GASTÉ?')).toBe('cuanto gaste')
  })
  it('detecta categorías por sinónimos', () => {
    expect(categoriaDeTexto(normalizar('cuanto gaste en nafta'))).toBe('Transporte')
    expect(categoriaDeTexto(normalizar('gastos de supermercado'))).toBe('Alimentos')
    expect(categoriaDeTexto(normalizar('hola'))).toBeNull()
  })
  it('detecta el período', () => {
    expect(periodoDeTexto('cuanto gaste hoy', '2026-10-16')).toMatchObject({ desde: '2026-10-16', hasta: '2026-10-16' })
    expect(periodoDeTexto('cuanto gaste ayer', '2026-10-16').desde).toBe('2026-10-15')
    expect(periodoDeTexto('el mes pasado', '2026-10-16')).toMatchObject({ desde: '2026-09-01', hasta: '2026-09-30' })
    expect(periodoDeTexto('cuanto gaste', '2026-10-16')).toMatchObject({ desde: '2026-10-01', hasta: '2026-10-16' })
    expect(periodoDeTexto('esta semana', '2026-10-16').desde).toBe('2026-10-10')
  })
})

describe('respuestas con datos', () => {
  it('saldo: suma de las cuentas', () => {
    const t = texto(responder('saldo'))
    expect(t).toMatch(/462\.000/)
    expect(t).toMatch(/Efectivo/)
  })
  it('gasto del mes', () => expect(texto(responder('gasto', 'cuanto gaste este mes'))).toMatch(/38\.000/))
  it('gasto del mes pasado', () => expect(texto(responder('gasto', 'cuanto gaste el mes pasado'))).toMatch(/50\.000/))
  it('gasto por categoría con límite', () => {
    const t = texto(responder('gasto', 'cuanto gaste en comida'))
    expect(t).toMatch(/33\.000/)
    expect(t).toMatch(/66 %/)
  })
  it('top de categorías', () => expect(texto(responder('top', 'en que gasto mas'))).toMatch(/Alimentos/))
  it('límites: usado sobre límite', () => expect(texto(responder('limites'))).toMatch(/66 %/))
  it('restante: aproximado con margen', () => expect(texto(responder('restante'))).toMatch(/Te quedan unos/))
  it('próximos pagos en 30 días: solo los que entran', () => {
    const t = texto(responder('proximos'))
    expect(t).toMatch(/Zapatillas/)
    expect(t).not.toMatch(/Alquiler/)
  })
  it('pagos fijos', () => expect(texto(responder('fijos'))).toMatch(/Alquiler/))
  it('cuotas pendientes', () => expect(texto(responder('cuotas'))).toMatch(/Zapatillas/))
  it('comparación con el mes pasado', () => expect(texto(responder('comparar'))).toMatch(/mes pasado/))
  it('balance con ingresos y gastos', () => expect(texto(responder('balance'))).toMatch(/412\.000/))
  it('el tono no usa alarmas', () => {
    for (const p of PREGUNTAS) expect(texto(p.responder(ctx, p.texto))).not.toMatch(/¡cuidado|alerta|peligro|desastre/i)
  })
})

describe('respuestas sin datos: nunca fallan ni inventan', () => {
  for (const p of PREGUNTAS) {
    it(p.id, () => {
      const r = p.responder(vacio, p.texto)
      expect(r.parrafos.length).toBeGreaterThan(0)
      expect(texto(r)).not.toMatch(/NaN|undefined|Infinity/)
    })
  }
})

describe('consistencia del catálogo', () => {
  it('los ids son únicos', () => expect(new Set(PREGUNTAS.map((p) => p.id)).size).toBe(PREGUNTAS.length))
  it('las sugerencias apuntan a preguntas que existen', () => {
    for (const p of PREGUNTAS) for (const s of p.responder(ctx, p.texto).sugerencias ?? []) expect(preguntaPorId(s), `${p.id} → ${s}`).toBeDefined()
  })
})

describe('transferencias y períodos nuevos', () => {
  it('suma las transferencias de este mes y las lista', () => {
    const t = texto(responder('transferido', 'cuanto transferi este mes'))
    expect(t).toContain('20.000')
    expect(t).toContain('Banco → Efectivo')
    expect(t).not.toContain('10.000')
  })
  it('"hasta ahora" suma todo', () => expect(texto(responder('transferido', 'cuanto transferi hasta ahora'))).toContain('30.000'))
  it('filtra por cuenta si la nombrás', () => expect(texto(responder('transferido', 'cuanto transferi a efectivo hasta ahora'))).toContain('30.000'))
  it('sin transferencias lo dice con calma', () => expect(texto(responder('transferido', 'cuanto transferi', vacio))).toContain('No tengo transferencias'))
  it('períodos: hasta ahora y este año', () => {
    expect(periodoDeTexto('cuanto gaste hasta ahora', '2026-10-16').nombre).toBe('hasta ahora')
    expect(periodoDeTexto('cuanto cobre este ano', '2026-10-16')).toMatchObject({ desde: '2026-01-01', hasta: '2026-10-16' })
  })
  it('"qué es Teconomy" explica la app', () => {
    expect(id('que es teconomy')).toBe('ayuda_teconomy')
    expect(texto(responder('ayuda_teconomy'))).toContain('finanzas personales')
  })
})
