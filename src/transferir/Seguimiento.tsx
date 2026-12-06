import { useCallback, useEffect, useState } from 'react'
import Marco from './Marco'
import { estado as leerEstado, llamarPago, msg, SOPORTE } from './api'
import { pesos } from './validar'
import { redondo } from './Calculadora'
import Datos from './Datos'

// Orden definitivo: primero se paga el servicio, se revisa, se paga impuesto y arancel, y después se firma.
const ETAPAS: [string, string][] = [
  ['iniciada', 'Solicitud recibida'], ['revision', 'Servicio pagado: complete los datos y pague impuesto y arancel'], ['pagada', 'Pagos completos'],
  ['esperando_firmas', 'Firma electrónica ante notario'], ['firmada', 'Contrato firmado'], ['en_registro_civil', 'En el Registro Civil'], ['completada', 'Transferencia lista'],
]
const ROL: Record<string, string> = { vendedor: 'Vendedor', comprador: 'Comprador', conyuge_vendedor: 'Cónyuge / conviviente del vendedor', representante_vendedor: 'Representante del vendedor', representante_comprador: 'Representante del comprador' }
const FIRMA: Record<string, string> = { pendiente: 'Pendiente', enviada: 'Enlace enviado', firmada: 'Firmó', rechazada: 'Rechazó', expirada: 'Expirada' }

function extraerToken(s: string) {
  const m = /([a-f0-9]{32,64})/i.exec(s)
  return m ? m[1].toLowerCase() : ''
}

