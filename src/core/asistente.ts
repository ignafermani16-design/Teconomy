// Asistente de la app: responde con los datos del usuario usando reglas (sin IA externa).
// Todo es código determinístico: los números salen de las mismas cuentas que usa el resto de la app,
// no se inventa nada y no se manda ningún dato a ningún servidor.
import { fechaCorta } from '../shared/dias'
import { sumarMeses } from '../shared/fechas'
import { moneda } from '../shared/format'
import { aproximarPorDia, aproximarRestante, nombreMes, nombreMesCorto } from '../features/inicio/periodo'
import { AYUDAS_EXTRA } from './asistenteAyuda'
import { usoDeLimites } from './calculos'
import { CATEGORIAS_GASTO, type Cuenta, type Gasto, type Ingreso, type Presupuesto, type Recurrente, type Transferencia } from './models'

export interface Contexto {
  hoy: string // AAAA-MM-DD
  cuentas: Cuenta[]
  saldos: Map<string, number>
  gastos: Gasto[] // reales
  ingresos: Ingreso[]
  transferencias: Transferencia[]
  presupuestos: Presupuesto[]
  recurrentes: Recurrente[]
  proximos: Gasto[] // cuotas y pagos que se repiten con fecha futura (incluye proyección)
}

export interface Respuesta {
  parrafos: string[]
  filas?: { izq: string; der: string }[]
  enlace?: { texto: string; ruta: string }
  sugerencias?: string[] // ids de preguntas relacionadas
}

export type Grupo = 'Mi dinero' | 'Este mes' | 'Límites y pagos' | 'Cómo se usa' | 'Problemas y dudas'

export interface Pregunta {
  id: string
  grupo: Grupo
  texto: string
  claves: string[] // comienzos de palabra (sin tildes) que disparan la pregunta
  oculta?: boolean // no se lista en "todas las preguntas" (saludos, etc.)
  responder: (c: Contexto, entrada: string) => Respuesta
}

