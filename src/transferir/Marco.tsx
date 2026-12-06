import { useEffect, useRef, useState, type ReactNode } from 'react'
import { HEADER, FOOTER } from './sitio'
import { llamarPago, SOPORTE } from './api'
import { emailOk } from './validar'

// Preguntas y respuestas predefinidas (no es inteligencia artificial ni una persona: es un asistente automático).
const PREGUNTAS: { q: string; a: ReactNode }[] = [
  { q: '¿Cuánto cuesta?', a: <>Tres partes: servicio SharkAutos <b>$57.900</b>, arancel del Registro Civil <b>$39.240</b> e impuesto del <b>1,5 %</b> sobre el mayor valor entre el precio y la tasación fiscal. Calcule el monto exacto de su auto en la <a href="/transferir/#calculadora">calculadora</a>.</> },
  { q: '¿Cómo funciona el pago?', a: <>Se paga en dos momentos: primero el <b>servicio</b> (al solicitar) y después el <b>impuesto y arancel</b> desde el seguimiento de su trámite. Ambos con Flow: Webpay, tarjetas o transferencia.</> },
  { q: '¿Qué documentos necesito?', a: <>Cédula de identidad vigente de ambas partes y poder usar Clave Única o reconocimiento facial desde el celular. Si es una empresa: E-RUT y estatutos vigentes en PDF.</> },
  { q: '¿Tengo que ir a una notaría?', a: <>No. Firma en línea y un notario autoriza el contrato. Recibe el enlace por correo y WhatsApp.</> },
  { q: '¿Cuánto demora?', a: <>Después de las firmas, el contrato va al Registro Civil. En el seguimiento ve cada etapa del trámite.</> },
  { q: '¿Cómo veo el estado de mi trámite?', a: <>Con el enlace de seguimiento que le enviamos por correo. Si no lo encuentra, escríbanos a <a href={`mailto:${SOPORTE}`}>{SOPORTE}</a>. Ver <a href="/transferir/seguimiento/">seguimiento</a>.</> },
  { q: '¿Es seguro?', a: <>SharkAutos nunca le pedirá su Clave Única ni claves bancarias por chat o WhatsApp. El pago se hace en Flow y la firma en el sistema del notario. Lea los <a href="/transferir/#antifraude">consejos antifraude</a>.</> },
]

function Chat() {
  const [abierto, setAbierto] = useState(false)
  const [hist, setHist] = useState<number[]>([])
  const [form, setForm] = useState(false)
  const [d, setD] = useState({ nombre: '', email: '', mensaje: '' })
  const [est, setEst] = useState('')
  const enviar = async () => {
    if (d.nombre.trim().length < 2 || !emailOk(d.email) || d.mensaje.trim().length < 5) return setEst('Complete nombre, correo y mensaje.')
    setEst('Enviando…')
    const r = await llamarPago({ accion: 'contacto', tipo: 'consulta', ...d })
    setEst(r.ok ? 'Recibimos su mensaje. Le responderemos por correo en horario hábil.' : 'No pudimos enviarlo. Escriba a ' + SOPORTE)
    if (r.ok) setD({ nombre: '', email: '', mensaje: '' })
  }
  return (
    <>
      <button type="button" className="chat-fab" onClick={() => setAbierto(!abierto)} aria-expanded={abierto} aria-label="Abrir asistente de preguntas">
        {abierto ? '✕' : '💬 ¿Dudas?'}
      </button>
      {abierto && (
        <section className="chat" aria-label="Asistente automático">
          <header><b>Asistente SharkAutos</b><small>Respuestas automáticas · no es una persona</small></header>
          <div className="chat-cuerpo">
            <p className="burbuja bot">Hola 👋 Soy el asistente automático. Elija una pregunta:</p>
            {hist.map((i, k) => (
              <div key={k}>
                <p className="burbuja yo">{PREGUNTAS[i].q}</p>
                <p className="burbuja bot">{PREGUNTAS[i].a}</p>
              </div>
            ))}
            <div className="chat-opc">
              {PREGUNTAS.map((p, i) => <button type="button" key={i} onClick={() => setHist([...hist, i])}>{p.q}</button>)}
              <button type="button" className="persona" onClick={() => setForm(!form)}>Hablar con el equipo (dejar mensaje)</button>
            </div>
            {form && (
              <div className="chat-form">
                <input placeholder="Su nombre" value={d.nombre} maxLength={80} onChange={(e) => setD({ ...d, nombre: e.target.value })} />
                <input placeholder="Su correo" type="email" value={d.email} maxLength={120} onChange={(e) => setD({ ...d, email: e.target.value })} />
                <textarea placeholder="Su consulta" rows={3} value={d.mensaje} maxLength={800} onChange={(e) => setD({ ...d, mensaje: e.target.value })} />
                <button type="button" className="btn" onClick={enviar}>Enviar mensaje</button>
                {est && <small role="status">{est}</small>}
                <small>O escriba a <a href={`mailto:${SOPORTE}`}>{SOPORTE}</a></small>
              </div>
            )}
          </div>
        </section>
      )}
    </>
  )
}

export default function Marco({ children, titulo, descripcion, noindex }: { children: ReactNode; titulo: string; descripcion?: string; noindex?: boolean }) {
  const cab = useRef<HTMLDivElement>(null)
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
    document.title = titulo
    if (descripcion) {
      let m = document.querySelector('meta[name=description]') as HTMLMetaElement | null
      if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m) }
      m.content = descripcion
    }
    let r = document.querySelector('meta[name=robots]') as HTMLMetaElement | null
    if (!r) { r = document.createElement('meta'); r.name = 'robots'; document.head.appendChild(r) }
    r.content = noindex ? 'noindex,nofollow' : 'index,follow'
    window.scrollTo(0, 0)
  }, [titulo, descripcion, noindex])
  return (
    <div className="tr-app">
      <div ref={cab} dangerouslySetInnerHTML={{ __html: HEADER }} />
      {children}
      <div dangerouslySetInnerHTML={{ __html: FOOTER }} />
      <Chat />
    </div>
  )
}