export default function Seguimiento() {
  const params = new URLSearchParams(location.search)
  const inicial = params.get('t') || ''
  const retorno = params.get('pago') || ''
  const [t, setT] = useState(/^[a-f0-9]{32,64}$/.test(inicial) ? inicial : '')
  const [pegado, setPegado] = useState('')
  const [d, setD] = useState<any>(null)
  const [err, setErr] = useState('')
  const [ocupado, setOcupado] = useState('')

  const cargar = useCallback(async (verificar: boolean) => {
    if (!t) return
    if (verificar) await llamarPago({ accion: 'verificar', t })
    const j = await leerEstado(t)
    if (j && j.patente) { setD(j); setErr('') } else setErr('No encontramos este trámite. Revise el enlace.')
  }, [t])
  useEffect(() => { void cargar(true) }, [cargar])
  useEffect(() => {   // si Flow aún no avisa, se vuelve a consultar unos segundos
    if (!t || !(retorno === 'pendiente' || retorno === 'ok')) return
    const id = setInterval(() => { void cargar(true) }, 7000)
    const fin = setTimeout(() => clearInterval(id), 60000)
    return () => { clearInterval(id); clearTimeout(fin) }
  }, [t, retorno, cargar])

  const pagar = async (tipo: 'servicio' | 'impuestos') => {
    setOcupado(tipo); setErr('')
    const r = await llamarPago({ accion: 'crear', t, tipo })
    if (r.ok && r.url) { location.href = r.url; return }
    setOcupado(''); setErr(msg(r.error))
  }

  if (!t) {
    const ult = (() => { try { return localStorage.getItem('tr_ultimo') || '' } catch { return '' } })()
    return (
      <Marco titulo="Seguimiento de mi trámite | SharkAutos" noindex>
        <main className="wrap"><div className="card">
          <h1>Seguimiento de mi trámite</h1>
          <p>Abra el enlace de seguimiento que le enviamos por correo, o péguelo aquí:</p>
          <input value={pegado} placeholder="https://sharkautos.cl/transferir/seguimiento/?t=…" onChange={(e) => setPegado(e.target.value)} aria-label="Enlace de seguimiento" />
          {err && <div className="err">{err}</div>}
          <div className="acc"><span /><button type="button" className="btn" onClick={() => { const x = extraerToken(pegado); x ? setT(x) : setErr('No reconocemos ese enlace.') }}>Ver mi trámite</button></div>
          {ult && <p><a href={`/transferir/seguimiento/?t=${ult}`}>Ver mi último trámite en este dispositivo</a></p>}
          <p className="peq">¿No encuentra el correo? Escriba a <a href={`mailto:${SOPORTE}`}>{SOPORTE}</a>.</p>
        </div></main>
      </Marco>
    )
  }
  if (!d) return <Marco titulo="Seguimiento | SharkAutos" noindex><main className="wrap"><div className="card">{err ? <div className="err">{err}</div> : <p>Cargando…</p>}</div></main></Marco>

  const bloq = d.estado === 'bloqueada'
  const i = Math.max(0, ETAPAS.findIndex((e) => e[0] === d.estado))
  const pagos: any[] = d.pagos || []
  const p1 = pagos.find((x) => x.tipo === 'servicio'), p2 = pagos.find((x) => x.tipo === 'impuestos')
  const dg = d.desglose || {}
  const imp = redondo(dg.impuesto || 0) + Number(dg.arancel_rc || 0) + Number(dg.notaria || 0)
  const monto1 = Number(dg.servicio || 0) + Number(d.servicios_total || 0)
  const v = d.vehiculo || {}
  const ok1 = p1?.estado === 'pagado', ok2 = p2?.estado === 'pagado'
  const datosOk = !!d.datos_completos

  return (
    <Marco titulo="Seguimiento de mi trámite | SharkAutos" noindex>
      <main className="wrap">
        <div className="card">
          {d.modo_prueba && <div className="mp">MODO PRUEBA — pagos de prueba, sin envío a firma real</div>}
          {retorno === 'ok' && (ok1 || ok2) && <div className="ok" role="status"><b>¡Pago recibido!</b> Le enviamos un correo con el detalle.</div>}
          {retorno === 'ok' && !(ok1 || ok2) && <div className="aviso" role="status">Estamos confirmando su pago con Flow… esto toma unos segundos.</div>}
          {retorno === 'pendiente' && <div className="aviso" role="status">Su pago aún no se confirma. Si ya pagó, espere unos segundos; si no, puede reintentar abajo.</div>}
          {retorno === 'rechazado' && <div className="err" role="alert">El pago fue rechazado o cancelado. No se realizó ningún cobro. Puede intentarlo de nuevo.</div>}
          {retorno === 'error' && <div className="err" role="alert">Su solicitud quedó creada, pero no pudimos abrir el pago. Presione «Pagar» para reintentar.</div>}
          <h1>Su trámite · {d.patente}</h1>
          {v.marca && <p className="peq">{v.marca} {v.modelo} {v.anio}</p>}
          {bloq && <div className="err">{d.bloqueo_motivo || 'El trámite no puede continuar.'} No se realizó ningún cobro adicional.</div>}
          <ol className="etapas">
            {ETAPAS.map((e, j) => (
              <li key={e[0]} className={bloq && j === 1 ? 'bl' : d.estado === 'completada' || j < i ? 'ok2' : j === i ? 'ac' : ''}>
                <b>{j < i || d.estado === 'completada' ? '✓' : j + 1}</b><span>{e[1]}</span>
              </li>
            ))}
          </ol>

          <h3>Pagos</h3>
          <div className="pagos">
            <div className={'pago' + (ok1 ? ' hecho' : '')}>
              <div><b>Pago 1 · Servicio SharkAutos</b><small>{d.servicios_total > 0 ? 'Incluye informe completo' : 'Revisión y trámite'}</small></div>
              <div className="monto">{pesos(ok1 ? p1.nominal : monto1)}</div>
              {ok1 ? <span className="chip ok">Pagado</span> : <button type="button" className="btn" disabled={!!ocupado || bloq} onClick={() => pagar('servicio')}>{ocupado === 'servicio' ? 'Abriendo…' : 'Pagar'}</button>}
            </div>
            <div className={'pago' + (ok2 ? ' hecho' : !ok1 ? ' bloqueado' : '')}>
              <div><b>Pago 2 · Impuesto y Registro Civil</b><small>{!ok1 ? 'Disponible después del pago 1' : !datosOk ? 'Disponible al completar los datos' : 'Impuesto 1,5 % y arancel'}</small></div>
              <div className="monto">{pesos(ok2 ? p2.nominal : imp)}</div>
              {ok2 ? <span className="chip ok">Pagado</span> : <button type="button" className="btn" disabled={!ok1 || !datosOk || !!ocupado || bloq} onClick={() => pagar('impuestos')}>{ocupado === 'impuestos' ? 'Abriendo…' : 'Pagar'}</button>}
            </div>
          </div>
          {ok1 && !datosOk && !bloq && <Datos token={t} rolInicial={d.pagador_rol || 'vendedor'} email={d.pagador_email || ''} telefono={d.telefono || ''} onListo={() => { void cargar(false) }} />}
          {ok1 && datosOk && !ok2 && !bloq && <div className="ok" role="status">Datos recibidos. Ya puede pagar el <b>Pago 2</b> (impuesto y arancel); luego recibirá el enlace para firmar.</div>}
          {ok2 && d.estado === 'pagada' && <div className="ok">Pagos completos. <b>Usted y la otra parte recibirán por correo y WhatsApp el enlace para firmar.</b></div>}
          {err && <div className="err" role="alert">{err}</div>}

          {d.partes?.length > 0 && (<><h3>Firmas</h3><table className="rs"><tbody>{d.partes.map((p: any) => <tr key={p.rol}><td>{ROL[p.rol] || p.rol}</td><td>{FIRMA[p.firma] || p.firma}</td></tr>)}</tbody></table></>)}
          {d.documentos?.length > 0 && (<><h3>Documentos de la empresa</h3><table className="rs"><tbody>{d.documentos.map((x: any, k: number) => <tr key={k}><td>{x.tipo === 'erut' ? 'E-RUT' : 'Estatutos vigentes'} ({ROL[x.rol] || x.rol})</td><td>{x.estado}</td></tr>)}</tbody></table></>)}
          <p className="peq">Guarde este enlace: es su acceso al trámite. ¿Dudas? <a href={`mailto:${SOPORTE}`}>{SOPORTE}</a></p>
        </div>
      </main>
    </Marco>
  )
}
