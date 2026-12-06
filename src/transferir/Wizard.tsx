import { useEffect, useMemo, useState } from 'react'
import Marco from './Marco'
import Calculadora, { Desglose, redondo, type Calculo } from './Calculadora'
import { llamar, llamarPago, msg } from './api'
import { formatoRut, limpiarRut, rutOk, emailOk, telOk, pesos, requiereConyuge } from './validar'

const parte = (email = '') => ({ tipo: 'persona', nombre: '', rut: '', email, telefono: '', domicilio: '', estado_civil: '', regimen: '', conyuge: { nombre: '', rut: '', email: '', telefono: '' }, representante: { nombre: '', rut: '', email: '', telefono: '' } })
const CONF: [string, string][] = [
  ['cedula_vigente', 'Ambas partes tenemos cédula de identidad vigente.'],
  ['clave_unica', 'Ambas partes podemos firmar con Clave Única o reconocimiento facial.'],
  ['no_conyuges', 'Comprador y vendedor no somos cónyuges ni convivientes civiles entre sí.'],
  ['sin_deuda_alimentos', 'Ninguna de las partes figura en el Registro Nacional de Deudores de Pensiones de Alimentos.'],
  ['datos_veraces', 'Los datos entregados son verdaderos.'],
]
const PASOS = ['Vehículo y costo', 'Vendedor', 'Comprador', 'Servicios', 'Forma de pago', 'Revisar y solicitar']

function Campo({ l, v, set, tipo = 'text', ph, fmt, id }: { l: string; v: string; set: (v: string) => void; tipo?: string; ph?: string; fmt?: (v: string) => string; id: string }) {
  return (<div><label htmlFor={id}>{l}</label><input id={id} type={tipo} value={v} placeholder={ph} maxLength={160} onChange={(e) => set(fmt ? fmt(e.target.value) : e.target.value)} /></div>)
}

function Persona({ p, set, rol }: { p: any; set: (p: any) => void; rol: string }) {
  const up = (k: string) => (v: string) => set({ ...p, [k]: v })
  const sub = (o: string) => (k: string) => (v: string) => set({ ...p, [o]: { ...p[o], [k]: v } })
  const emp = p.tipo === 'empresa'
  const cony = rol === 'vendedor' && !emp && requiereConyuge(p.estado_civil, p.regimen)
  const i = rol[0]
  return (
    <>
      <div className="seg" role="group" aria-label="Tipo de parte">
        <button type="button" className={!emp ? 'on' : ''} onClick={() => up('tipo')('persona')}>Persona</button>
        <button type="button" className={emp ? 'on' : ''} onClick={() => up('tipo')('empresa')}>Empresa</button>
      </div>
      <div className="g">
        <Campo id={`${i}-n`} l={emp ? 'Razón social' : 'Nombre completo'} v={p.nombre} set={up('nombre')} />
        <Campo id={`${i}-r`} l={emp ? 'RUT de la empresa' : 'RUT'} v={p.rut} set={up('rut')} fmt={formatoRut} ph="12.345.678-5" />
        <Campo id={`${i}-e`} l="Correo" v={p.email} set={up('email')} tipo="email" />
        <Campo id={`${i}-t`} l="Celular" v={p.telefono} set={up('telefono')} tipo="tel" ph="+56 9 …" />
      </div>
      <Campo id={`${i}-d`} l="Domicilio" v={p.domicilio} set={up('domicilio')} />
      {emp ? (
        <>
          <div className="aviso"><b>Antecedentes de la empresa.</b> Después del pago le pediremos el <b>E-RUT</b> y los <b>estatutos vigentes</b> (PDF). Firma el representante legal.</div>
          <fieldset><legend>Representante legal</legend>
            <div className="g">
              <Campo id={`${i}-rn`} l="Nombre" v={p.representante.nombre} set={sub('representante')('nombre')} />
              <Campo id={`${i}-rr`} l="RUT" v={p.representante.rut} set={sub('representante')('rut')} fmt={formatoRut} />
              <Campo id={`${i}-re`} l="Correo" v={p.representante.email} set={sub('representante')('email')} tipo="email" />
              <Campo id={`${i}-rt`} l="Celular" v={p.representante.telefono} set={sub('representante')('telefono')} tipo="tel" />
            </div></fieldset>
        </>
      ) : (
        <>
          <label htmlFor={`${i}-ec`}>Estado civil</label>
          <select id={`${i}-ec`} value={p.estado_civil} onChange={(e) => set({ ...p, estado_civil: e.target.value, regimen: '' })}>
            <option value="">Elija…</option><option value="soltero">Soltero/a</option><option value="casado">Casado/a</option><option value="conviviente_civil">Conviviente civil</option><option value="divorciado">Divorciado/a</option><option value="viudo">Viudo/a</option>
          </select>
          {p.estado_civil === 'casado' && rol === 'vendedor' && (
            <>
              <label htmlFor={`${i}-rg`}>Régimen matrimonial</label>
              <select id={`${i}-rg`} value={p.regimen} onChange={(e) => up('regimen')(e.target.value)}><option value="">Elija…</option><option value="sociedad_conyugal">Sociedad conyugal</option><option value="separacion_bienes">Separación de bienes</option><option value="participacion_gananciales">Participación en los gananciales</option></select>
            </>
          )}
          {cony && (
            <fieldset><legend>{p.estado_civil === 'conviviente_civil' ? 'Conviviente civil (también firma)' : 'Cónyuge (también firma)'}</legend>
              <div className="aviso">Por su estado civil, la otra persona debe firmar el contrato. Le enviaremos el enlace de firma.</div>
              <div className="g">
                <Campo id={`${i}-cn`} l="Nombre" v={p.conyuge.nombre} set={sub('conyuge')('nombre')} />
                <Campo id={`${i}-cr`} l="RUT" v={p.conyuge.rut} set={sub('conyuge')('rut')} fmt={formatoRut} />
                <Campo id={`${i}-ce`} l="Correo" v={p.conyuge.email} set={sub('conyuge')('email')} tipo="email" />
                <Campo id={`${i}-ct`} l="Celular" v={p.conyuge.telefono} set={sub('conyuge')('telefono')} tipo="tel" />
              </div></fieldset>
          )}
        </>
      )}
    </>
  )
}

