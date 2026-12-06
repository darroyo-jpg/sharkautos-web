import { readFileSync, writeFileSync } from 'node:fs'
// 1) extractor: añade «Transferir mi auto» al menú
let e = readFileSync('scripts/extraer-marco.mjs','utf8')
if (!e.includes('Transferir mi auto')) {
  e = e.replace("const f = b.slice", "const LINK = '<a href=\"/transferir/\" style=\"color:#dbe6fb;text-decoration:none;font-weight:600;font-size:15px;padding:8px 12px;border-radius:8px;white-space:nowrap\">Transferir mi auto</a>'\nconst h2 = h.replace('Informe por patente</a>', 'Informe por patente</a>' + LINK)\nconst f = b.slice")
  e = e.replace("JSON.stringify(h)", "JSON.stringify(h2)")
  writeFileSync('scripts/extraer-marco.mjs', e)
}
// 2) Marco
let m = readFileSync('src/transferir/Marco.tsx','utf8')
const a = m.indexOf('      <header className="top">'), z = m.indexOf('      {children}')
m = m.slice(0,a) + '      <div ref={cab} dangerouslySetInnerHTML={{ __html: HEADER }} />\n' + m.slice(z)
const f1 = m.indexOf('      <footer className="pie">'), f2 = m.indexOf('</footer>') + 9
m = m.slice(0,f1) + '      <div dangerouslySetInnerHTML={{ __html: FOOTER }} />' + m.slice(f2)
m = m.replace("import { useEffect, useState, type ReactNode } from 'react'", "import { useEffect, useRef, useState, type ReactNode } from 'react'\nimport { HEADER, FOOTER } from './sitio'")
m = m.replace("  useEffect(() => {\n    document.title = titulo", `  const cab = useRef<HTMLDivElement>(null)
  useEffect(() => {   // menú móvil del encabezado del sitio (el script original no corre dentro de React)
    const h = cab.current?.querySelector('header.sa-nav') as HTMLElement | null
    const b = h?.querySelector('.sa-nav-btn') as HTMLElement | null
    if (!h || !b) return
    b.onclick = () => { h.style.setProperty('--sa-h', h.getBoundingClientRect().bottom + 'px'); h.classList.toggle('abierto') }
    h.onclick = (ev) => { if (ev.target === h) h.classList.remove('abierto') }
    if (!document.querySelector('link[data-fuente]')) {
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.fuente = '1'
      l.href = 'https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;500;600;700;800&display=swap'; document.head.appendChild(l)
    }
  }, [])
  useEffect(() => {
    document.title = titulo`)
writeFileSync('src/transferir/Marco.tsx', m)
