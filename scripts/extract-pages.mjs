import { readdirSync, readFileSync, writeFileSync, mkdirSync, statSync, rmSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const SRC = process.argv[2]
if (!SRC) {
  console.error('Uso: node scripts/extract-pages.mjs <carpeta con el código publicado de sharkautos.cl>')
  process.exit(1)
}
const OUT = fileURLToPath(new URL('../src/pages-data/', import.meta.url))

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) yield* walk(p)
    else if (name === 'index.html') yield p
  }
}

const attrs = (tag) => {
  const out = {}
  for (const m of tag.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) if (m[1] !== 'html' && m[1] !== 'body') out[m[1]] = m[2] ?? ''
  return out
}

rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })

let total = 0
for (const file of walk(SRC)) {
  const html = readFileSync(file, 'utf8')
  const rel = relative(SRC, file).split(sep).slice(0, -1).join('/')
  const htmlTag = html.match(/<html\b[^>]*>/i)?.[0] ?? ''
  const headM = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)
  const bodyOpen = html.match(/<body\b[^>]*>/i)
  const bodyEnd = html.lastIndexOf('</body>')
  if (!headM || !bodyOpen || bodyEnd < 0) { console.error('SIN head/body:', file); continue }
  const body = html.slice(bodyOpen.index + bodyOpen[0].length, bodyEnd)
  const slug = rel === '' ? 'home' : rel.replaceAll('/', '__')
  writeFileSync(
    join(OUT, slug + '.json'),
    JSON.stringify({ route: '/' + rel, htmlAttrs: attrs(htmlTag), bodyAttrs: attrs(bodyOpen[0]), head: headM[1], body }),
  )
  total++
}
console.log(total + ' páginas extraídas a ' + OUT)