function errPersona(p: any, rol: string, etq: string) {
  if (!p.nombre.trim()) return `${etq}: falta el nombre.`
  if (!rutOk(p.rut)) return `${etq}: el RUT no es válido.`
  if (!emailOk(p.email)) return `${etq}: el correo no es válido.`
  if (!telOk(p.telefono)) return `${etq}: falta el celular.`
  if (p.domicilio.trim().length < 6) return `${etq}: falta el domicilio.`
  if (p.tipo === 'empresa') {
    const r = p.representante
    if (!r.nombre.trim() || !rutOk(r.rut) || !emailOk(r.email) || !telOk(r.telefono)) return `${etq}: revise los datos del representante legal.`
    return ''
  }
  if (!p.estado_civil) return `${etq}: indique el estado civil.`
  if (rol === 'vendedor' && p.estado_civil === 'casado' && !p.regimen) return `${etq}: indique el régimen matrimonial.`
  if (rol === 'vendedor' && requiereConyuge(p.estado_civil, p.regimen)) {
    const c = p.conyuge
    if (!c.nombre.trim() || !rutOk(c.rut) || !emailOk(c.email) || !telOk(c.telefono)) return 'Revise los datos del cónyuge o conviviente.'
  }
  return ''
}
// El servidor espera el RUT sin puntos y con guion (12345678-5).
const rn = (r: string) => { const c = limpiarRut(r); return c.slice(0, -1) + '-' + c.slice(-1) }
const partesApi = (p: any) => (p.tipo === 'empresa'
  ? { tipo: 'empresa', razon_social: p.nombre, nombre: p.nombre, rut: rn(p.rut), email: p.email, telefono: p.telefono, domicilio: p.domicilio, representante: { ...p.representante, rut: rn(p.representante.rut) } }
  : { tipo: 'persona', nombre: p.nombre, rut: rn(p.rut), email: p.email, telefono: p.telefono, domicilio: p.domicilio, estado_civil: p.estado_civil, regimen: p.regimen, conyuge: { ...p.conyuge, rut: rn(p.conyuge.rut) } })

