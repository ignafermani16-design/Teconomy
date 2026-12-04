// Lee cualquier archivo de movimientos y lo convierte en filas (una tabla de celdas).
// Todo pasa en el navegador: el archivo nunca sale del dispositivo.
// Las librerías pesadas (Excel, PDF, lectura de fotos) se cargan solo cuando hacen falta.
import { renglonesAFilas, type Filas, type Renglon } from './importar'

export type Origen = 'tabla' | 'pdf' | 'foto' | 'ofx'

export interface ArchivoLeido {
  filas: Filas
  origen: Origen
}

export type Progreso = (texto: string, porcentaje?: number) => void

const ext = (nombre: string) => nombre.toLowerCase().split('.').pop() ?? ''

export const FORMATOS_ACEPTADOS = '.csv,.txt,.tsv,.xlsx,.xls,.xlsm,.ods,.ofx,.qfx,.pdf,.png,.jpg,.jpeg,.webp,image/*'

export class ErrorLectura extends Error {}
// El PDF tiene contraseña (muchos bancos mandan el resumen protegido con el DNI)
export class ErrorClave extends ErrorLectura {
  incorrecta: boolean
  constructor(incorrecta: boolean) {
    super(incorrecta ? 'Esa contraseña no abre el PDF. Probá de nuevo.' : 'Este PDF tiene contraseña.')
    this.incorrecta = incorrecta
  }
}

export async function leerArchivo(archivo: File, progreso: Progreso = () => {}, clave?: string): Promise<ArchivoLeido> {
  const e = ext(archivo.name)
  const tipo = archivo.type
  if (archivo.size > 25 * 1024 * 1024) throw new ErrorLectura('El archivo es muy grande (más de 25 MB). Probá exportando un período más corto.')
  if (['xlsx', 'xls', 'xlsm', 'ods'].includes(e)) return { filas: await leerExcel(archivo, progreso), origen: 'tabla' }
  if (['ofx', 'qfx'].includes(e)) return { filas: leerOfx(await leerTexto(archivo)), origen: 'ofx' }
  if (e === 'pdf' || tipo === 'application/pdf') return { filas: await leerPdf(archivo, progreso, clave), origen: 'pdf' }
  if (tipo.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp'].includes(e))
    return { filas: renglonesAFilas(await leerFoto(archivo, progreso)), origen: 'foto' }
  // CSV, TXT o cualquier otro texto
  const txt = await leerTexto(archivo)
  if (/<OFX>|<STMTTRN>/i.test(txt)) return { filas: leerOfx(txt), origen: 'ofx' }
  return { filas: leerCsv(txt), origen: 'tabla' }
}

// ---------- Texto y CSV ----------
async function leerTexto(archivo: File): Promise<string> {
  const buf = await archivo.arrayBuffer()
  const utf8 = new TextDecoder('utf-8').decode(buf)
  // Muchos bancos exportan en "Windows-1252": si hay caracteres rotos, se relee así
  return utf8.includes('�') ? new TextDecoder('windows-1252').decode(buf) : utf8
}

export function leerCsv(txt: string): Filas {
  const limpio = txt.replace(/^\uFEFF/, '')
  const muestra = limpio.split(/\r?\n/).slice(0, 30).join('\n')
  const candidatos = [';', ',', '\t', '|']
  const sep = candidatos
    .map((c) => ({ c, n: muestra.split(c).length }))
    .sort((a, b) => b.n - a.n)[0].c
  const filas: Filas = []
  let fila: string[] = []
  let celda = ''
  let comillas = false
  for (let i = 0; i < limpio.length; i++) {
    const ch = limpio[i]
    if (comillas) {
      if (ch === '"' && limpio[i + 1] === '"') {
        celda += '"'
        i++
      } else if (ch === '"') comillas = false
      else celda += ch
    } else if (ch === '"') comillas = true
    else if (ch === sep) {
      fila.push(celda)
      celda = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && limpio[i + 1] === '\n') i++
      fila.push(celda)
      filas.push(fila)
      fila = []
      celda = ''
    } else celda += ch
  }
  if (celda !== '' || fila.length > 0) {
    fila.push(celda)
    filas.push(fila)
  }
  return filas
}

// ---------- OFX / QFX ----------
export function leerOfx(txt: string): Filas {
  const filas: Filas = [['Fecha', 'Descripción', 'Monto']]
  const bloques = txt.split(/<STMTTRN>/i).slice(1)
  const campo = (b: string, nombre: string) => b.match(new RegExp(`<${nombre}>([^<\\r\\n]*)`, 'i'))?.[1].trim() ?? ''
  for (const b of bloques) {
    const f = campo(b, 'DTPOSTED')
    const fecha = f.length >= 8 ? `${f.slice(0, 4)}-${f.slice(4, 6)}-${f.slice(6, 8)}` : ''
    const desc = [campo(b, 'NAME'), campo(b, 'MEMO')].filter(Boolean).join(' - ')
    filas.push([fecha, desc, campo(b, 'TRNAMT')])
  }
  return filas
}