// ---------- utilidades ----------
export const normalizar = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[¿?¡!.,;:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const tieneUna = (norm: string, clave: string) => new RegExp(`(^|[^a-z0-9])${clave}`).test(norm)
// "a&b" pide que aparezcan las dos palabras (en cualquier orden)
const tieneClave = (norm: string, clave: string) => (clave.includes('&') ? clave.split('&').every((p) => tieneUna(norm, p.trim())) : tieneUna(norm, clave))

const suma = (xs: { monto: number }[]) => xs.reduce((a, x) => a + x.monto, 0)
const enRango = <T extends { fecha: string }>(xs: T[], desde: string, hasta: string) =>
  xs.filter((x) => x.fecha >= desde && x.fecha <= hasta)
const pct = (n: number) => `${Math.round(n)} %`
const mesDe = (hoy: string) => hoy.slice(0, 7)
const mesAnterior = (hoy: string) => sumarMeses(`${mesDe(hoy)}-01`, -1).slice(0, 7)
const finDeMes = (mes: string) => {
  const [y, m] = mes.split('-').map(Number)
  return `${mes}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`
}
const diaDelMes = (f: string) => Number(f.slice(8))
const corta = (f: string) => `${f.slice(8)}/${f.slice(5, 7)}`
const mayus = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const primeros = <T,>(n: number, a: T[]) => a.slice(0, n)

function porCategoria(gs: Gasto[]) {
  const m = new Map<string, number>()
  for (const g of gs) m.set(g.categoria, (m.get(g.categoria) ?? 0) + g.monto)
  return [...m].sort((a, b) => b[1] - a[1])
}

// Palabras que la gente usa en vez del nombre de la categoría.
// Se buscan como palabra completa (con plural); si terminan en * alcanza con que empiece así.
const SINONIMOS: Record<string, string[]> = {
  Alimentos: ['alimento', 'comida', 'super', 'supermercado', 'verdura', 'almuerzo', 'cena', 'delivery', 'mercado', 'comer'],
  Transporte: ['transporte', 'nafta', 'colectivo', 'sube', 'uber', 'cabify', 'subte', 'tren', 'peaje', 'combustible', 'auto'],
  Vivienda: ['vivienda', 'alquiler', 'expensa', 'hipoteca', 'casa'],
  Servicios: ['servicio', 'luz', 'gas', 'agua', 'internet', 'celular', 'wifi', 'cable'],
  Salud: ['salud', 'medic*', 'farmacia', 'obra social', 'prepaga', 'dentista', 'remedio'],
  Educación: ['educacion', 'curso', 'facultad', 'universidad', 'libro', 'estudio'],
  Ocio: ['ocio', 'salida', 'cine', 'bar', 'juego', 'netflix', 'spotify', 'streaming', 'entretenimiento', 'boliche'],
  Ropa: ['ropa', 'zapatilla', 'calzado', 'remera', 'pantalon'],
  Otros: ['otros'],
}

const esPalabra = (norm: string, p: string) =>
  p.endsWith('*') ? tieneClave(norm, p.slice(0, -1)) : new RegExp(`(^|[^a-z0-9])${p}(s|es)?($|[^a-z0-9])`).test(norm)

export function categoriaDeTexto(norm: string): string | null {
  for (const cat of CATEGORIAS_GASTO) {
    const palabras = [normalizar(cat), ...(SINONIMOS[cat] ?? [])]
    if (palabras.some((p) => esPalabra(norm, p))) return cat
  }
  return null
}

// "hoy", "ayer", "esta semana", "mes pasado" o este mes (por defecto)
export function periodoDeTexto(norm: string, hoy: string): { desde: string; hasta: string; nombre: string } {
  const mes = mesDe(hoy)
  if (tieneClave(norm, 'hoy')) return { desde: hoy, hasta: hoy, nombre: 'hoy' }
  if (tieneClave(norm, 'ayer')) {
    const ayer = sumarDias(hoy, -1)
    return { desde: ayer, hasta: ayer, nombre: 'ayer' }
  }
  if (tieneClave(norm, 'semana')) return { desde: sumarDias(hoy, -6), hasta: hoy, nombre: 'en los últimos 7 días' }
  if (/(mes pasado|mes anterior|ultimo mes|el pasado)/.test(norm)) {
    const m = mesAnterior(hoy)
    return { desde: `${m}-01`, hasta: finDeMes(m), nombre: `en ${nombreMesCorto(m)}` }
  }
  if (/(hasta ahora|hasta hoy|hasta el momento|a la fecha|desde siempre|historic|en toda la historia|desde que (uso|empece|arranque)|desde el principio|desde el comienzo)/.test(norm)) return { desde: '0000-01-01', hasta: hoy, nombre: 'hasta ahora' }
  if (/(este ano|del ano|en el ano|lo que va del ano|anual)/.test(norm)) return { desde: `${hoy.slice(0, 4)}-01-01`, hasta: hoy, nombre: 'en lo que va del año' }
  return { desde: `${mes}-01`, hasta: hoy, nombre: 'este mes' }
}

function sumarDias(f: string, k: number) {
  const [y, m, d] = f.split('-').map(Number)
  return new Date(y, m - 1, d + k).toLocaleDateString('sv-SE')
}

const sinGastos = (nombre: string): Respuesta => ({
  parrafos: [`No tengo gastos anotados ${nombre}. Cuando anotes alguno, te lo cuento acá.`],
  enlace: { texto: 'Anotar un gasto', ruta: '/gastos' },
})

// ---------- preguntas ----------
const AYUDA = (id: string, texto: string, claves: string[], parrafos: string[], enlace?: { texto: string; ruta: string }, sugerencias?: string[]): Pregunta => ({
  id,
  grupo: 'Cómo se usa',
  texto,
  claves,
  responder: () => ({ parrafos, enlace, sugerencias }),
})

export const PREGUNTAS: Pregunta[] = [
  // ===== Mi dinero =====
  {
    id: 'saldo',
    grupo: 'Mi dinero',
    texto: '¿Cuánto dinero tengo?',
    claves: ['asciende mi plata', 'plata total!', 'dinero total!', 'cuanta plata', 'plata tengo', 'plata me queda', 'plata hay', 'saldo', 'cuanto tengo', 'dinero tengo', 'cuanto hay', 'cada cuenta', 'mis cuentas', 'patrimonio', 'en total tengo', 'cuanto dispongo', 'con cuanto cuento', 'tengo plata', 'cuanto tengo ahorrado', 'mi saldo', 'mis saldos', 'balance de mis cuentas', 'cuanto tengo en'],
    responder: (c) => {
      if (c.cuentas.length === 0)
        return { parrafos: ['Todavía no cargaste ninguna cuenta. Una cuenta es cada lugar donde tenés dinero: efectivo, un banco o una billetera virtual.'], enlace: { texto: 'Crear mi primera cuenta', ruta: '/cuentas' }, sugerencias: ['ayuda_cuenta'] }
      let total = 0
      c.saldos.forEach((s) => (total += s))
      return {
        parrafos: [`En total tenés ${moneda.format(total)}, repartidos en ${c.cuentas.length === 1 ? 'tu cuenta' : `tus ${c.cuentas.length} cuentas`}:`],
        filas: c.cuentas.map((x) => ({ izq: x.nombre, der: moneda.format(c.saldos.get(x.id) ?? x.saldoInicial) })),
        enlace: { texto: 'Ver mis cuentas', ruta: '/cuentas' },
        sugerencias: ['resumen', 'cuenta_mas'],
      }
    },
  },
  {
    id: 'cuenta_mas',
    grupo: 'Mi dinero',
    texto: '¿Desde qué cuenta gasto más?',
    claves: ['que cuenta', 'cual cuenta', 'desde que cuenta', 'cuenta gasto', 'cuenta uso', 'mas uso'],
    responder: (c) => {
      const mes = mesDe(c.hoy)
      const gs = enRango(c.gastos, `${mes}-01`, c.hoy)
      if (gs.length === 0) return sinGastos('este mes')
      const m = new Map<string, number>()
      for (const g of gs) m.set(g.cuentaId, (m.get(g.cuentaId) ?? 0) + g.monto)
      const orden = [...m].sort((a, b) => b[1] - a[1])
      const nombre = (id: string) => c.cuentas.find((x) => x.id === id)?.nombre ?? 'Cuenta eliminada'
      return {
        parrafos: [`Este mes gastaste más desde ${nombre(orden[0][0])}: ${moneda.format(orden[0][1])}.`],
        filas: primeros(4, orden).map(([id, v]) => ({ izq: nombre(id), der: moneda.format(v) })),
        sugerencias: ['saldo', 'top'],
      }
    },
  },
  {
    id: 'ingresos',
    grupo: 'Mi dinero',
    texto: '¿Cuánto ingresé este mes?',
    claves: ['cuantos&ingresos!', 'cuantos&cobros!', 'cuanta plata entro!', 'cuanta plata entra!', 'recibi', 'me transfirieron&sueldo!', 'me transfirieron!', 'ingres', 'cobre', 'cobr', 'me entro', 'entraron', 'sueldo', 'gane', 'ganancia', 'depositaron', 'me pagaron', 'me pagan', 'me llego', 'entrada de plata', 'entrada', 'mis ingresos', 'ver ingresos', 'plata me entro', 'plata me llego', 'me ingreso', 'plata ingres', 'cuanta plata cobr'],
    responder: (c, entrada) => {
      const p = periodoDeTexto(normalizar(entrada), c.hoy)
      const is = enRango(c.ingresos, p.desde, p.hasta)
      if (is.length === 0)
        return { parrafos: [`No tengo ingresos anotados ${p.nombre}. Si cobrás un sueldo todos los meses, podés dejarlo como ingreso fijo y se anota solo.`], enlace: { texto: 'Ir a Ingresos', ruta: '/ingresos' }, sugerencias: ['ayuda_sueldo'] }
      const orden = [...is.reduce((m, i) => m.set(i.categoria, (m.get(i.categoria) ?? 0) + i.monto), new Map<string, number>())].sort((a, b) => b[1] - a[1])
      return {
        parrafos: [`${mayus(p.nombre)} ingresaron ${moneda.format(suma(is))} (${is.length} ${is.length === 1 ? 'ingreso' : 'ingresos'}).`],
        filas: orden.length > 1 ? orden.map(([k, v]) => ({ izq: k, der: moneda.format(v) })) : is.length > 1 ? primeros(5, [...is].sort((a, b) => b.fecha.localeCompare(a.fecha))).map((i) => ({ izq: `${corta(i.fecha)} · ${i.descripcion || i.categoria}`, der: moneda.format(i.monto) })) : undefined,
        sugerencias: ['balance', 'resumen'],
      }
    },
  },
  {
    id: 'balance',
    grupo: 'Mi dinero',
    texto: '¿Cuánto me sobró o pude ahorrar este mes?',
    claves: ['puse de lado', 'cuanto aparte!', 'aparte&mes', 'ahorr', 'sobr', 'balance', 'me quedo', 'quedo de', 'diferencia', 'guard', 'positivo', 'negativo', 'me sobro', 'me sobra', 'sobro plata', 'gane o perdi', 'quedo libre', 'mas de lo que gano!', 'mas de lo que gan!', 'menos gastos', 'ingresos menos', 'estoy en positivo', 'estoy en negativo'],
    responder: (c) => {
      const mes = mesDe(c.hoy)
      const g = suma(enRango(c.gastos, `${mes}-01`, c.hoy))
      const i = suma(enRango(c.ingresos, `${mes}-01`, c.hoy))
      if (g === 0 && i === 0) return { parrafos: ['Todavía no hay movimientos este mes para calcularlo.'] }
      const dif = i - g
      return {
        parrafos: [
          dif >= 0
            ? `Hasta hoy, este mes ingresaron ${moneda.format(i)} y gastaste ${moneda.format(g)}: te quedan ${moneda.format(dif)} de margen.`
            : `Hasta hoy, este mes ingresaron ${moneda.format(i)} y gastaste ${moneda.format(g)}: salió ${moneda.format(-dif)} más de lo que entró. Es algo que pasa, sobre todo si el sueldo todavía no entró.`,
          'Ojo: es lo que pasó hasta hoy. Los pagos que todavía no vencieron no están en esta cuenta.',
        ],
        sugerencias: ['proximos', 'comparar'],
      }
    },
  },

  // ===== Este mes =====
  {
    id: 'resumen',
    grupo: 'Este mes',
    texto: '¿Cómo voy este mes?',
    claves: ['como estan mis numeros!', 'mis numeros', 'que tal vengo!', 'que tal vengo con', 'como estoy&comparado!', 'como voy', 'resumen', 'como estoy', 'como viene', 'como me va', 'como me fue este', 'situacion', 'panorama', 'estado', 'como andamos', 'como ando', 'que tal voy', 'como estan mis finanzas', 'finanzas', 'como vengo', 'como esta mi mes', 'como esta el mes', 'como va el mes', 'como van', 'estado general', 'como estoy&gastos', 'como estoy con', 'como vamos', 'como viene el mes'],
    responder: (c) => {
      const mes = mesDe(c.hoy)
      const g = suma(enRango(c.gastos, `${mes}-01`, c.hoy))
      const i = suma(enRango(c.ingresos, `${mes}-01`, c.hoy))
      if (g === 0 && i === 0) return { parrafos: [`Todavía no anotaste nada en ${nombreMes(mes)}. Cuando empieces, acá vas a ver un resumen.`], enlace: { texto: 'Anotar un gasto', ruta: '/gastos' } }
      const top = porCategoria(enRango(c.gastos, `${mes}-01`, c.hoy))[0]
      const filas = [
        { izq: 'Ingresaron', der: moneda.format(i) },
        { izq: 'Gastaste', der: moneda.format(g) },
      ]
      const parrafos = [`Resumen de ${nombreMes(mes)}, hasta hoy:`]
      if (top) parrafos.push(`Lo que más pesó fue ${top[0]} (${moneda.format(top[1])}).`)
      const lim = usoDeLimites(c.presupuestos, c.gastos, c.hoy)
      if (lim.limiteTotal > 0) {
        const resto = aproximarRestante(lim.limiteTotal - lim.gastadoConLimite)
        parrafos.push(
          lim.pctTotal > 100
            ? `Con tus límites, ya los pasaste por ${moneda.format(lim.gastadoConLimite - lim.limiteTotal)}.`
            : `Con tus límites, usaste el ${pct(lim.pctTotal)}${resto > 0 ? ` y te quedan unos ${moneda.format(resto)}` : ''}.`,
        )
      }
      return { parrafos, filas, sugerencias: ['top', 'limites', 'proximos'] }
    },
  },
  {
    id: 'gasto',
    grupo: 'Este mes',
    texto: '¿Cuánto gasté este mes?',
    claves: ['cuanto gast', 'gaste', 'gastado', 'gastos de', 'total de gastos', 'cuanto fue lo que gast', 'gastamos', 'llevo gastado', 'cuanto llevo', 'compre', 'pague', 'consumi', 'cuanto sali', 'cuanto salio', 'cuanto pago', 'cuanto pague', 'cuanto le pago', 'mis gastos', 'ver gastos', 'cuanta plata gast', 'cuanta guita gast', 'cuantas lucas gast', 'gastos del mes', 'gastos de la semana', 'total gastado'],
    responder: (c, entrada) => {
      const norm = normalizar(entrada)
      const cat = categoriaDeTexto(norm)
      const p = periodoDeTexto(norm, c.hoy)
      let gs = enRango(c.gastos, p.desde, p.hasta)
      if (cat) gs = gs.filter((g) => g.categoria === cat)
      const que = cat ? ` en ${cat}` : ''
      if (gs.length === 0) return sinGastos(`${p.nombre}${que}`)
      const parrafos = [`${mayus(p.nombre)} gastaste ${moneda.format(suma(gs))}${que} (${gs.length} ${gs.length === 1 ? 'gasto' : 'gastos'}).`]
      if (cat) {
        const total = suma(enRango(c.gastos, p.desde, p.hasta))
        if (total > 0) parrafos.push(`Eso es el ${pct((suma(gs) / total) * 100)} de todo lo que gastaste ${p.nombre}.`)
        const lim = c.presupuestos.find((x) => x.categoria === cat)
        if (lim && p.nombre === 'este mes') parrafos.push(`Tu límite en ${cat} es ${moneda.format(lim.limite)}: usaste el ${pct((suma(gs) / lim.limite) * 100)}.`)
        return { parrafos, sugerencias: ['top', 'limites'] }
      }
      const orden = porCategoria(gs)
      return { parrafos, filas: primeros(5, orden).map(([k, v]) => ({ izq: k, der: moneda.format(v) })), enlace: { texto: 'Ver mis gastos', ruta: '/gastos' }, sugerencias: ['top', 'comparar'] }
    },
  },
  {
    id: 'top',
    grupo: 'Este mes',
    texto: '¿En qué gasto más?',
    claves: ['mas consumo!', 'consumo de mi plata!', 'lo que mas consumo!', 'en que gast', 'gastando mas', 'estoy gastando', 'que gast', 'mas gast', 'categoria', 'donde se va', 'se me va', 'en que se va', 'principal gasto', 'en que fue', 'donde gasto', 'en que se fue', 'que me consume', 'en que se me fue', 'ranking', 'top de', 'top gastos', 'mayor gasto&categoria', 'categoria&mas gast', 'donde se va mi'],
    responder: (c, entrada) => {
      const p = periodoDeTexto(normalizar(entrada), c.hoy)
      const gs = enRango(c.gastos, p.desde, p.hasta)
      if (gs.length === 0) return sinGastos(p.nombre)
      const total = suma(gs)
      const orden = porCategoria(gs)
      return {
        parrafos: [`${mayus(p.nombre)}, lo que más pesó fue ${orden[0][0]} (${pct((orden[0][1] / total) * 100)} del total de ${moneda.format(total)}):`],
        filas: primeros(5, orden).map(([k, v]) => ({ izq: k, der: moneda.format(v) })),
        enlace: { texto: 'Ver el gráfico en Reportes', ruta: '/reportes' },
        sugerencias: ['chicos', 'comparar'],
      }
    },
  },
  {
    id: 'comparar',
    grupo: 'Este mes',
    texto: '¿Cómo me fue comparado con el mes pasado?',
    claves: ['comparado', 'comparada', 'con el mes pasado!', 'con el anterior!', 'compar', 'mejor que', 'menos que', 'mas que', 'respecto', 'versus', 'vs', 'mas que antes!', 'menos que antes!', 'diferencia con', 'contra el mes', 'gaste mas o menos', 'mas o menos que'],
    responder: (c) => {
      const mes = mesDe(c.hoy)
      const ant = mesAnterior(c.hoy)
      const dia = diaDelMes(c.hoy)
      // mismo tramo del mes pasado: justo hasta el mismo día
      const hastaAnt = `${ant}-${String(Math.min(dia, Number(finDeMes(ant).slice(8)))).padStart(2, '0')}`
      const gEste = suma(enRango(c.gastos, `${mes}-01`, c.hoy))
      const gAnt = suma(enRango(c.gastos, `${ant}-01`, hastaAnt))
      const gAntTotal = suma(enRango(c.gastos, `${ant}-01`, finDeMes(ant)))
      if (gEste === 0 && gAntTotal === 0) return { parrafos: ['Todavía no tengo gastos de este mes ni del anterior para comparar.'] }
      if (gAntTotal === 0) return { parrafos: [`Este mes llevás ${moneda.format(gEste)}. Del mes pasado no tengo gastos anotados, así que no hay con qué comparar todavía.`] }
      const dif = gEste - gAnt
      const parrafos = [`Hasta el día ${dia}, este mes gastaste ${moneda.format(gEste)} y el mes pasado, a esta altura, ${moneda.format(gAnt)}.`]
      if (gAnt > 0) {
        const p = Math.abs((dif / gAnt) * 100)
        parrafos.push(dif < 0 ? `Vas ${moneda.format(-dif)} (${pct(p)}) por debajo del ritmo del mes pasado.` : dif === 0 ? 'Vas igual que el mes pasado.' : `Vas ${moneda.format(dif)} (${pct(p)}) por encima del ritmo del mes pasado.`)
      }
      parrafos.push(`El mes pasado cerró en ${moneda.format(gAntTotal)} en total.`)
      return { parrafos, enlace: { texto: 'Ver Reportes', ruta: '/reportes' }, sugerencias: ['historial', 'top'] }
    },
  },
  {
    id: 'mayor',
    grupo: 'Este mes',
    texto: '¿Cuál fue mi gasto más grande?',
    claves: ['mas alto', 'gasto mas alto', 'mas grande', 'gasto mas grande!', 'mas grande', 'mayor', 'mas caro', 'maximo', 'gasto grande', 'lo mas', 'mas cara', 'compra mas cara', 'gasto maximo', 'mayor compra'],
    responder: (c, entrada) => {
      const p = periodoDeTexto(normalizar(entrada), c.hoy)
      const gs = enRango(c.gastos, p.desde, p.hasta).sort((a, b) => b.monto - a.monto)
      if (gs.length === 0) return sinGastos(p.nombre)
      return {
        parrafos: [`${mayus(p.nombre)}, tus gastos más grandes fueron:`],
        filas: primeros(3, gs).map((g) => ({ izq: `${corta(g.fecha)} · ${g.descripcion || g.categoria}`, der: moneda.format(g.monto) })),
        sugerencias: ['top', 'chicos'],
      }
    },
  },
  {
    id: 'promedio',
    grupo: 'Este mes',
    texto: '¿Cuánto gasto por día en promedio?',
    claves: ['promedio', 'por dia', 'diario', 'al dia', 'cada dia', 'promedio!', 'en promedio!', 'gasto&por dia', 'gasto&por semana', 'gasto&por mes', 'por semana', 'gasto&por dia!', 'gasto&por semana!', 'gasto&por mes!'],
    responder: (c) => {
      const mes = mesDe(c.hoy)
      const gs = enRango(c.gastos, `${mes}-01`, c.hoy)
      if (gs.length === 0) return sinGastos('este mes')
      const dias = diaDelMes(c.hoy)
      return {
        parrafos: [`En ${dias} ${dias === 1 ? 'día' : 'días'} de ${nombreMesCorto(mes)} gastaste ${moneda.format(suma(gs))}: un promedio de ${moneda.format(suma(gs) / dias)} por día.`, 'Es un promedio: hay días de mucho gasto (por ejemplo cuando vence un alquiler) y otros sin nada.'],
        sugerencias: ['restante', 'comparar'],
      }
    },
  },
  {
    id: 'dia_mas',
    grupo: 'Este mes',
    texto: '¿Qué día gasté más?',
    claves: ['que dia gaste mas', 'que dia gasto mas', 'dia que mas gaste', 'dia con mas gasto', 'dia&gaste&mas', 'dia&gasto&mas', 'dia de la semana&gast', 'dia mas caro'],
    responder: (c, entrada) => {
      const p = periodoDeTexto(normalizar(entrada), c.hoy)
      const gs = enRango(c.gastos, p.desde, p.hasta)
      if (gs.length === 0) return sinGastos(p.nombre)
      const porDia = new Map<string, number>()
      for (const g of gs) porDia.set(g.fecha, (porDia.get(g.fecha) ?? 0) + g.monto)
      const orden = [...porDia].sort((a, b) => b[1] - a[1])
      const [dia, monto] = orden[0]
      return {
        parrafos: [`${mayus(p.nombre)}, el día que más gastaste fue el ${fechaCorta(dia)}: ${moneda.format(monto)}.`],
        filas: primeros(3, orden).map(([f, v]) => ({ izq: fechaCorta(f), der: moneda.format(v) })),
        sugerencias: ['top', 'mayor'],
      }
    },
  },
  {
    id: 'chicos',
    grupo: 'Este mes',
    texto: '¿Cuánto se me va en gastos chicos?',
    claves: ['gastitos', 'gastito', 'hormiga!', 'cosas chiquitas!', 'chiquitas', 'chico', 'hormiga', 'pequeno', 'cafecito', 'compras chicas', 'antojo', 'cosas chicas!', 'pavada!', 'boludez!', 'boludeces!', 'chiquito!', 'gastos menores!', 'gastos chicos!', 'gastos pequenos!', 'chucheria', 'cositas'],
    responder: (c) => {
      const mes = mesDe(c.hoy)
      const sueltos = enRango(c.gastos, `${mes}-01`, c.hoy).filter((g) => !g.recurrenteId && !g.cuotaGrupo)
      const chicos = sueltos.filter((g) => g.monto <= 10_000)
      const total = suma(enRango(c.gastos, `${mes}-01`, c.hoy))
      if (chicos.length === 0) return { parrafos: ['Este mes no tengo compras chicas (hasta $ 10.000) anotadas.'] }
      return {
        parrafos: [`Este mes tenés ${chicos.length} compras de hasta $ 10.000 que suman ${moneda.format(suma(chicos))}${total > 0 ? `, el ${pct((suma(chicos) / total) * 100)} de lo que gastaste` : ''}.`, 'No es bueno ni malo: a veces conviene mirarlo porque, juntas, pesan más de lo que parece.'],
        enlace: { texto: 'Ver detalle en Reportes', ruta: '/reportes' },
        sugerencias: ['top'],
      }
    },
  },
  {
    id: 'cantidad',
    grupo: 'Este mes',
    texto: '¿Cuántos gastos anoté este mes?',
    claves: ['cuantos gastos', 'cuantas veces', 'cantidad de gastos', 'cuantos movimientos', 'cuantas compras', 'cuantos anote', 'cuantos gastos!', 'cuantas compras!', 'cuantos movimientos!', 'cuantos&anote!', 'cuantas veces!', 'cantidad de gastos!'],
    responder: (c) => {
      const mes = mesDe(c.hoy)
      const g = enRango(c.gastos, `${mes}-01`, c.hoy).length
      const i = enRango(c.ingresos, `${mes}-01`, c.hoy).length
      return { parrafos: [`Este mes anotaste ${g} ${g === 1 ? 'gasto' : 'gastos'} y ${i} ${i === 1 ? 'ingreso' : 'ingresos'}.`], sugerencias: ['resumen'] }
    },
  },
  {
    id: 'ultimos',
    grupo: 'Este mes',
    texto: '¿Cuáles fueron mis últimos movimientos?',
    claves: ['movimientos hice!', 'hice ultimamente!', 'ultimamente', 'ultimos movimientos!', 'ultimos gastos!', 'ultimas compras!', 'ultimos ingresos!', 'mis movimientos!', 'lo ultimo!', 'ultimo&anote!', 'lo ultimo que gaste!', 'lo ultimo que pague!', 'lo ultimo que anote!'],
    responder: (c) => {
      const lista = [
        ...c.gastos.filter((g) => g.fecha <= c.hoy).map((g) => ({ f: g.fecha, d: g.descripcion || g.categoria, m: -g.monto })),
        ...c.ingresos.filter((i) => i.fecha <= c.hoy).map((i) => ({ f: i.fecha, d: i.descripcion || i.categoria, m: i.monto })),
      ].sort((a, b) => b.f.localeCompare(a.f))
      if (lista.length === 0) return { parrafos: ['Todavía no anotaste movimientos. Cuando cargues uno, lo vas a ver acá.'], enlace: { texto: 'Anotar un gasto', ruta: '/gastos' } }
      return {
        parrafos: [`Estos son tus últimos ${Math.min(6, lista.length)} movimientos:`],
        filas: primeros(6, lista).map((x) => ({ izq: `${fechaCorta(x.f)} · ${x.d}`, der: `${x.m < 0 ? '−' : '+'}${moneda.format(Math.abs(x.m))}` })),
        enlace: { texto: 'Ver mis gastos', ruta: '/gastos' },
        sugerencias: ['resumen', 'gasto'],
      }
    },
  },
  {
    id: 'historial',
    grupo: 'Este mes',
    texto: '¿Cómo fueron mis últimos meses?',
    claves: ['ultimos meses', 'historial', 'evolucion', 'meses anteriores', 'ultimos 6', 'ultimos seis', 'tendencia', 'ultimos meses!', 'meses&como me fue!', 'evolucion!', 'tendencia!', 'meses anteriores!', 'historial!'],
    responder: (c) => {
      const filas: { izq: string; der: string }[] = []
      for (let k = 5; k >= 0; k--) {
        const m = sumarMeses(`${mesDe(c.hoy)}-01`, -k).slice(0, 7)
        const g = suma(enRango(c.gastos, `${m}-01`, finDeMes(m) < c.hoy ? finDeMes(m) : c.hoy))
        const i = suma(enRango(c.ingresos, `${m}-01`, finDeMes(m) < c.hoy ? finDeMes(m) : c.hoy))
        if (g > 0 || i > 0) filas.push({ izq: mayus(nombreMesCorto(m)), der: `${moneda.format(i)} entró · ${moneda.format(g)} salió` })
      }
      if (filas.length === 0) return { parrafos: ['Todavía no hay movimientos suficientes para mostrar los últimos meses.'] }
      return { parrafos: ['Esto fue entrando y saliendo en los últimos meses:'], filas, enlace: { texto: 'Ver gráficos en Reportes', ruta: '/reportes' }, sugerencias: ['comparar'] }
    },
  },

  {
    id: 'transferido',
    grupo: 'Mi dinero',
    texto: '¿Cuánto transferí entre mis cuentas?',
    claves: ['cuanto&pase!', 'cuanto&transfer!', 'cuanta&transfer!', 'cuantas&transferencias!', 'que transfer!', 'transferi!', 'transferido!', 'transferiste!', 'transferencias&hice!', 'transferencias&mes!', 'transferencias&total!', 'mis transferencias!', 'ver transferencias!', 'ultimas transferencias!', 'total transferido!', 'cuanto&pase&cuenta!', 'cuanto&pase a!', 'cuanto le pase!', 'cuanto mande&cuenta!', 'cuanto movi!', 'cuanta plata&pase!', 'cuanta plata&movi!', 'plata que pase!', 'plata que movi!', 'movimientos entre cuentas!', 'pasajes entre cuentas!', 'que pase de una cuenta!', 'cuanto saque&cajero!', 'cuanto saque&efectivo!', 'cuanto retire!', 'cuanto retiro!', 'cuanto&saque!', 'cuanto&retire!', 'cuanta plata&saque!', 'cuanta plata&retire!', 'cuanta plata&mande!', 'cuanto&mande!', 'pase&entre!', 'movi&entre!', 'mande&cuenta!', 'mande&a otra cuenta!', 'cuanto saque del banco!'],
    responder: (c, entrada) => {
      const norm = normalizar(entrada)
      const p = periodoDeTexto(norm, c.hoy)
      const nom = (id: string) => c.cuentas.find((x) => x.id === id)?.nombre ?? 'Cuenta eliminada'
      const cuenta = c.cuentas.find((x) => normalizar(x.nombre).length >= 3 && norm.includes(normalizar(x.nombre)))
      let ts = enRango(c.transferencias, p.desde, p.hasta)
      if (cuenta) ts = ts.filter((t) => t.origenId === cuenta.id || t.destinoId === cuenta.id)
      if (ts.length === 0)
        return {
          parrafos: [`No tengo transferencias anotadas ${p.nombre}${cuenta ? ` con ${cuenta.nombre}` : ''}. Si pasás dinero de una cuenta a otra (por ejemplo, sacar efectivo del banco), anotala como transferencia.`],
          enlace: { texto: 'Ir a Transferencias', ruta: '/transferencias' },
          sugerencias: ['ayuda_transf'],
        }
      const orden = [...ts].sort((a, b) => b.fecha.localeCompare(a.fecha))
      return {
        parrafos: [`${mayus(p.nombre)} pasaste ${moneda.format(suma(ts))} entre cuentas${cuenta ? ` (${cuenta.nombre})` : ''}, en ${ts.length} ${ts.length === 1 ? 'transferencia' : 'transferencias'}. No cuentan como gasto ni como ingreso.`],
        filas: primeros(6, orden).map((t) => ({ izq: `${corta(t.fecha)} · ${nom(t.origenId)} → ${nom(t.destinoId)}`, der: moneda.format(t.monto) })),
        enlace: { texto: 'Ir a Transferencias', ruta: '/transferencias' },
        sugerencias: ['saldo', 'ayuda_transf'],
      }
    },
  },

  // ===== Límites y pagos =====
  {
    id: 'limites',
    grupo: 'Límites y pagos',
    texto: '¿Cómo voy con mis límites?',
    claves: ['limite', 'con los limites', 'mis limites', 'me pase', 'me estoy pasando', 'pasando', 'excedi', 'presupuesto', 'tope', 'presupuesto!', 'tope!', 'limite&queda', 'por pasarme', 'queda de mi limite', 'estoy dentro'],
    responder: (c) => {
      if (c.presupuestos.length === 0)
        return { parrafos: ['Todavía no pusiste límites. Un límite es cuánto querés gastar como máximo por mes en una categoría; te ayuda a ver cuánto te queda.'], enlace: { texto: 'Definir un límite', ruta: '/presupuestos' }, sugerencias: ['ayuda_limite'] }
      const u = usoDeLimites(c.presupuestos, c.gastos, c.hoy)
      const pasados = u.porCategoria.filter((x) => x.pct > 100)
      const parrafos = pasados.length === 0 ? ['Estás dentro de tus límites este mes. Así van:'] : [`Hay ${pasados.length === 1 ? 'un límite que ya se pasó' : `${pasados.length} límites que ya se pasaron`}. Pasa, y se puede ajustar. Así van todos:`]
      return {
        parrafos,
        filas: u.porCategoria.sort((a, b) => b.pct - a.pct).map((x) => ({ izq: x.categoria, der: `${moneda.format(x.usado)} de ${moneda.format(x.limite)} (${pct(x.pct)})` })),
        enlace: { texto: 'Ver mis límites', ruta: '/presupuestos' },
        sugerencias: ['restante', 'proximos'],
      }
    },
  },
  {
    id: 'restante',
    grupo: 'Límites y pagos',
    texto: '¿Cuánto me queda para gastar?',
    claves: ['queda hasta el fin!', 'plata me queda&fin!', 'cuanto me queda', 'me queda', 'puedo gastar', 'disponible', 'cuanto puedo', 'para gastar', 'resto del mes', 'me alcanza', 'alcanza', 'fin de mes', 'llego a fin', 'queda para gastar!', 'alcanzo', 'hasta fin de mes', 'hasta cuanto puedo'],
    responder: (c) => {
      const u = usoDeLimites(c.presupuestos, c.gastos, c.hoy)
      if (u.limiteTotal === 0)
        return { parrafos: ['Para calcularlo necesito que definas al menos un límite de gasto. Así puedo decirte cuánto te queda en el mes.'], enlace: { texto: 'Definir un límite', ruta: '/presupuestos' }, sugerencias: ['ayuda_limite'] }
      const resto = aproximarRestante(u.limiteTotal - u.gastadoConLimite)
      if (resto <= 0) return { parrafos: [u.pctTotal > 100 ? `Ya pasaste tus límites por ${moneda.format(u.gastadoConLimite - u.limiteTotal)}. Si querés, podés ajustarlos.` : 'Ya casi llegás a tus límites de este mes.'], enlace: { texto: 'Ver mis límites', ruta: '/presupuestos' } }
      const porDia = aproximarPorDia(resto, c.hoy)
      return {
        parrafos: [`Te quedan unos ${moneda.format(resto)} para el resto del mes${porDia > 0 ? `, o sea unos ${moneda.format(porDia)} por día` : ''}.`, 'Es un número aproximado: dejo un pequeño margen a propósito, para que no se gaste justo hasta el último peso.'],
        sugerencias: ['limites', 'proximos'],
      }
    },
  },
  {
    id: 'proximos',
    grupo: 'Límites y pagos',
    texto: '¿Qué pagos tengo próximos?',
    claves: ['me toca pagar!', 'me toca!', 'toca pagar!', 'proximo', 'vence', 'vencimiento', 'tengo que pagar', 'a pagar', 'debo pagar', 'proximos 30', 'pagos pendientes', 'que viene', 'vencen', 'pagos del mes', 'que pago', 'me falta pagar', 'falta pagar', 'me cobran!', 'tengo que pagar!', 'cuentas&pagar', 'que vence', 'vence pronto', 'pagos se vienen', 'pagos que vienen'],
    responder: (c) => {
      const lim = sumarDias(c.hoy, 30)
      const ps = c.proximos.filter((g) => g.fecha > c.hoy && g.fecha <= lim).sort((a, b) => a.fecha.localeCompare(b.fecha))
      if (ps.length === 0) return { parrafos: ['No tenés pagos programados en los próximos 30 días. Las cuotas y los pagos fijos aparecen acá apenas los cargues.'], sugerencias: ['ayuda_fijos', 'ayuda_cuotas'] }
      return {
        parrafos: [`En los próximos 30 días tenés ${ps.length} ${ps.length === 1 ? 'pago' : 'pagos'} por ${moneda.format(suma(ps))}:`],
        filas: primeros(8, ps).map((g) => ({ izq: `${corta(g.fecha)} · ${g.descripcion || g.categoria}${g.cuotaGrupo ? ` (cuota ${g.cuotaNro}/${g.cuotaTotal})` : ''}`, der: moneda.format(g.monto) })),
        enlace: { texto: 'Ver pagos fijos', ruta: '/recurrentes' },
        sugerencias: ['fijos', 'restante'],
      }
    },
  },
  {
    id: 'fijos',
    grupo: 'Límites y pagos',
    texto: '¿Qué pagos fijos tengo?',
    claves: ['pagos fijos&cargados!', 'fijos&cargados!', 'fijos tengo!', 'pagos fijos', 'fijos', 'suscripcion', 'se repite', 'recurrente', 'mensuales', 'abono', 'cuanto pago por mes', 'gastos fijos!', 'pagos mensuales!', 'suscripciones!', 'suscripcion!', 'todos los meses', 'cuanto pago por mes!', 'pago de fijos', 'recurrentes', 'pagos mes!', 'pago&todos los meses!', 'pagos recurrentes!', 'que pago&todos los meses!'],
    responder: (c) => {
      const ac = c.recurrentes.filter((r) => r.activa)
      if (ac.length === 0) return { parrafos: ['No tenés pagos fijos cargados. Sirven para cosas que pagás todos los meses (alquiler, internet, una suscripción) y se anotan solos.'], enlace: { texto: 'Cargar un pago fijo', ruta: '/recurrentes' }, sugerencias: ['ayuda_fijos'] }
      return {
        parrafos: [`Tenés ${ac.length} ${ac.length === 1 ? 'pago fijo activo' : 'pagos fijos activos'}, que suman ${moneda.format(suma(ac))} por mes:`],
        filas: [...ac].sort((a, b) => b.monto - a.monto).map((r) => ({ izq: `${r.descripcion} (día ${r.dia})`, der: moneda.format(r.monto) })),
        enlace: { texto: 'Ver pagos fijos', ruta: '/recurrentes' },
        sugerencias: ['proximos'],
      }
    },
  },
  {
    id: 'cuotas',
    grupo: 'Límites y pagos',
    texto: '¿Tengo cuotas pendientes?',
    claves: ['pago de cuotas!', 'pago&cuotas!', 'cuanto&cuotas!', 'cuando termino&cuotas!', 'termino de pagar!', 'cuota', 'financi', 'en cuotas', 'tarjeta', 'cuanto debo!', 'tengo deuda!', 'tengo deudas!', 'deuda!', 'deudas!', 'me falta pagar&cuota', 'debo&tarjeta', 'cuotas&faltan', 'cuantas cuotas!', 'cuotas pendientes!', 'mis cuotas!', 'que cuotas!', 'cuotas&faltan!', 'cuotas&debo!', 'compras en cuotas!', 'cuotas&terminar!', 'termino&cuotas!', 'me falta pagar&cuota!', 'cuotas me quedan!', 'pagar&cuotas'],
    responder: (c) => {
      const cs = c.proximos.filter((g) => g.cuotaGrupo && g.fecha > c.hoy)
      if (cs.length === 0) return { parrafos: ['No tenés cuotas pendientes anotadas. Si pagás algo en cuotas, podés cargarlo y se reparte mes a mes.'], sugerencias: ['ayuda_cuotas'] }
      const grupos = new Map<string, Gasto[]>()
      for (const g of cs) grupos.set(g.cuotaGrupo!, [...(grupos.get(g.cuotaGrupo!) ?? []), g])
      return {
        parrafos: [`Tenés ${grupos.size} ${grupos.size === 1 ? 'compra' : 'compras'} en cuotas, con ${cs.length} cuotas por pagar (${moneda.format(suma(cs))} en total):`],
        filas: [...grupos.values()].map((gs) => ({ izq: `${gs[0].descripcion || gs[0].categoria} · faltan ${gs.length}`, der: `${moneda.format(gs[0].monto)} por mes` })),
        sugerencias: ['proximos'],
      }
    },
  },

  // ===== Cómo se usa =====
  AYUDA('ayuda_teconomy', '¿Qué es Teconomy?', ['explicame para que sirve!', 'que hace esta aplicacion!', 'que puedo hacer aca!', 'que es la app!', 'que es la aplicacion!', 'que es la pagina!', 'para que sirve esta pagina!', 'cuentame de teconomy!', 'contame de teconomy!', 'hablame de teconomy!', 'info de teconomy!', 'informacion de teconomy!', 'que es teconomy!', 'para que sirve teconomy!', 'que hace teconomy!', 'como funciona teconomy!', 'explicame teconomy!', 'teconomy', 'de que trata!', 'de que se trata!', 'que es esta app!', 'que es esta aplicacion!', 'que es esta pagina!', 'que es esto!', 'para que sirve la app!', 'para que sirve esta app!', 'para que sirve la aplicacion!', 'para que sirve esto!', 'que hace la app!', 'que hace esta app!', 'de que va la app!', 'de que va esto!', 'explicame la app!', 'explicame la aplicacion!', 'que ofrece!', 'que puedo hacer con la app!', 'que puedo hacer en la app!', 'que se puede hacer aca!'], [
    'Teconomy es una app para llevar tus finanzas personales con calma: anotás lo que gastás y lo que cobrás, ves cuánto dinero tenés en cada cuenta, ponés límites por categoría y mirás gráficos de cómo viene tu mes.',
    'Sirve para responder cosas como cuánto gasté, cuánto me queda o qué pagos se vienen, sin planillas ni cuentas complicadas. Es de uso personal: cada persona ve solamente sus propios datos. No es un banco ni mueve dinero de verdad; solo registra lo que vos anotás.',
  ], undefined, ['ayuda_empezar', 'ayuda_asistente']),
  AYUDA('ayuda_cuenta', '¿Qué es una cuenta?', ['que es una cuenta', 'para que sirve una cuenta', 'cuenta es', 'que son las cuentas', 'para que las cuentas', 'no entiendo&cuenta', 'eso de cuentas', 'cuenta&que es', 'cuentas&para que', 'que significa&cuenta', 'que cuenta&crear', 'cuenta&crear!', 'cuenta&abrir!'], [
    'Una cuenta es cada lugar donde tenés dinero: tu efectivo, un banco, Mercado Pago u otra billetera. Cuando anotás un gasto o un ingreso, elegís de cuál cuenta salió o en cuál entró.',
    'Así la app sabe cuánto hay en cada lugar. Si recién empezás, creá una que se llame "Efectivo" y listo.',
  ], { texto: 'Ir a Cuentas', ruta: '/cuentas' }, ['ayuda_gasto', 'saldo']),
  AYUDA('ayuda_gasto', '¿Cómo anoto un gasto?', ['anoto un gasto', 'anotar un gasto', 'cargar un gasto', 'agregar un gasto', 'nuevo gasto', 'como cargo un gasto', 'registrar gasto', 'anotar gasto', 'cargar gastos', 'gast&anot', 'gast&carg', 'gast&agreg', 'gast&regist', 'gast&pong', 'gast&pon', 'compr&carg', 'compr&agreg', 'compr&anot', 'compr&regist', 'compr&pon', 'donde&gastos'], [
    'En Inicio tocá "Anotar un gasto". Escribís cuánto gastaste, elegís la categoría y la cuenta, y guardás. Si no ponés fecha, se toma la de hoy.',
    'También podés usar el botón naranja "Anotar gasto" que aparece en las otras pantallas.',
  ], { texto: 'Ir a Gastos', ruta: '/gastos' }, ['ayuda_cuotas', 'ayuda_borrar']),
  AYUDA('ayuda_ingreso', '¿Cómo anoto un ingreso?', ['anoto&sueldo!', 'anoto mi sueldo!', 'cargo&sueldo!', 'registro&sueldo!', 'anoto lo que cobro!', 'anoto&cobro!', 'anoto un ingreso', 'anotar un ingreso', 'cargar un ingreso', 'agregar un ingreso', 'nuevo ingreso', 'registrar ingreso', 'ingreso&anot', 'ingreso&carg', 'ingreso&agreg', 'ingreso&regist', 'ingreso&pong', 'cobre&anot', 'cobro&anot', 'lo que cobro', 'plata&entro&anot', 'sueldo&anot&una vez'], [
    'En Inicio tocá "Anotar un ingreso", poné el monto, la categoría y en qué cuenta entró el dinero.',
  ], { texto: 'Ir a Ingresos', ruta: '/ingresos' }, ['ayuda_sueldo']),
  AYUDA('ayuda_sueldo', '¿Puedo cargar mi sueldo una sola vez?', ['sueldo fijo', 'cargar mi sueldo', 'cargo el sueldo', 'sueldo automatico', 'ingreso fijo', 'todos los meses cobro', 'sueldo cada mes', 'sueldo&todos los meses', 'cobro lo mismo', 'cobro igual', 'sueldo&automatic', 'sueldo&fijo', 'sueldo&cada mes', 'sueldo&carg&una vez', 'cobro lo mismo!', 'cobro igual!', 'cobro&todos los meses!', 'cobro&cada mes!', 'sueldo&todos los meses!', 'sueldo&fijo!', 'sueldo&carg!', 'sueldo&anot!'], [
    'Sí. En Ingresos podés crear un ingreso fijo: ponés cuánto cobrás y qué día, y la app lo anota sola todos los meses.',
    'Si tu sueldo cambia, se actualiza hacia adelante y los meses anteriores quedan como estaban.',
  ], { texto: 'Ir a Ingresos', ruta: '/ingresos' }, ['ayuda_ciclo']),
  AYUDA('ayuda_ciclo', '¿Puedo medir mi mes desde que cobro?', ['desde que cobro', 'ciclo', 'mi mes desde', 'mes desde el cobro', 'dia de cobro', 'mes empieza', 'dia que cobro', 'desde ahi', 'cobro el', 'medir&cobro', 'ver desde'], [
    'Sí. En la tarjeta "Este mes" de Inicio podés elegir entre "Mes" (del 1 al último día) y "Desde que cobro" (empieza el día que entra tu sueldo). Para esto necesitás tener un ingreso fijo cargado.',
  ], { texto: 'Ir a Inicio', ruta: '/inicio' }),
  AYUDA('ayuda_limite', '¿Cómo pongo un límite de gasto?', ['hago un limite!', 'pongo un limite!', 'sirve&limite!', 'sirve poner limite!', 'sirve&tope!', 'pongo un limite', 'poner un limite', 'crear un limite', 'definir un limite', 'que es un limite', 'para que sirve el limite', 'como funciona el limite', 'presupuesto&arm', 'presupuesto&hag', 'presupuesto&cre', 'presupuesto&pong', 'tope&pongo', 'tope&poner', 'limito', 'limitar', 'limite&crear', 'limite&pongo', 'tope&pon', 'tope&pone'], [
    'Un límite es lo máximo que querés gastar en una categoría por mes, por ejemplo Alimentos. En "Límites" elegís la categoría y el monto.',
    'La app te muestra cuánto usaste y cuánto te queda, y te avisa suave cuando te acercás. Si te pasás, no pasa nada grave: es una guía, no una prohibición.',
  ], { texto: 'Ir a Límites', ruta: '/presupuestos' }, ['limites', 'restante']),
  AYUDA('ayuda_fijos', '¿Qué son los pagos fijos?', ['que son los pagos fijos', 'pago fijo', 'pagos que se repiten', 'como cargo el alquiler', 'cargar una suscripcion', 'cargo una suscripcion', 'como cargo un pago fijo', 'se repite&anot', 'se repite&carg', 'repite&todos los meses', 'todos los meses&carg', 'todos los meses&anot', 'expensas&carg', 'fijo&agreg', 'fijo&carg', 'suscripcion!', 'pago&se repite', 'pagos recurrentes', 'fijo&agreg!', 'fijo&carg!', 'fijo&anot!', 'fijo&regist!', 'suscripcion&carg!', 'suscripcion&anot!', 'netflix&todos los meses!', 'se repite&anot!', 'se repite&carg!', 'todos los meses&carg!', 'expensas&carg!'], [
    'Son los pagos que hacés todos los meses: alquiler, internet, una suscripción. Los cargás una vez, con el monto y el día, y la app los anota sola cada mes.',
    'Además aparecen en "Próximos pagos" para que no se te pase ninguno.',
  ], { texto: 'Ir a Pagos fijos', ruta: '/recurrentes' }, ['fijos', 'proximos']),
  AYUDA('ayuda_cuotas', '¿Cómo cargo una compra en cuotas?', ['compra en cuotas', 'cargo en cuotas', 'cargar en cuotas', 'pague en cuotas', 'como cargo las cuotas', 'cuotas sin interes', 'en cuotas&lo anoto', 'cuota&carg!', 'cuota&anot!', 'cuota&pong!', 'cuota&agreg!', 'cuota&regist!', 'cuota&lo anoto!', 'cuotas&como!'], [
    'Al anotar un gasto, elegí la cantidad de cuotas. Poné el monto total y la fecha de la primera cuota: la app lo reparte mes a mes automáticamente.',
    'Las cuotas futuras aparecen en "Próximos pagos" y cuentan en tus reportes del mes que corresponde.',
  ], { texto: 'Ir a Gastos', ruta: '/gastos' }, ['cuotas']),
  AYUDA('ayuda_transf', '¿Para qué sirven las transferencias?', ['transferencia', 'pasar plata', 'pasar de una cuenta', 'mover plata', 'transferir', 'cajero', 'transfier!', 'saque&efectivo', 'saco efectivo', 'sacar efectivo', 'retiro&efectivo', 'pase plata', 'entre mis cuentas', 'entre cuentas', 'de una cuenta a otra', 'pasar&cuenta', 'paso&cuenta', 'muevo&cuenta', 'mover&cuenta', 'efectivo&anot', 'saco&efectivo!', 'sacar&efectivo!', 'saque&efectivo!', 'retiro&efectivo!', 'retire&efectivo!', 'retirar&efectivo!', 'saco&plata&banco!', 'retire plata!', 'cajero!'], [
    'Sirven para anotar dinero que pasás de una cuenta tuya a otra, por ejemplo cuando sacás efectivo del banco. No cuenta como gasto ni como ingreso: solo cambia de lugar.',
  ], { texto: 'Ir a Transferencias', ruta: '/transferencias' }, ['saldo']),
  AYUDA('ayuda_borrar', '¿Cómo corrijo o borro algo?', ['corrijo', 'corregir', 'borro', 'borrar', 'eliminar', 'elimino', 'equivoque', 'me equivoque', 'cambiar un gasto', 'editar', 'deshacer', 'edit&gasto', 'edit&ingreso', 'edit&movimiento', 'borr&ingreso', 'modific&gasto', 'modific&ingreso', 'correg&gasto', 'anote mal', 'mal&anote', 'deshag', 'cambio&gasto', 'cambio&monto', 'cambiar&gasto', 'cambiar&monto', 'cambio&ingreso', 'equivoc', 'fe de errata'], [
    'En el celular, tocá el movimiento para editarlo; el botón ⋮ tiene "Eliminar". En la compu, usá "Editar" o el menú "Más".',
    'Si borrás algo por error, justo después aparece un aviso con "Deshacer".',
  ], undefined, ['ayuda_copia']),
  AYUDA('ayuda_copia', '¿Cómo hago una copia de mis datos?', ['copia', 'copia de seguridad', 'backup', 'respaldo', 'exportar', 'descargar mis datos', 'restaurar', 'excel', 'planilla', 'descarg&datos', 'descarg&gastos', 'bajo&gastos', 'bajar&gastos', 'bajo&datos', 'saco&planilla', 'restaur&datos', 'guardo&copia', 'copia&datos', 'guardar&datos', 'descarg&datos!', 'restaur&datos!', 'copia&datos!', 'guardar&datos!', 'guardo&datos!', 'bajo&datos!'], [
    'Abrí Ajustes (la tuerca) y en "Mis datos" podés descargar una planilla para Excel o una copia completa. Con esa copia completa, "Restaurar desde una copia" recupera lo que falte sin borrar nada de lo que ya tenés.',
  ], undefined, ['ayuda_priv']),
  AYUDA('ayuda_letra', '¿Cómo agrando la letra o uso el modo oscuro?', ['agrandar la letra', 'letra', 'tamano', 'modo oscuro', 'oscuro', 'contraste', 'no veo bien', 'se ve chico', 'accesibilidad', 'muy chico', 'muy chica', 'letra&chica', 'letra&grande', 'tema', 'fondo oscuro', 'cambiar el tema'], [
    'En Ajustes (la tuerca) podés cambiar el tamaño de letra (Normal, Grande o Muy grande), subir el contraste y pasar al modo oscuro.',
  ], undefined, ['ayuda_ocultar']),
  AYUDA('ayuda_ocultar', '¿Cómo oculto los montos?', ['oculto mi plata!', 'oculto&plata!', 'esconder&plata!', 'ocultar&plata!', 'oculto&saldo!', 'oculto&monto', 'ocultar', 'esconder', 'tapar los montos', 'que no se vea', 'privacidad en publico', 'mostrar montos', 'tapo', 'ocultar&saldo', 'oculto&saldo', 'ocultar&monto', 'oculto&monto', 'tapar&monto', 'ocultar&numeros', 'esconder&numeros'], [
    'Tocá el ícono del ojo (arriba en el celular, o en el menú en la compu). Los montos pasan a "$ ••••" hasta que los vuelvas a mostrar. Sirve cuando usás la app cerca de otras personas.',
  ]),
  AYUDA('ayuda_dolar', '¿Qué es el dólar oficial, blue y MEP?', ['dolar', 'blue', 'mep', 'oficial', 'cotizacion', 'euro', 'real', 'cambio', 'moneda'], [
    'Oficial: el que fija el mercado formal (bancos y casas de cambio). Blue: el del mercado informal. MEP: el que se obtiene comprando y vendiendo un bono en el mercado de valores.',
    'En el panel de la derecha (en la compu) ves las cotizaciones de referencia, y podés cambiar a euro, real, peso chileno o uruguayo. Son informativas: no es una recomendación de compra.',
  ]),
  AYUDA('ayuda_priv', '¿Mis datos están seguros?', ['seguro', 'seguridad', 'privacidad', 'quien ve', 'mis datos', 'contrasena', 'confidencial', 'datos personales', 'alguien&ve', 'alguien mas&ve', 'que hacen con', 'comparten', 'privado', 'privados', 'segura', 'comparten&datos!'], [
    'Tus datos están en tu cuenta y solo vos podés verlos: cada usuario accede únicamente a lo suyo. Para entrar se usa tu email y contraseña (o Google).',
    'Este asistente responde con reglas que corren en tu propio dispositivo: no manda tus gastos a ninguna IA ni a ningún tercero.',
  ], undefined, ['ayuda_copia']),
  { ...AYUDA('saludo', 'Hola', ['hola', 'buen dia', 'buenas', 'buenos dias', 'buenas tardes', 'buenas noches', 'que tal', 'holis', 'hey'], ['¡Hola! ¿Qué querés saber de tu dinero? Podés elegir una pregunta o escribir la tuya.'], undefined, ['resumen', 'saldo', 'proximos']), oculta: true },
  { ...AYUDA('gracias', 'Gracias', ['gracias', 'genial', 'perfecto', 'excelente', 'buenisimo', 'dale', 'listo', 'joya', 'agradezco', 'muchas gracias', 'mil gracias', 'excelente!'], ['¡De nada! Si necesitás algo más, acá estoy.'], undefined, ['resumen', 'ayuda_asistente']), oculta: true },
  AYUDA('ayuda_asistente', '¿Qué puede hacer este asistente?', ['me podes responder!', 'podes responder!', 'sirve este asistente!', 'sirve&asistente!', 'que sabes!', 'que haces!', 'que cosas&responder!', 'que podes hacer', 'que puedes hacer', 'para que servis', 'ayuda', 'que sabes', 'que haces', 'como funcionas', 'quien sos', 'como se usa', 'como uso', 'instrucciones', 'tutorial', 'no entiendo', 'funciona el asistente', 'que preguntas', 'preguntas&puedo', 'te puedo preguntar', 'que me podes', 'que podes responder'], [
    'Te cuento cosas de tu dinero con tus propios datos (cuánto tenés, en qué gastás, cómo vas con los límites, qué pagos vienen) y te explico cómo usar la app.',
    'No doy consejos de inversión ni opino sobre tus decisiones: te muestro los números para que decidas con tranquilidad.',
  ], undefined, ['resumen', 'saldo']),
  ...AYUDAS_EXTRA.map((a) => ({ ...AYUDA(a.id, a.texto, a.claves, a.parrafos, a.enlace, a.sugerencias), grupo: a.grupo, oculta: a.oculta })),
]

const PORID = new Map(PREGUNTAS.map((p) => [p.id, p]))
export const preguntaPorId = (id: string) => PORID.get(id)
export const GRUPOS: Grupo[] = ['Mi dinero', 'Este mes', 'Límites y pagos', 'Cómo se usa', 'Problemas y dudas']

// Preguntas con las que arranca la conversación
export const INICIALES = ['resumen', 'saldo', 'restante', 'proximos', 'top', 'ayuda_cuenta']

// ---------- buscador ----------
export interface Resultado {
  pregunta: Pregunta | null // la mejor, si hay una clara
  parecidas: Pregunta[] // otras que podrían servir
  entrada: string // el texto ya limpio (sin tildes, con errores de tipeo corregidos): es el que usan las respuestas
}

const PALABRAS_GASTO = ['gast', 'compr', 'pague', 'pagu']
// ayudas amplias que no deben ganarle a una más específica cuando empatan
const GENERICAS = ['ayuda_gasto', 'ayuda_ingreso', 'ayuda_cuenta']
const COMO = /(^| )(como|donde|puedo|se puede|se pueden|quiero|necesito|que hago|hay forma|hay manera|manera de|forma de)( |$)/
const VERBOS = /(^| )(anot|carg|agreg|regist|pon(g|e)|edit|borr|elimin|correg|cambi|modific|hag[oa]|arm|cre[oa]|descarg|export|restaur|guard|baj[oa]|sac[oa]|pas[oae]|transfier|muev|filtr|busc|veo|deshag|oculto|tapo|esconde|instal|cierro|salgo|limito|pon)/

// Cómo se dice en la calle → cómo lo entiende el asistente
const JERGA: Record<string, string> = {
  guita: 'plata', guitas: 'plata', mangos: 'plata', mango: 'plata', lucas: 'plata', luca: 'plata', dinero: 'plata', billete: 'plata', billetes: 'plata', pesos: 'plata',
  q: 'que', k: 'que', xq: 'porque', pq: 'porque', xa: 'para', cuanta: 'cuanta',
  mensual: 'mes', mensuales: 'mes', ultimamente: 'ultimo',
}

// Distancia de edición con transposiciones (para perdonar errores de tipeo)
function distancia(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + costo)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  }
  return d[a.length][b.length]
}

