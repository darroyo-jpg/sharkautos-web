import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const DATA = join(ROOT, 'src/pages-data')
const DIST = join(ROOT, 'dist')
if (!existsSync(DIST)) throw new Error('Falta dist/. Ejecute primero vite build.')

const attrs = (o) => Object.entries(o).map(([k, v]) => (v === '' ? ` ${k}` : ` ${k}="${v}"`)).join('')
const lf = (s) => s.replaceAll('\r\n', '\n')

rmSync(join(DIST, 'assets'), { recursive: true, force: true })

let n = 0
for (const f of readdirSync(DATA)) {
  const p = JSON.parse(readFileSync(join(DATA, f), 'utf8'))
  const dir = join(DIST, p.route === '/' ? '' : p.route)
  mkdirSync(dir, { recursive: true })
  const html =
    `<!DOCTYPE html>\n<html${attrs(p.htmlAttrs)}>\n<head>${lf(p.head)}</head>\n<body${attrs(p.bodyAttrs)}>${lf(p.body)}</body>\n</html>\n`
  writeFileSync(join(dir, 'index.html'), html)
  n++
}

writeFileSync(
  join(DIST, '404.html'),
  '<!DOCTYPE html>\n<html lang="es-CL"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Página no encontrada | SharkAutos</title></head><body style="font-family:system-ui,sans-serif;text-align:center;padding:12vh 20px"><h1>Página no encontrada</h1><p><a href="/">Volver al inicio</a></p></body></html>\n',
)
console.log(`${n} páginas generadas en dist/ (HTML completo, sin depender de JavaScript para el contenido)`)
