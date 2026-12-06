// En desarrollo (localhost:5173) las llamadas pasan por el proxy de Vite (/fn, /sbrest) para evitar CORS;
// en producción van directo a Supabase (las funciones solo aceptan https://sharkautos.cl).
const SB = 'https://whdkimkojooargvpzcjg.supabase.co'
const DEV = import.meta.env.DEV
export const FN = DEV ? '/fn/' : `${SB}/functions/v1/`
export const REST = DEV ? '/sbrest/' : `${SB}/rest/v1/`
export const KEY = 'sb_publishable_j6e764Oo5um87duDPcWA2g_CkQarsyO' // llave pública (solo puede llamar tr_estado)
export const SOPORTE = 'soporte@sharkazul.com'

async function post(fn: string, cuerpo: Record<string, unknown>) {
  const ctl = new AbortController()
  const to = setTimeout(() => ctl.abort(), 25000)
  try {
    const r = await fetch(FN + fn, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo), signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
    return await r.json()
  } catch { return { error: 'sin_conexion' } } finally { clearTimeout(to) }
}
export const llamar = (c: Record<string, unknown>) => post('transferencia-calculo', c)
export const llamarPago = (c: Record<string, unknown>) => post('transferencia-pago', c)

export async function estado(t: string) {
  try {
    const r = await fetch(`${REST}rpc/tr_estado`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: KEY }, body: JSON.stringify({ p_token: t }), credentials: 'omit', referrerPolicy: 'no-referrer' })
    return await r.json()
  } catch { return null }
}

export const MENSAJES: Record<string, string> = {
  patente_invalida: 'El formato de la patente no es válido. Ej: BBCC12 (actual) o AB1234 (antiguo).', no_encontrada: 'No encontramos datos para esa patente. Revise que esté bien escrita; si el auto es recién inscrito, escríbanos a soporte@sharkazul.com.', precio_invalido: 'Revise el precio.',
  tasacion_no_disponible: 'No pudimos obtener la tasación fiscal de este auto.', version_requerida: 'Elija la versión de su auto.',
  version_invalida: 'La versión elegida no es válida.', servicio_no_disponible: 'El servicio no está disponible por ahora.',
  rut_invalido: 'Hay un RUT inválido.', rut_repetido: 'Vendedor y comprador no pueden tener el mismo RUT.', mismo_rut: 'Vendedor y comprador no pueden tener el mismo RUT.',
  datos_incompletos: 'Faltan datos de una de las partes.', falta_representante: 'Falta el representante legal de la empresa.', falta_estado_civil: 'Indique el estado civil.',
  falta_regimen: 'Indique el régimen matrimonial.', falta_conyuge: 'Faltan los datos del cónyuge o conviviente.', confirmaciones_incompletas: 'Debe aceptar todas las declaraciones.',
  demasiados_intentos: 'Demasiados intentos. Pruebe más tarde.', sin_conexion: 'Sin conexión. Intente de nuevo.', no_se_pudo_iniciar: 'No pudimos crear el trámite.',
  pago_no_disponible: 'El pago no está disponible por ahora. Intente de nuevo en unos minutos.', bloqueada: 'Este trámite está detenido y no admite pagos.',
  ya_pagado: 'Este pago ya fue recibido.', direccion_invalida: 'Revise el domicilio: región, comuna, calle y número son obligatorios.', correo_invalido: 'Revise el correo.', telefono_invalido: 'Revise el celular.', falta_datos: 'Primero complete los datos de las partes.', ya_completado: 'Los datos ya fueron enviados.', no_se_pudo_completar: 'No pudimos guardar los datos. Revise e intente de nuevo.', falta_pago_servicio: 'Primero debe pagar el servicio.', no_existe: 'No encontramos este trámite.',
}
export const msg = (e: string) => MENSAJES[e] || 'Ocurrió un problema. Intente de nuevo.'
