// Copia a public/ocr lo necesario para leer fotos sin depender de servidores externos:
// el trabajador de Tesseract, su motor (WebAssembly) y el idioma español.
// Se ejecuta antes de compilar; la carpeta no se sube al repositorio.
import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const destino = join(process.cwd(), 'public', 'ocr')
mkdirSync(destino, { recursive: true })

const desde = (paquete, archivo) => join(dirname(require.resolve(`${paquete}/package.json`)), archivo)
const archivos = [
  [desde('tesseract.js', 'dist/worker.min.js'), 'worker.min.js'],
  [desde('tesseract.js-core', 'tesseract-core-lstm.wasm.js'), 'tesseract-core-lstm.wasm.js'],
  [desde('tesseract.js-core', 'tesseract-core-simd-lstm.wasm.js'), 'tesseract-core-simd-lstm.wasm.js'],
  [desde('tesseract.js-core', 'tesseract-core-relaxedsimd-lstm.wasm.js'), 'tesseract-core-relaxedsimd-lstm.wasm.js'],
  [desde('@tesseract.js-data/spa', '4.0.0_best_int/spa.traineddata.gz'), 'spa.traineddata.gz'],
]
for (const [origen, nombre] of archivos) copyFileSync(origen, join(destino, nombre))
console.log(`OCR listo en public/ocr (${archivos.length} archivos)`)
