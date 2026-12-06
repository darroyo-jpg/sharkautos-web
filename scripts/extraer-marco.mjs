// Extrae el encabezado y el pie REALES del sitio (informe-por-patente) para que /transferir/* se vea igual.
// Ejecutar solo cuando cambie el menú o el pie del sitio:  node scripts/extraer-marco.mjs
import { readFileSync, writeFileSync } from 'node:fs'
const b = JSON.parse(readFileSync('src/pages-data/informe-por-patente.json', 'utf8')).body
const h = b.slice(b.indexOf('<header'), b.indexOf('</header>') + 9).replace(/<script>[\s\S]*?<\/script>/, '')
const LINK = '<a href="/transferir/" style="color:#dbe6fb;text-decoration:none;font-weight:600;font-size:15px;padding:8px 12px;border-radius:8px;white-space:nowrap">Transferir mi auto</a>'
const h2 = h.replace('Informe por patente</a>', 'Informe por patente</a>' + LINK)
const f = b.slice(b.indexOf('<footer'), b.indexOf('</footer>') + 9)
writeFileSync('src/transferir/sitio.ts', '// Generado por scripts/extraer-marco.mjs — no editar a mano.\nexport const HEADER = ' + JSON.stringify(h2) + '\nexport const FOOTER = ' + JSON.stringify(f) + '\n')
console.log('ok', h.length, f.length)
