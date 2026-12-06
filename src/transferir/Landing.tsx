import { useState } from 'react'
import Marco from './Marco'
import Calculadora from './Calculadora'
import { Antifraude, Consejos, Legislacion, Preguntas, Pasos } from './Secciones'
import { llamar, msg } from './api'
import { emailOk, patenteError } from './validar'

function Inicio() {
  const [rol, setRol] = useState<'vendedor' | 'comprador'>('vendedor')
  const [patente, setPatente] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const [veh, setVeh] = useState<any>(null)

  const buscar = async (e: React.FormEvent) => {
    e.preventDefault(); setError('')
    { const pe = patenteError(patente); if (pe) return setError(pe) }
    if (!emailOk(email)) return setError('Ingrese un correo válido: allí le enviaremos el seguimiento.')
    setCargando(true)
    const r = await llamar({ accion: 'consultar', patente })
    setCargando(false)
    if (r.error) return setError(msg(r.error))
    setVeh(r.vehiculo)
  }
  const ir = () => { location.href = `/transferir/iniciar/?p=${encodeURIComponent(patente)}&r=${rol}&e=${encodeURIComponent(email)}` }

  return (
    <section className="hero">
      <div className="w hero-grid">
        <div>
          <h1>Transfiera su auto 100 % en línea, sin ir a una notaría</h1>
          <p className="lead">Firma electrónica con validez legal, notario, inscripción en el Registro Civil y seguimiento paso a paso. Sepa el costo exacto antes de pagar.</p>
          <ul className="ticks"><li>Costo exacto, sin sorpresas</li><li>Firma con Clave Única o reconocimiento facial</li><li>Pago seguro con Flow, en dos pasos</li></ul>
          <p className="peq"><a href="/transferir/automotoras/">¿Es automotora o vende muchos autos? Ver servicio para automotoras →</a></p>
        </div>
        <form className="card inicio" onSubmit={buscar} noValidate>
          <h2>Comience su transferencia</h2>
          <div className="seg" role="group" aria-label="Su rol">
            <button type="button" className={rol === 'vendedor' ? 'on' : ''} onClick={() => setRol('vendedor')}>Soy el vendedor</button>
            <button type="button" className={rol === 'comprador' ? 'on' : ''} onClick={() => setRol('comprador')}>Soy el comprador</button>
          </div>
          <label htmlFor="in-pat">Patente</label>
          <input id="in-pat" value={patente} maxLength={8} placeholder="ABCD12" autoComplete="off" onChange={(e) => setPatente(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
          <label htmlFor="in-mail">Su correo</label>
          <input id="in-mail" type="email" value={email} placeholder="usted@correo.cl" onChange={(e) => setEmail(e.target.value)} />
          {error && <div className="err" role="alert">{error}</div>}
          <button type="submit" className="btn grande" disabled={cargando}>{cargando ? 'Buscando…' : 'Transferir mi auto'}</button>
          <small>Sin captcha. No se cobra nada hasta el último paso.</small>
        </form>
      </div>
      {veh && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="mod-t">
          <div className="modal-c">
            <h2 id="mod-t">Confirme su vehículo</h2>
            <p className="pat">{patente}</p>
            <p className="veh"><b>{veh.marca} {veh.modelo}</b><br />Año {veh.anio}</p>
            <p>¿Es este el vehículo que quiere transferir?</p>
            <div className="acc">
              <button type="button" className="btn-s" onClick={() => setVeh(null)}>No, corregir patente</button>
              <button type="button" className="btn" onClick={ir}>Sí, continuar</button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default function Landing() {
  return (
    <Marco titulo="Transferir mi auto 100 % en línea | SharkAutos" descripcion="Transfiera su auto en línea: cálculo exacto del impuesto, firma electrónica ante notario, pago seguro con Flow y seguimiento. Sin ir a una notaría.">
      <main>
        <Inicio />
        <section id="calculadora" className="sec-bloque alt">
          <div className="w angosto">
            <h2>Calculadora de costos de transferencia</h2>
            <p className="lead">Ingrese la patente y el precio: calculamos el impuesto con la tasación fiscal del SII, el arancel del Registro Civil y nuestro servicio.</p>
            <div className="card"><Calculadora /></div>
            <p className="peq">Los valores se calculan en nuestros servidores y son los mismos que se cobran. El impuesto es el 1,5 % del mayor valor entre precio y tasación fiscal.</p>
          </div>
        </section>
        <Pasos />
        <Antifraude />
        <Consejos />
        <Legislacion />
        <Preguntas tipo="persona" />
      </main>
    </Marco>
  )
}
