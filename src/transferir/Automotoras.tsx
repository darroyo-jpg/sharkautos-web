import { useState } from 'react'
import Marco from './Marco'
import { Pasos, Preguntas, Antifraude } from './Secciones'
import { llamarPago, msg, SOPORTE } from './api'
import { emailOk, telOk } from './validar'

export default function Automotoras() {
  const [d, setD] = useState({ nombre: '', empresa: '', telefono: '', email: '', mensaje: '', web: '' })
  const [error, setError] = useState('')
  const [ok, setOk] = useState(false)
  const [cargando, setCargando] = useState(false)
  const up = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setD({ ...d, [k]: e.target.value })
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault(); setError('')
    if (d.nombre.trim().length < 2 || d.empresa.trim().length < 2) return setError('Indique su nombre y el de la automotora.')
    if (!telOk(d.telefono)) return setError('Indique un teléfono válido.')
    if (!emailOk(d.email)) return setError('Indique un correo válido.')
    setCargando(true)
    const r = await llamarPago({ accion: 'contacto', tipo: 'automotora', ...d })
    setCargando(false)
    if (!r.ok) return setError(msg(r.error))
    setOk(true)
  }
  return (
    <Marco titulo="Transferencias para automotoras | SharkAutos" descripcion="Transfiera los vehículos de su automotora o corredora 100 % en línea: firma electrónica ante notario, E-RUT y estatutos, seguimiento de cada trámite.">
      <main>
        <section className="hero">
          <div className="w hero-grid">
            <div>
              <h1>Transferencias para automotoras y empresas</h1>
              <p className="lead">Compre y venda vehículos sin que sus clientes pasen por una notaría. Firma electrónica ante notario, representante legal de la empresa y seguimiento de cada trámite.</p>
              <ul className="ticks"><li>Firma del representante legal de la empresa</li><li>Cada cliente firma desde su celular</li><li>Tarifas según su volumen mensual</li></ul>
              <p className="peq"><a href="/transferir/">¿Vende o compra un solo auto? Transferencia para personas →</a></p>
            </div>
            <form className="card inicio" onSubmit={enviar} noValidate>
              <h2>Cuéntenos de su automotora</h2>
              {ok ? (
                <div className="ok" role="status"><b>¡Recibimos su mensaje!</b> Le escribiremos a {d.email} en horario hábil, normalmente el mismo día.</div>
              ) : (
                <>
                  <label htmlFor="a-n">Su nombre</label><input id="a-n" value={d.nombre} maxLength={120} onChange={up('nombre')} />
                  <label htmlFor="a-e">Automotora o empresa</label><input id="a-e" value={d.empresa} maxLength={160} onChange={up('empresa')} />
                  <label htmlFor="a-t">Teléfono / WhatsApp</label><input id="a-t" type="tel" value={d.telefono} maxLength={30} onChange={up('telefono')} placeholder="+56 9 …" />
                  <label htmlFor="a-c">Correo</label><input id="a-c" type="email" value={d.email} maxLength={160} onChange={up('email')} />
                  <label htmlFor="a-m">¿Cuántas transferencias hace al mes? (opcional)</label><textarea id="a-m" rows={3} value={d.mensaje} maxLength={1000} onChange={up('mensaje')} />
                  <input className="trampa" tabIndex={-1} autoComplete="off" aria-hidden value={d.web} onChange={up('web')} name="web" />
                  {error && <div className="err" role="alert">{error}</div>}
                  <button type="submit" className="btn grande" disabled={cargando}>{cargando ? 'Enviando…' : 'Quiero una propuesta'}</button>
                  <small>También puede escribir a <a href={`mailto:${SOPORTE}`}>{SOPORTE}</a></small>
                </>
              )}
            </form>
          </div>
        </section>
        <Pasos automotora />
        <Antifraude />
        <Preguntas tipo="automotora" />
      </main>
    </Marco>
  )
}