export default function Wizard() {
  const q = useMemo(() => new URLSearchParams(location.search), [])
  const rol: 'vendedor' | 'comprador' = q.get('r') === 'comprador' ? 'comprador' : 'vendedor'
  const patenteIni = (q.get('p') || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  const emailIni = q.get('e') || ''
  const [paso, setPaso] = useState(1)
  const [calc, setCalc] = useState<Calculo | null>(null)
  const [km, setKm] = useState('')
  const [vend, setVend] = useState(parte(rol === 'vendedor' ? emailIni : ''))
  const [comp, setComp] = useState(parte(rol === 'comprador' ? emailIni : ''))
  const [extra, setExtra] = useState<boolean | null>(null)
  const [conf, setConf] = useState<Record<string, boolean>>({})
  const [terminos, setTerminos] = useState(false)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  useEffect(() => { window.scrollTo(0, 0) }, [paso])
  const SP = Number(calc?.dg?.servicios_precio || 5900)
  const sTot = extra ? SP : 0

  const siguiente = () => {
    setError('')
    if (paso === 1 && !calc) return setError('Primero busque el vehículo e ingrese el precio para calcular el costo.')
    if (paso === 2) { const e = errPersona(vend, 'vendedor', 'Vendedor'); if (e) return setError(e) }
    if (paso === 3) { const e = errPersona(comp, 'comprador', 'Comprador'); if (e) return setError(e) }
    if (paso === 4 && extra === null) return setError('Elija «Sí lo quiero» o «No gracias».')
    setPaso(paso + 1)
  }

  const solicitar = async () => {
    setError('')
    if (!CONF.every(([k]) => conf[k])) return setError('Debe marcar todas las declaraciones.')
    if (!terminos) return setError('Debe aceptar los Términos y Condiciones.')
    if (!calc) return
    setCargando(true)
    const r = await llamar({ accion: 'iniciar', patente: calc.patente, precio: calc.precio, version: calc.version, tasacion: calc.tasacion, km, pagador: rol, servicios: !!extra,
      confirmaciones: { ...conf, acepta_terminos: true }, vendedor: partesApi(vend), comprador: partesApi(comp) })
    if (!r.ok) { setCargando(false); return setError(msg(r.error)) }
    try { localStorage.setItem('tr_ultimo', r.token) } catch { /* sin almacenamiento */ }
    const p = await llamarPago({ accion: 'crear', t: r.token, tipo: 'servicio' })
    if (p.ok && p.url) { location.href = p.url; return }
    setCargando(false)
    location.href = `/transferir/seguimiento/?t=${encodeURIComponent(r.token)}&pago=error`
  }

  const dg = calc?.dg
  return (
    <Marco titulo="Solicitar transferencia | SharkAutos" noindex>
      <main className="wrap">
        <div className="card">
          <ol className="pasos" aria-label={`Paso ${paso} de ${PASOS.length}`}>
            {PASOS.map((n, i) => <li key={n} className={i + 1 < paso ? 'hecho' : i + 1 === paso ? 'on' : ''}><b>{i + 1 < paso ? '✓' : i + 1}</b><span>{n}</span></li>)}
          </ol>

          {paso === 1 && (
            <>
              <h1>Verifique su vehículo y calcule el costo</h1>
              <Calculadora inicial={patenteIni} onCambio={setCalc} />
              {calc && (<><label htmlFor="km">Kilometraje actual (opcional)</label><input id="km" inputMode="numeric" value={km} onChange={(e) => setKm(e.target.value.replace(/\D/g, ''))} /></>)}
            </>
          )}
          {paso === 2 && (<><h2>Datos del vendedor</h2><Persona p={vend} set={setVend} rol="vendedor" /></>)}
          {paso === 3 && (<><h2>Datos del comprador</h2><Persona p={comp} set={setComp} rol="comprador" /></>)}
          {paso === 4 && (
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
          {paso === 5 && dg && (
            <>
              <h2>Forma de pago</h2>
              <p>Pagará en <b>dos momentos</b>, ambos con Flow (Webpay, tarjetas de crédito y débito, o transferencia):</p>
              <ol className="dos-pagos">
                <li><b>Pago 1 — ahora:</b> servicio SharkAutos {extra ? '+ informe completo ' : ''}= <b>{pesos(Number(dg.servicio) + sTot)}</b></li>
                <li><b>Pago 2 — después de la revisión:</b> impuesto y arancel Registro Civil = <b>{pesos(redondo(dg.impuesto) + Number(dg.arancel_rc) + Number(dg.notaria || 0))}</b></li>
              </ol>
              <Desglose dg={dg} servicios={sTot} />
              <div className="aviso">El segundo pago se hace desde el seguimiento de su trámite, cuando el vehículo y las partes estén revisados.</div>
            </>
          )}
          {paso === 6 && dg && calc && (
            <>
              <h2>Revise y solicite</h2>
              <table className="rs"><tbody>
                <tr><td>Vehículo</td><td>{calc.veh?.marca} {calc.veh?.modelo} {calc.veh?.anio} · {calc.patente}</td></tr>
                <tr><td>Precio de venta</td><td>{pesos(calc.precio)}</td></tr>
                <tr><td>Vendedor</td><td>{vend.nombre}</td></tr>
                <tr><td>Comprador</td><td>{comp.nombre}</td></tr>
                <tr><td>Paga ahora</td><td>{pesos(Number(dg.servicio) + sTot)}</td></tr>
                <tr><td>Pagará después</td><td>{pesos(redondo(dg.impuesto) + Number(dg.arancel_rc) + Number(dg.notaria || 0))}</td></tr>
              </tbody></table>
              <h3>Declaraciones</h3>
              {CONF.map(([k, t]) => <label className="ck" key={k}><input type="checkbox" checked={!!conf[k]} onChange={(e) => setConf({ ...conf, [k]: e.target.checked })} /><span>{t}</span></label>)}
              <label className="ck"><input type="checkbox" checked={terminos} onChange={(e) => setTerminos(e.target.checked)} /><span>Leí y acepto los <a href="/transferir/terminos/" target="_blank" rel="noopener">Términos y Condiciones</a> del servicio de transferencia.</span></label>
            </>
          )}

          {error && <div className="err" role="alert">{error}</div>}
          <div className="acc">
            {paso > 1 ? <button type="button" className="btn-s" onClick={() => setPaso(paso - 1)} disabled={cargando}>Atrás</button> : <a className="btn-s" href="/transferir/">Volver</a>}
            {paso < 6
              ? paso === 4 ? null : <button type="button" className="btn" onClick={siguiente}>Continuar</button>
              : <button type="button" className="btn grande" onClick={solicitar} disabled={cargando}>{cargando ? 'Creando solicitud…' : `Solicitar y pagar ${pesos(Number(dg?.servicio || 0) + sTot)}`}</button>}
            {paso === 4 && extra !== null && <button type="button" className="btn" onClick={siguiente}>Continuar</button>}
          </div>
        </div>
      </main>
    </Marco>
  )
}