// Palabras comunes que nunca se "corrigen" (aunque no sean claves)
const PROTEGIDAS = ['diferente', 'distinto', 'distinta', 'igual', 'mismo', 'misma', 'nueva', 'nuevo', 'nuevas', 'nuevos', 'antes', 'despues', 'ahora', 'entre', 'tambien', 'ademas', 'todavia', 'aunque', 'mejor', 'algun', 'alguna', 'alguno', 'algunos', 'ninguno', 'otros', 'otras', 'cosas', 'gente', 'persona', 'personas', 'amigo', 'amiga', 'pareja', 'familia', 'trabajo', 'mensaje', 'correo', 'celular', 'telefono', 'sitio', 'boton', 'pantalla', 'opcion', 'opciones', 'forma', 'manera', 'lugar', 'tiempo', 'momento', 'ejemplo', 'tarjeta', 'tarjetas', 'banco', 'bancos', 'efectivo', 'dolares', 'dolar', 'pesos', 'cuenta', 'cuentas', 'saldo', 'monto', 'montos', 'fecha', 'fechas', 'compra', 'compras', 'pagos', 'pagar', 'pague', 'paguen', 'cobrar', 'cobro', 'cobre', 'puedo', 'puedes', 'podes', 'quiero', 'quiere', 'quieren', 'tengo', 'tiene', 'tienen', 'cargar', 'cargue', 'cargo', 'anotar', 'anote', 'anoto', 'agregar', 'agrego', 'borrar', 'borro', 'editar', 'edito', 'cambiar', 'cambio', 'mostrar', 'muestra', 'muestran', 'mostrame', 'decime', 'dime', 'ayuda', 'ayudame', 'gracias', 'hola', 'buenas', 'buenos', 'dias', 'tardes', 'noches', 'esta', 'estan', 'estoy', 'estaba', 'sobre', 'hacia', 'hacer', 'hizo', 'hice', 'hago', 'sirve', 'sirven', 'servir', 'sirvio', 'funciona', 'funcionan', 'aparece', 'aparecen', 'aparecio', 'guarda', 'guardar', 'guardan', 'guardo', 'carga', 'cargan', 'cargaron', 'vuelve', 'volver', 'entrar', 'entro', 'salir', 'salgo', 'abrir', 'abro', 'cerrar', 'cierro', 'sesion', 'usuario', 'perfil', 'contrasena', 'clave', 'datos', 'copia', 'planilla', 'grafico', 'graficos', 'reporte', 'reportes', 'menu', 'ajustes', 'letra', 'oscuro', 'claro', 'modo', 'tema', 'panel', 'resumen', 'barra', 'abajo', 'arriba', 'izquierda', 'derecha', 'lado', 'costado', 'mismo', 'varios', 'varias', 'muchos', 'muchas', 'pocos', 'pocas', 'demasiado', 'bastante', 'algo', 'nada', 'nadie', 'alguien', 'cualquier', 'cada', 'toda', 'todo', 'todos', 'todas', 'siempre', 'nunca', 'jamas', 'recien', 'luego', 'entonces', 'mientras', 'durante', 'dentro', 'fuera', 'debajo', 'encima', 'cerca', 'lejos', 'seguro', 'segura', 'seguros', 'privado', 'privada', 'publico', 'publica']
let vocabulario: string[] | null = null
function vocab(): string[] {
  if (vocabulario) return vocabulario
  const palabras = new Set<string>(['gaste', 'gastos', 'gastado', 'gastando', 'gastar', 'ingreso', 'ingresos', 'ahorro', 'ahorre', 'cuenta', 'cuentas', 'limites', 'categoria', 'supermercado', 'comida', 'transporte', 'alquiler', 'pasado', 'pasada', 'anterior', 'semana', 'ultimo', 'ultimos', 'proximo', 'proximos', 'ayer', 'hasta', 'quiero', 'quisiera', 'mostrame', 'mostrar', 'necesito', 'puedo', 'podria', 'hacer', 'tienes', 'dame', 'decime', 'decirme', 'siento', 'estoy', 'estamos', 'dentro', 'durante', 'semanas', 'pagina', 'aplicacion', 'porque', 'cuando', 'donde', 'poco', 'todos', 'todas', 'siempre', 'nunca', 'cuanto', 'cuanta', 'cuantos', 'cuantas', 'tengo', 'voy', 'mucho', 'gasta', 'gastas', 'gastaste'])
  for (const w of PROTEGIDAS) palabras.add(w)
  for (const p of PREGUNTAS) for (const c of p.claves) for (const w of c.replace(/!/g, '').split(/[ &]/)) palabras.add(w)
  for (const lista of Object.values(SINONIMOS)) for (const x of lista) for (const w of normalizar(x).replace(/\*/g, '').split(' ')) palabras.add(w)
  vocabulario = [...palabras].filter((w) => w.length >= 5)
  return vocabulario
}

