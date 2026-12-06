import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const DATA = join(ROOT, 'src/pages-data')
const DIST = join(ROOT, 'dist')
if (!existsSync(DIST)) throw new Error('Falta dist/. Ejecute primero vite build.')

const attrs = (o) => Object.entries(o).map(([k, v]) => (v === '' ? ` ${k}` : ` ${k}="${v}"`)).join('')
const lf = (s) => s.replaceAll('\r\n', '\n')

// La app de React (assets/) se conserva solo para /transferir/*; el resto del sitio es HTML estático.
const shell = readFileSync(join(DIST, 'index.html'), 'utf8')
const faq = JSON.parse(readFileSync(join(ROOT, 'src/transferir/faq.json'), 'utf8'))
const TR = [
  { ruta: 'transferir', titulo: 'Transferir mi auto 100 % en línea | SharkAutos', desc: 'Transfiera su auto en línea: cálculo exacto del impuesto, firma electrónica ante notario, pago seguro con Flow y seguimiento. Sin ir a una notaría.', faq: faq.persona, index: true },
  { ruta: 'transferir/automotoras', titulo: 'Transferencias para automotoras | SharkAutos', desc: 'Transfiera los vehículos de su automotora o corredora 100 % en línea: firma electrónica ante notario, E-RUT y estatutos, seguimiento de cada trámite.', faq: faq.automotora, index: true },
  { ruta: 'transferir/iniciar', titulo: 'Solicitar transferencia | SharkAutos', desc: '', index: false },
  { ruta: 'transferir/seguimiento', titulo: 'Seguimiento de mi trámite | SharkAutos', desc: '', index: false },
  { ruta: 'transferir/terminos', titulo: 'Términos y condiciones del servicio de transferencia | SharkAutos', desc: 'Términos y condiciones del servicio de transferencia de vehículos en línea de SharkAutos.', index: false },
]
const e = (x) => x.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
for (const r of TR) {
  const ld = r.faq ? '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: r.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }).replace(/</g, '\u003c') + '</script>' : ''
  const head = '<title>' + e(r.titulo) + '</title>' + (r.desc ? '<meta name="description" content="' + e(r.desc) + '">' : '') + '<meta name="robots" content="' + (r.index ? 'index,follow' : 'noindex,nofollow') + '"><link rel="canonical" href="https://sharkautos.cl/' + r.ruta + '/">' + ld
  const dir = join(DIST, r.ruta)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'index.html'), shell.replace(/<title>[^<]*<[/]title>/, () => head))
}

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
