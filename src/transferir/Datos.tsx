import { useState } from 'react'
import { llamar, msg } from './api'
import { REGIONES, NOMBRES_REGION, comunasDe } from './comunas'
import { formatoRut, limpiarRut, rutOk, emailOk, telOk, requiereConyuge } from './validar'

const dir0 = () => ({ region: '', comuna: '', calle: '', numero: '', depto: '' })
const contacto0 = () => ({ nombre: '', rut: '', email: '', telefono: '' })
const parte = (email = '', telefono = '') => ({ tipo: 'persona', nombre: '', rut: '', email, telefono, direccion: dir0(), estado_civil: '', regimen: '', conyuge: contacto0(), representante: contacto0() })

function Campo({ l, v, set, tipo = 'text', ph, fmt, id, ac }: { l: string; v: string; set: (v: string) => void; tipo?: string; ph?: string; fmt?: (v: string) => string; id: string; ac?: string }) {
  return (<div><label htmlFor={id}>{l}</label><input id={id} type={tipo} value={v} placeholder={ph} maxLength={160} autoComplete={ac} onChange={(e) => set(fmt ? fmt(e.target.value) : e.target.value)} /></div>)
}

function Direccion({ d, set, id }: { d: any; set: (d: any) => void; id: string }) {
  const up = (k: string) => (v: string) => set({ ...d, [k]: v })
  return (
    <fieldset>
      <legend>Domicilio</legend>
      <div className="aviso">Escríbalo con cuidado: el Registro Civil envía el <b>padrón</b> a esta dirección.</div>
      <div className="g">
        <div>
          <label htmlFor={`${id}-rg`}>Región</label>
          <select id={`${id}-rg`} value={d.region} onChange={(e) => set({ ...d, region: e.target.value, comuna: '' })}>
            <option value="">Elija…</option>
            {NOMBRES_REGION.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-cm`}>Comuna</label>
          <select id={`${id}-cm`} value={d.comuna} disabled={!d.region} onChange={(e) => up('comuna')(e.target.value)}>
            <option value="">{d.region ? 'Elija…' : 'Primero la región'}</option>
            {comunasDe(d.region).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <Campo id={`${id}-ca`} l="Calle" v={d.calle} set={up('calle')} ac="address-line1" />
        <Campo id={`${id}-nu`} l="Número" v={d.numero} set={up('numero')} />
      </div>
      <Campo id={`${id}-de`} l="Depto., casa u oficina (opcional)" v={d.depto} set={up('depto')} />
    </fieldset>
  )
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
        <Campo id={`${i}-n`} l={emp ? 'Razón social' : 'Nombre completo'} v={p.nombre} set={up('nombre')} ac="name" />
        <Campo id={`${i}-r`} l={emp ? 'RUT de la empresa' : 'RUT'} v={p.rut} set={up('rut')} fmt={formatoRut} ph="12.345.678-5" />
        <Campo id={`${i}-e`} l="Correo" v={p.email} set={up('email')} tipo="email" />
        <Campo id={`${i}-t`} l="Celular" v={p.telefono} set={up('telefono')} tipo="tel" ph="+56 9 …" />
      </div>
      <Direccion d={p.direccion} set={(d) => set({ ...p, direccion: d })} id={i + 'd'} />
      {emp ? (
        <>
          <div className="aviso"><b>Antecedentes de la empresa.</b> Después le pediremos el <b>E-RUT</b> y los <b>estatutos vigentes</b> (PDF). Firma el representante legal.</div>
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

const contactoOk = (c: any) => c.nombre.trim() && rutOk(c.rut) && emailOk(c.email) && telOk(c.telefono)
function errPersona(p: any, rol: string, etq: string) {
  if (!p.nombre.trim()) return `${etq}: falta el nombre.`
  if (!rutOk(p.rut)) return `${etq}: el RUT no es válido.`
  if (!emailOk(p.email)) return `${etq}: el correo no es válido.`
  if (!telOk(p.telefono)) return `${etq}: falta el celular.`
  const d = p.direccion
  if (!d.region || !d.comuna) return `${etq}: elija región y comuna del domicilio.`
  if (d.calle.trim().length < 2 || !d.numero.trim()) return `${etq}: falta la calle y el número del domicilio.`
  if (p.tipo === 'empresa') return contactoOk(p.representante) ? '' : `${etq}: revise los datos del representante legal.`
  if (!p.estado_civil) return `${etq}: indique el estado civil.`
  if (rol === 'vendedor' && p.estado_civil === 'casado' && !p.regimen) return `${etq}: indique el régimen matrimonial.`
  if (rol === 'vendedor' && requiereConyuge(p.estado_civil, p.regimen) && !contactoOk(p.conyuge)) return 'Revise los datos del cónyuge o conviviente.'
  return ''
}
// El servidor espera el RUT sin puntos y con guion (12345678-5).
const rn = (r: string) => { const c = limpiarRut(r); return c.slice(0, -1) + '-' + c.slice(-1) }
const partesApi = (p: any) => (p.tipo === 'empresa'
  ? { tipo: 'empresa', razon_social: p.nombre, nombre: p.nombre, rut: rn(p.rut), email: p.email, telefono: p.telefono, direccion: p.direccion, representante: { ...p.representante, rut: rn(p.representante.rut) } }
  : { tipo: 'persona', nombre: p.nombre, rut: rn(p.rut), email: p.email, telefono: p.telefono, direccion: p.direccion, estado_civil: p.estado_civil, regimen: p.regimen, conyuge: { ...p.conyuge, rut: rn(p.conyuge.rut) } })

// Formulario que se muestra en el seguimiento después del Pago 1: datos del vendedor y del comprador.
export default function Datos({ token, rolInicial, email, telefono, onListo }: { token: string; rolInicial: string; email: string; telefono: string; onListo: () => void }) {
  const soyV = rolInicial === 'vendedor'
  const [vend, setVend] = useState(parte(soyV ? email : '', soyV ? telefono : ''))
  const [comp, setComp] = useState(parte(!soyV ? email : '', !soyV ? telefono : ''))
  const [paso, setPaso] = useState(soyV ? 1 : 2) // se parte por los datos de quien inicia
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const orden = soyV ? [1, 2] : [2, 1]
  const actual = paso
  const esUltimo = actual === orden[1]

  const seguir = async () => {
    setError('')
    const e = actual === 1 ? errPersona(vend, 'vendedor', 'Vendedor') : errPersona(comp, 'comprador', 'Comprador')
    if (e) return setError(e)
    if (!esUltimo) { setPaso(orden[1]); window.scrollTo(0, 0); return }
    if (limpiarRut(vend.rut) === limpiarRut(comp.rut)) return setError('Vendedor y comprador no pueden tener el mismo RUT.')
    setCargando(true)
    const r = await llamar({ accion: 'completar', t: token, vendedor: partesApi(vend), comprador: partesApi(comp) })
    setCargando(false)
    if (!r.ok) return setError(msg(r.error))
    onListo()
  }

  return (
    <div className="datos">
      <h3>Complete los datos del contrato</h3>
      <p className="peq">Paso {orden.indexOf(actual) + 1} de 2 · Ingrese los datos de <b>ambas partes</b>: con ellos se genera el contrato. Revíselos con cuidado: un dato errado puede hacer que el Registro Civil rechace la transferencia.</p>
      <h4>{actual === 1 ? 'Vendedor' : 'Comprador'}</h4>
      {actual === 1 ? <Persona p={vend} set={setVend} rol="vendedor" /> : <Persona p={comp} set={setComp} rol="comprador" />}
      {error && <div className="err" role="alert">{error}</div>}
      <div className="acc">
        {esUltimo ? <button type="button" className="btn-s" onClick={() => setPaso(orden[0])} disabled={cargando}>Atrás</button> : <span />}
        <button type="button" className="btn" onClick={seguir} disabled={cargando}>{cargando ? 'Guardando…' : esUltimo ? 'Guardar datos' : 'Continuar'}</button>
      </div>
    </div>
  )
}
// Evita que el bundler descarte los datos si no se usan en otra parte.
export { REGIONES }
