import { useEffect, useMemo, useState } from 'react'
import Marco from './Marco'
import Calculadora, { Desglose, redondo, type Calculo } from './Calculadora'
import { llamar, llamarPago, msg } from './api'
import { emailOk, telOk, pesos } from './validar'

const CONF: [string, string][] = [
  ['cedula_vigente', 'Ambas partes tenemos cédula de identidad vigente.'],
  ['clave_unica', 'Ambas partes podemos firmar con Clave Única o reconocimiento facial.'],
  ['no_conyuges', 'Comprador y vendedor no somos cónyuges ni convivientes civiles entre sí.'],
  ['sin_deuda_alimentos', 'Ninguna de las partes figura en el Registro Nacional de Deudores de Pensiones de Alimentos.'],
  ['datos_veraces', 'Los datos que entregaré serán verdaderos.'],
]
// Como en Autofact: antes de pagar solo se piden los datos mínimos; los datos de las partes se completan después del pago.
const PASOS = ['Su vehículo', 'Sus datos', 'Servicios', 'Forma de pago', 'Revisar y pagar']

export default function Wizard() {
  const q = useMemo(() => new URLSearchParams(location.search), [])
  const rolIni: 'vendedor' | 'comprador' = q.get('r') === 'comprador' ? 'comprador' : 'vendedor'
  const patenteIni = (q.get('p') || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  const [paso, setPaso] = useState(1)
  const [calc, setCalc] = useState<Calculo | null>(null)
  const [esMio, setEsMio] = useState<boolean | null>(patenteIni ? true : null) // el modal de la portada ya confirmó el vehículo
  const [km, setKm] = useState('')
  const [rol, setRol] = useState<'vendedor' | 'comprador'>(rolIni)
  const [email, setEmail] = useState(q.get('e') || '')
  const [tel, setTel] = useState('')
  const [extra, setExtra] = useState<boolean | null>(null)
  const [conf, setConf] = useState<Record<string, boolean>>({})
  const [terminos, setTerminos] = useState(false)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  useEffect(() => { window.scrollTo(0, 0) }, [paso])
  const SP = Number(calc?.dg?.servicios_precio || 5900)
  const sTot = extra ? SP : 0
  const dg = calc?.dg
  const pago1 = Number(dg?.servicio || 0) + sTot
  const pago2 = dg ? redondo(dg.impuesto) + Number(dg.arancel_rc) + Number(dg.notaria || 0) : 0

  const siguiente = () => {
    setError('')
    if (paso === 1) {
      if (!calc) return setError('Primero busque el vehículo e ingrese el precio para calcular el costo.')
      if (esMio !== true) return setError('Confirme que este es su vehículo.')
    }
    if (paso === 2) {
      if (!emailOk(email)) return setError('Escriba un correo válido: ahí le enviaremos el seguimiento.')
      if (!telOk(tel)) return setError('Escriba su celular: lo usamos para avisarle del trámite.')
    }
    if (paso === 3 && extra === null) return setError('Elija «Sí lo quiero» o «No gracias».')
    setPaso(paso + 1)
  }

  const solicitar = async () => {
    setError('')
    if (!CONF.every(([k]) => conf[k])) return setError('Debe marcar todas las declaraciones.')
    if (!terminos) return setError('Debe aceptar los Términos y Condiciones.')
    if (!calc) return
    setCargando(true)
    const r = await llamar({ accion: 'iniciar', patente: calc.patente, precio: calc.precio, version: calc.version, tasacion: calc.tasacion, km, pagador: rol, servicios: !!extra,
      email: email.trim(), telefono: tel.trim(), confirmaciones: { ...conf, acepta_terminos: true } })
    if (!r.ok) { setCargando(false); return setError(msg(r.error)) }
    try { localStorage.setItem('tr_ultimo', r.token) } catch { /* sin almacenamiento */ }
    const p = await llamarPago({ accion: 'crear', t: r.token, tipo: 'servicio' })
    if (p.ok && p.url) { location.href = p.url; return }
    setCargando(false)
    location.href = `/transferir/seguimiento/?t=${encodeURIComponent(r.token)}&pago=error`
  }

  const v = calc?.veh
  return (
    <Marco titulo="Solicitar transferencia | SharkAutos" noindex>
      <main className="wrap">
        <div className="card">
          <ol className="pasos" aria-label={`Paso ${paso} de ${PASOS.length}`}>
            {PASOS.map((n, i) => <li key={n} className={i + 1 < paso ? 'hecho' : i + 1 === paso ? 'on' : ''}><b>{i + 1 < paso ? '✓' : i + 1}</b><span>{n}</span></li>)}
          </ol>

          {paso === 1 && (
            <>
              <h1>Confirme su vehículo y calcule el costo</h1>
              <Calculadora inicial={patenteIni} onCambio={(c) => { setCalc(c); if (!c && !patenteIni) setEsMio(null) }} />
              {calc && v && (
                <div className="confirma">
                  <p><b>¿Es este su vehículo?</b> {v.marca} {v.modelo} {v.anio} · patente {calc.patente}</p>
                  <div className="acc">
                    <button type="button" className={'btn-s' + (esMio === false ? ' sel' : '')} onClick={() => { setEsMio(false); setError('Revise la patente y búsquela de nuevo.') }}>No, es otro</button>
                    <button type="button" className={'btn' + (esMio === true ? ' sel' : '')} onClick={() => { setEsMio(true); setError('') }}>Sí, es mi vehículo</button>
                  </div>
                </div>
              )}
              {calc && (<><label htmlFor="km">Kilometraje actual (opcional)</label><input id="km" inputMode="numeric" value={km} onChange={(e) => setKm(e.target.value.replace(/\D/g, ''))} /></>)}
            </>
          )}

          {paso === 2 && (
            <>
              <h2>Sus datos de contacto</h2>
              <p>Solo necesitamos esto para empezar. Los datos del vendedor y del comprador los completa <b>después de pagar</b>, en el seguimiento de su trámite.</p>
              <div className="seg" role="group" aria-label="Su rol">
                <button type="button" className={rol === 'vendedor' ? 'on' : ''} onClick={() => setRol('vendedor')}>Soy el vendedor</button>
                <button type="button" className={rol === 'comprador' ? 'on' : ''} onClick={() => setRol('comprador')}>Soy el comprador</button>
              </div>
              <label htmlFor="w-e">Correo</label>
              <input id="w-e" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <label htmlFor="w-t">Celular</label>
              <input id="w-t" type="tel" autoComplete="tel" placeholder="+56 9 …" value={tel} onChange={(e) => setTel(e.target.value)} />
            </>
          )}

          {paso === 3 && (
            <>
              <h2>Servicios recomendados</h2>
              <div className={'servicio' + (extra ? ' on' : '')}>
                <div>
                  <h3>Informe completo del vehículo</h3>
                  <p>Historial del auto por patente: dueños anteriores, kilometraje, multas, remates y más, para que el comprador decida con información.</p>
                </div>
                <div className="precio">{pesos(SP)}</div>
              </div>
              <div className="acc">
                <button type="button" className={'btn-s' + (extra === false ? ' sel' : '')} onClick={() => setExtra(false)}>No gracias</button>
                <button type="button" className={'btn' + (extra === true ? ' sel' : '')} onClick={() => setExtra(true)}>Sí lo quiero</button>
              </div>
            </>
          )}

          {paso === 4 && dg && (
            <>
              <h2>Forma de pago</h2>
              <p>Pagará en <b>dos momentos</b>, ambos con Flow (Webpay, tarjetas de crédito y débito, o transferencia):</p>
              <ol className="dos-pagos">
                <li><b>Pago 1 — ahora:</b> servicio SharkAutos {extra ? '+ informe completo ' : ''}= <b>{pesos(pago1)}</b></li>
                <li><b>Pago 2 — cuando complete los datos:</b> impuesto y arancel del Registro Civil = <b>{pesos(pago2)}</b></li>
              </ol>
              <Desglose dg={dg} servicios={sTot} />
              <div className="aviso">Después del Pago 1 usted completa los datos de ambas partes. Con ellos preparamos el contrato y se habilita el Pago 2; recién entonces se firma.</div>
            </>
          )}

          {paso === 5 && dg && calc && (
            <>
              <h2>Revise y pague</h2>
              <table className="rs"><tbody>
                <tr><td>Vehículo</td><td>{v?.marca} {v?.modelo} {v?.anio} · {calc.patente}</td></tr>
                <tr><td>Precio de venta</td><td>{pesos(calc.precio)}</td></tr>
                <tr><td>Usted es</td><td>{rol === 'vendedor' ? 'Vendedor' : 'Comprador'} · {email}</td></tr>
                <tr><td>Paga ahora</td><td>{pesos(pago1)}</td></tr>
                <tr><td>Pagará después</td><td>{pesos(pago2)}</td></tr>
              </tbody></table>
              <h3>Declaraciones</h3>
              {CONF.map(([k, t]) => <label className="ck" key={k}><input type="checkbox" checked={!!conf[k]} onChange={(e) => setConf({ ...conf, [k]: e.target.checked })} /><span>{t}</span></label>)}
              <label className="ck"><input type="checkbox" checked={terminos} onChange={(e) => setTerminos(e.target.checked)} /><span>Leí y acepto los <a href="/transferir/terminos/" target="_blank" rel="noopener">Términos y Condiciones</a> del servicio de transferencia.</span></label>
            </>
          )}

          {error && <div className="err" role="alert">{error}</div>}
          <div className="acc">
            {paso > 1 ? <button type="button" className="btn-s" onClick={() => setPaso(paso - 1)} disabled={cargando}>Atrás</button> : <a className="btn-s" href="/transferir/">Volver</a>}
            {paso < 5
              ? (paso === 3 && extra === null) ? <span /> : <button type="button" className="btn" onClick={siguiente}>Continuar</button>
              : <button type="button" className="btn grande" onClick={solicitar} disabled={cargando}>{cargando ? 'Creando solicitud…' : `Pagar ${pesos(pago1)}`}</button>}
          </div>
        </div>
      </main>
    </Marco>
  )
}
