import { useEffect, useState } from 'react'
import { llamar, msg } from './api'
import { pesos, patenteError } from './validar'

export type Calculo = { patente: string; veh: any; version: string; tasacion: number; precio: string; dg: any }
export const redondo = (n: number | string) => Math.round(Number(n))

export function Desglose({ dg, servicios = 0 }: { dg: any; servicios?: number }) {
  const imp = redondo(dg.impuesto), p1 = Number(dg.servicio) + servicios, p2 = imp + Number(dg.arancel_rc) + Number(dg.notaria || 0)
  return (
    <table className="rs">
      <tbody>
        <tr className="g"><td colSpan={2}>Pago 1 · Servicio SharkAutos</td></tr>
        <tr><td>Servicio de transferencia (revisión y trámite)</td><td>{pesos(dg.servicio)}</td></tr>
        {servicios > 0 && <tr><td>Informe completo del vehículo</td><td>{pesos(servicios)}</td></tr>}
        <tr className="sub"><td>Subtotal pago 1</td><td>{pesos(p1)}</td></tr>
        <tr className="g"><td colSpan={2}>Pago 2 · Impuesto y Registro Civil</td></tr>
        <tr><td>Impuesto 1,5 % sobre {pesos(dg.base)} ({dg.base_origen === 'tasacion_sii' ? 'tasación fiscal SII' : 'precio de venta'})</td><td>{pesos(imp)}</td></tr>
        <tr><td>Arancel Registro Civil</td><td>{pesos(dg.arancel_rc)}</td></tr>
        {dg.notaria != null && <tr><td>Notaría</td><td>{pesos(dg.notaria)}</td></tr>}
        <tr className="sub"><td>Subtotal pago 2</td><td>{pesos(p2)}</td></tr>
        <tr className="t"><td>Total del trámite</td><td>{pesos(p1 + p2)}</td></tr>
      </tbody>
    </table>
  )
}

// Calculadora de costos (landing y paso 1 del asistente).
export default function Calculadora({ inicial, onCambio, compacta }: { inicial?: string; onCambio?: (c: Calculo | null) => void; compacta?: boolean }) {
  const [patente, setPatente] = useState(inicial || '')
  const [veh, setVeh] = useState<any>(null)
  const [version, setVersion] = useState('') // «nombre::tasación»: una misma versión puede repetirse con tasaciones distintas
  const [precio, setPrecio] = useState('')
  const [dg, setDg] = useState<any>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const avisar = (c: Calculo | null) => onCambio?.(c)

  const consultar = async () => {
    const pe = patenteError(patente); if (pe) { setError(pe); setVeh(null); return }
    setError(''); setCargando(true); setDg(null); avisar(null)
    const r = await llamar({ accion: 'consultar', patente })
    setCargando(false)
    if (r.error) return setError(msg(r.error))
    setVeh(r.vehiculo); setVersion(r.requiere_version ? '' : r.vehiculo.versiones[0] ? r.vehiculo.versiones[0].version + '::' + r.vehiculo.versiones[0].tasacion : '')
  }
  const calcular = async () => {
    setError(''); setCargando(true)
    const r = await llamar({ accion: 'calcular', patente, precio, quien_paga: 'comprador', version: version.split('::')[0], tasacion: version.split('::')[1] })
    setCargando(false)
    if (r.error) return setError(msg(r.error))
    setDg(r.desglose); avisar({ patente, veh, version: version.split('::')[0], tasacion: Number(version.split('::')[1] || 0), precio, dg: r.desglose })
  }
  useEffect(() => { if (inicial && inicial.length >= 5) void consultar() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const limpiar = () => { setDg(null); avisar(null) }

  return (
    <div className={'calc' + (compacta ? ' compacta' : '')}>
      <label htmlFor="calc-pat">Patente del vehículo</label>
      <div className="fila">
        <input id="calc-pat" value={patente} maxLength={8} placeholder="ABCD12" autoComplete="off"
          onChange={(e) => { setPatente(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')); setVeh(null); limpiar() }} />
        <button type="button" className="btn-s" onClick={consultar} disabled={cargando || patente.length < 5}>Buscar vehículo</button>
      </div>
      {veh && (
        <>
          <div className="aviso ok"><b>{veh.marca} {veh.modelo}</b> · {veh.anio} · {patente}</div>
          {veh.versiones.length > 1 && (
            <>
              <label htmlFor="calc-ver">Versión (define la tasación fiscal del SII)</label>
              <select id="calc-ver" value={version} onChange={(e) => { setVersion(e.target.value); limpiar() }}>
                <option value="">Elija…</option>
                {veh.versiones.map((v: any) => <option key={v.version + v.tasacion} value={v.version + '::' + v.tasacion}>{v.version} — tasación {pesos(v.tasacion)}</option>)}
              </select>
            </>
          )}
          <label htmlFor="calc-pre">Precio de venta ($)</label>
          <input id="calc-pre" inputMode="numeric" value={precio ? Number(precio).toLocaleString('es-CL') : ''} placeholder="Ej: 6.000.000"
            onChange={(e) => { setPrecio(e.target.value.replace(/\D/g, '')); limpiar() }} />
          <button type="button" className="btn" style={{ marginTop: 12 }} onClick={calcular} disabled={cargando || !precio || (veh.versiones.length > 1 && !version)}>
            {cargando ? 'Calculando…' : 'Calcular costo exacto'}
          </button>
        </>
      )}
      {error && <div className="err" role="alert">{error}</div>}
      {dg && !compacta && <Desglose dg={dg} />}
    </div>
  )
}