// Arregla errores de tipeo: "gsate" → "gaste", "supermecado" → "supermercado". Solo toca palabras largas que no se reconocen.
export function corregir(norm: string): string {
  const v = vocab()
  return norm
    .split(' ')
    .map((t) => {
      if (t.length < 5 || v.some((w) => t === w || (t.startsWith(w) && t.length - w.length <= 3))) return t
      let mejor: string | null = null
      let dist = 9
      for (const w of v) {
        const d = Math.min(distancia(t, w), t.length >= w.length && t.length - w.length <= 3 ? distancia(t.slice(0, w.length), w) : 9)
        if (d < dist) {
          dist = d
          mejor = w
        }
      }
      return mejor && dist <= (t.length >= 8 ? 2 : 1) ? mejor : t
    })
    .join(' ')
}

// Limpia lo que escribió la persona: tildes, signos, jerga y errores de tipeo
export function prepararEntrada(texto: string): string {
  const base = normalizar(texto)
    .split(' ')
    .map((t) => JERGA[t] ?? t)
    .join(' ')
  return corregir(base)
}

export function puntuar(norm: string) {
  const puntajes = PREGUNTAS.map((p) => {
    let pts = 0
    for (const c of p.claves) {
      const fuerte = c.endsWith('!')
      const clave = fuerte ? c.slice(0, -1) : c
      if (tieneClave(norm, clave)) pts += fuerte ? 6 : clave.includes(' ') || clave.includes('&') ? 3 : 1.5
    }
    return { p, pts }
  })

  // "cuánto gasté en comida/nafta/etc." → gasto por categoría
  if (categoriaDeTexto(norm) && PALABRAS_GASTO.some((k) => tieneClave(norm, k))) {
    const g = puntajes.find((x) => x.p.id === 'gasto')!
    g.pts += 4
  }

  // "qué gasté / qué pagué / qué gastos tuve" → gasto del período
  if (/^(y )?que (gast|pague|gastos)/.test(norm)) {
    const g = puntajes.find((x) => x.p.id === 'gasto')!
    g.pts += 6
  }

  // "¿Cómo anoto / borro / cambio…?": si hay una ayuda que coincide, gana sobre las preguntas de datos
  if (COMO.test(norm) && VERBOS.test(norm) && !/(^| )cuant[oa]s?( |$)/.test(norm) && puntajes.some((x) => x.pts > 0 && x.p.id.startsWith('ayuda_'))) {
    for (const x of puntajes) {
      if (x.pts <= 0) continue
      if (x.p.id.startsWith('ayuda_')) x.pts = x.pts * 1.5 + 2
      else if (!['saludo', 'gracias', 'fuera_alcance'].includes(x.p.id)) x.pts *= 0.4
    }
  }
  // "cuánto me queda en alimentos" → el límite de esa categoría
  if (categoriaDeTexto(norm) && /(queda|quedan|resta)/.test(norm) && !/compr/.test(norm)) {
    const l = puntajes.find((x) => x.p.id === 'limites')!
    l.pts += 9
  }

  return puntajes
}

