import { useEffect, useState, type ReactNode } from 'react'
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
      <header className="top">
        <div className="w">
          <a href="/" aria-label="SharkAutos inicio"><img src="/img/sharkautos-logo-oscuro.png?v=3" alt="SharkAutos" width={150} height={44} /></a>
          <nav aria-label="Transferencias">
            <a href="/transferir/">Personas</a>
            <a href="/transferir/automotoras/">Automotoras</a>
            <a href="/transferir/seguimiento/">Mi trámite</a>
            <a href="/" className="sec">Informe por patente</a>
          </nav>
        </div>
      </header>
      {children}
      <footer className="pie">
        <div className="w">
          <div>
            <img src="/img/sharkautos-logo-oscuro.png?v=3" alt="SharkAutos" width={140} height={41} />
            <p>Transferencia de vehículos 100 % en línea, con firma electrónica ante notario.</p>
          </div>
          <div>
            <b>Transferencias</b>
            <a href="/transferir/">Para personas</a>
            <a href="/transferir/automotoras/">Para automotoras</a>
            <a href="/transferir/seguimiento/">Seguimiento de mi trámite</a>
            <a href="/transferir/terminos/">Términos y condiciones</a>
          </div>
          <div>
            <b>Contacto</b>
            <a href={`mailto:${SOPORTE}`}>{SOPORTE}</a>
            <a href="/">Informe por patente</a>
            <a href="/quienes-somos/">Quiénes somos</a>
          </div>
        </div>
        <p className="copy">© 2026 SharkAutos · SharkAzul SpA</p>
      </footer>
      <Chat />
    </div>
  )
}
