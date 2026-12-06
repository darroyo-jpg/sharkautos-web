import { useLayoutEffect } from 'react'

export interface PageData {
  route: string
  htmlAttrs: Record<string, string>
  bodyAttrs: Record<string, string>
  head: string
  body: string
}

const MARK = 'data-sa-pagina'

function setAttrs(el: HTMLElement, attrs: Record<string, string>) {
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
}

function toNodes(html: string): ChildNode[] {
  const t = document.createElement('template')
  t.innerHTML = html
  t.content.querySelectorAll('noscript').forEach((n) => n.remove())
  return Array.from(t.content.childNodes)
}

function runScript(old: HTMLScriptElement): Promise<void> {
  return new Promise((resolve) => {
    const s = document.createElement('script')
    for (const a of Array.from(old.attributes)) s.setAttribute(a.name, a.value)
    s.text = old.text
    if (old.src) {
      s.async = false
      s.onload = () => resolve()
      s.onerror = () => resolve()
      old.replaceWith(s)
    } else {
      old.replaceWith(s)
      resolve()
    }
  })
}

export default function LegacyPage({ data }: { data: PageData }) {
  useLayoutEffect(() => {
    let cancelled = false
    const inserted: Node[] = []

    setAttrs(document.documentElement, data.htmlAttrs)
    setAttrs(document.body, data.bodyAttrs)
    document.head.querySelectorAll('title').forEach((t) => t.remove())

    const root = document.getElementById('root')!
    for (const n of toNodes(data.body)) {
      const c = n.cloneNode(true)
      if (c instanceof Element) c.setAttribute(MARK, '')
      document.body.insertBefore(c, root)
      inserted.push(c)
    }
    for (const n of toNodes(data.head)) {
      const c = n.cloneNode(true)
      if (c instanceof Element) c.setAttribute(MARK, '')
      document.head.appendChild(c)
      inserted.push(c)
    }

    const all = Array.from(document.querySelectorAll<HTMLScriptElement>(`script[${MARK}], [${MARK}] script`))
    const inicial = all.filter((s) => !s.hasAttribute('defer'))
    const diferidos = all.filter((s) => s.hasAttribute('defer'))

    ;(async () => {
      for (const s of inicial) {
        if (cancelled) return
        await runScript(s)
      }
      for (const s of diferidos) {
        if (cancelled) return
        await runScript(s)
      }
      if (cancelled) return
      document.dispatchEvent(new Event('DOMContentLoaded', { bubbles: true }))
      window.dispatchEvent(new Event('load'))
    })()

    return () => {
      cancelled = true
      for (const n of inserted) n.parentNode?.removeChild(n)
    }
  }, [data])

  return null
}