// ---------- Excel ----------
async function leerExcel(archivo: File, progreso: Progreso): Promise<Filas> {
  progreso('Abriendo la planilla…')
  const XLSX = await import('@e965/xlsx')
  const libro = XLSX.read(await archivo.arrayBuffer(), { type: 'array', cellDates: true })
  // Se usa la hoja con más filas con datos (a veces la primera es una portada)
  let mejor: Filas = []
  for (const nombre of libro.SheetNames) {
    const filas = XLSX.utils.sheet_to_json<(string | number | Date | null)[]>(libro.Sheets[nombre], { header: 1, raw: true, defval: '' })
    if (filas.length > mejor.length) mejor = filas
  }
  return mejor
}

// ---------- PDF ----------
async function leerPdf(archivo: File, progreso: Progreso, clave?: string): Promise<Filas> {
  progreso('Abriendo el PDF…')
  const pdfjs = await import('pdfjs-dist')
  const { default: worker } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = worker
  let doc
  try {
    doc = await pdfjs.getDocument({ data: new Uint8Array(await archivo.arrayBuffer()), password: clave }).promise
  } catch (e) {
    if ((e as { name?: string })?.name === 'PasswordException') throw new ErrorClave(Boolean(clave))
    throw e
  }
  const renglones: Renglon[] = []
  let conTexto = false
  let desplazamiento = 0 // para que la altura siga creciendo de una página a la siguiente
  for (let p = 1; p <= doc.numPages; p++) {
    progreso(`Leyendo la página ${p} de ${doc.numPages}…`, Math.round((p / doc.numPages) * 100))
    const pagina = await doc.getPage(p)
    const alto = pagina.getViewport({ scale: 1 }).height
    const contenido = await pagina.getTextContent()
    // Se agrupan los pedacitos de texto por altura (cada renglón) y se ordenan de izquierda a derecha
    const porLinea = new Map<number, { x: number; s: string; ancho: number }[]>()
    for (const it of contenido.items) {
      if (!('str' in it) || !it.str.trim()) continue
      conTexto = true
      const y = Math.round(it.transform[5] / 2) * 2
      const lista = porLinea.get(y) ?? []
      lista.push({ x: it.transform[4], s: it.str, ancho: it.width })
      porLinea.set(y, lista)
    }
    ;[...porLinea.entries()]
      .sort((a, b) => b[0] - a[0])
      .forEach(([y, partes]) => {
        partes.sort((a, b) => a.x - b.x)
        let linea = ''
        let fin = -Infinity
        for (const parte of partes) {
          linea += (linea && parte.x - fin > 2 ? '   ' : linea ? ' ' : '') + parte.s.trim()
          fin = parte.x + parte.ancho
        }
        renglones.push({ texto: linea, y: desplazamiento + (alto - y) })
      })
    desplazamiento += alto + 1000
  }
  if (conTexto) return renglonesAFilas(renglones)
  // PDF escaneado (es una imagen): se lee como foto, página por página
  const textos: string[] = []
  for (let p = 1; p <= doc.numPages; p++) {
    const pagina = await doc.getPage(p)
    const vista = pagina.getViewport({ scale: 2 })
    const canvas = document.createElement('canvas')
    canvas.width = vista.width
    canvas.height = vista.height
    await pagina.render({ canvas, viewport: vista }).promise
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r))
    if (blob) textos.push(...(await leerFoto(blob, (t, pc) => progreso(`Página ${p} de ${doc.numPages}: ${t}`, pc))))
  }
  return renglonesAFilas(textos)
}

// ---------- Fotos (OCR) ----------
async function leerFoto(imagen: Blob, progreso: Progreso): Promise<string[]> {
  progreso('Preparando la lectura de la imagen…')
  const { createWorker } = await import('tesseract.js')
  // Todo se sirve desde la propia app (public/ocr): no se usan servidores externos
  const worker = await createWorker('spa', 1, {
    workerPath: '/ocr/worker.min.js',
    corePath: '/ocr',
    langPath: '/ocr',
    gzip: true,
    logger: (m: { status: string; progress: number }) => {
      if (m.status === 'recognizing text') progreso('Leyendo la imagen…', Math.round(m.progress * 100))
    },
  })
  try {
    const { data } = await worker.recognize(imagen)
    return data.text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  } finally {
    await worker.terminate()
  }
}