export function buscarPregunta(texto: string): Resultado {
  const norm = prepararEntrada(texto)
  if (!norm) return { pregunta: null, parecidas: [], entrada: '' }
  // una sola palabra suelta: "plata", "mi plata", "saldo"
  if (/^(mi |mis )?(plata|saldo|saldos)$/.test(norm)) return { pregunta: preguntaPorId('saldo')!, parecidas: [], entrada: norm }

  // coincidencia exacta con el texto de una pregunta (botones)
  const exacta = PREGUNTAS.find((p) => normalizar(p.texto) === normalizar(texto))
  if (exacta) return { pregunta: exacta, parecidas: [], entrada: normalizar(texto) }

  const puntajes = puntuar(norm)

  const ordenados = puntajes.filter((x) => x.pts > 0).sort((a, b) => b.pts - a.pts)
  if (ordenados.length === 0) return { pregunta: null, parecidas: [], entrada: norm }
  const [mejor, ...resto] = ordenados
  // si empatan una ayuda general (anotar un gasto…) y otra más específica, gana la específica
  if (resto.length > 0 && mejor.pts === resto[0].pts && GENERICAS.includes(mejor.p.id) && !GENERICAS.includes(resto[0].p.id) && resto[0].p.id.startsWith('ayuda_')) {
    ordenados.splice(0, 2, resto[0], mejor)
  }
  const [m2, ...r2] = ordenados
  const clara = m2.pts >= 1.5 && (r2.length === 0 || m2.pts > r2[0].pts || (GENERICAS.includes(r2[0].p.id) && m2.pts >= r2[0].pts))
  if (clara) return { pregunta: m2.p, parecidas: r2.slice(0, 2).map((x) => x.p), entrada: norm }
  // empate: se ofrecen las más cercanas para que la persona elija
  return { pregunta: null, parecidas: ordenados.slice(0, 3).map((x) => x.p), entrada: norm }
}
