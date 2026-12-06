import { useState } from 'react'
import faq from './faq.json'

export function Antifraude() {
  return (
    <section id="antifraude" className="sec-bloque">
      <div className="w">
        <h2>Antifraude: cómo cuidamos su transferencia</h2>
        <p className="lead">Comprar o vender un auto usado es una de las operaciones donde más estafas hay. Así reducimos el riesgo.</p>
        <div className="tarjetas">
          <article><h3>🔎 Revisamos antes de cobrar el impuesto</h3><p>Verificamos el vehículo y los datos de ambas partes antes de que usted pague el impuesto y el arancel.</p></article>
          <article><h3>🪪 Identidad verificada al firmar</h3><p>Cada parte firma con Clave Única o reconocimiento facial. Un notario autoriza el contrato.</p></article>
          <article><h3>⚖️ Deudores de alimentos</h3><p>Si alguna de las partes figura en el Registro Nacional de Deudores de Pensiones de Alimentos, el trámite se detiene.</p></article>
          <article><h3>🚫 Nunca le pediremos claves</h3><p>SharkAutos no le pedirá su Clave Única, claves bancarias ni códigos por chat, llamada o WhatsApp.</p></article>
        </div>
        <p className="aviso"><b>Si una persona le pide depositar «una reserva» o un «adelanto» a una cuenta personal antes de ver el auto y los papeles, desconfíe.</b> Si recibe un enlace de firma que no esperaba, escríbanos antes de abrirlo.</p>
      </div>
    </section>
  )
}

export function Consejos() {
  const items = [
    ['Compare el auto con sus papeles', 'Revise que patente, número de motor y chasis (VIN) del auto coincidan con el padrón o certificado de anotaciones vigentes.'],
    ['Pida el certificado de anotaciones vigentes', 'Confirma quién es el dueño, y si hay prendas, embargos o prohibiciones. Puede pedirlo en SharkAutos.'],
    ['Revise multas, permiso y revisión técnica', 'Deudas de multas y permisos pasan con el auto. Pida los comprobantes al día.'],
    ['Pague solo cuando la transferencia esté en curso', 'No entregue el dinero total antes de que el contrato esté firmado. Use medios con respaldo, no efectivo.'],
    ['Reúnase en un lugar seguro y de día', 'Para ver y probar el auto, elija un lugar público y vaya acompañado.'],
    ['Desconfíe de precios demasiado bajos', 'Si el precio es muy inferior al de mercado o la persona tiene apuro por recibir un adelanto, puede ser una estafa.'],
    ['Compruebe que el vendedor es el dueño', 'La persona que vende debe aparecer como propietaria. Si vende por otro, pida poder notarial.'],
    ['Guarde todo', 'Conserve los documentos notariados que le enviaremos por correo: son su respaldo.'],
  ]
  return (
    <section id="consejos" className="sec-bloque alt">
      <div className="w">
        <h2>Consejos de seguridad al comprar o vender un auto</h2>
        <ol className="consejos">{items.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ol>
      </div>
    </section>
  )
}

export function Legislacion() {
  return (
    <section id="legislacion" className="sec-bloque">
      <div className="w">
        <h2>Legislación que respalda la transferencia en línea</h2>
        <div className="tarjetas dos">
          <article><h3>Ley N° 19.799</h3><p>Reconoce los documentos electrónicos y la firma electrónica. La firma avanzada, certificada ante notario, tiene el mismo valor que la firma manuscrita.</p></article>
          <article><h3>Ley de Tránsito (N° 18.290)</h3><p>El dominio de un vehículo se acredita en el Registro de Vehículos Motorizados del Registro Civil. La transferencia se completa al inscribirse allí.</p></article>
          <article><h3>Ley N° 21.389</h3><p>Crea el Registro Nacional de Deudores de Pensiones de Alimentos. Quien figura como deudor no puede transferir ni adquirir vehículos hasta regularizar su situación.</p></article>
          <article><h3>Impuesto de transferencia (1,5 %)</h3><p>Se calcula sobre el mayor valor entre el precio de venta y la tasación fiscal del SII, y se paga al inscribir la transferencia.</p></article>
        </div>
        <p className="peq">Esta información es general y no reemplaza la asesoría legal. Ver <a href="/transferir/terminos/">Términos y Condiciones</a>.</p>
      </div>
    </section>
  )
}

export function Preguntas({ tipo }: { tipo: 'persona' | 'automotora' }) {
  const [abierta, setAbierta] = useState<number | null>(0)
  const lista = faq[tipo]
  return (
    <section id="preguntas" className="sec-bloque alt">
      <div className="w angosto">
        <h2>Preguntas frecuentes</h2>
        {lista.map((f, i) => (
          <div key={i} className={'faq' + (abierta === i ? ' on' : '')}>
            <button type="button" aria-expanded={abierta === i} onClick={() => setAbierta(abierta === i ? null : i)}>{f.q}<span aria-hidden>{abierta === i ? '−' : '+'}</span></button>
            {abierta === i && <p>{f.a}</p>}
          </div>
        ))}
        <p className="peq">¿No encuentra su respuesta? Use el asistente (botón azul) o escriba a <a href="mailto:soporte@sharkazul.com">soporte@sharkazul.com</a>.</p>
      </div>
    </section>
  )
}

export function Pasos({ automotora }: { automotora?: boolean }) {
  const pasos = automotora
    ? [['Contáctenos', 'Déjenos sus datos y le enviamos una propuesta según su volumen.'], ['Cargue el vehículo', 'Patente, precio y datos de las partes; para empresas, E-RUT y estatutos.'], ['Sus clientes firman en línea', 'Con Clave Única o reconocimiento facial; un notario autoriza.'], ['Inscribimos en el Registro Civil', 'Usted ve cada etapa en el seguimiento.']]
    : [['Ingrese la patente', 'Confirmamos el vehículo y calculamos el costo exacto.'], ['Complete los datos', 'De vendedor y comprador, en pocos minutos.'], ['Pague el servicio', 'Con Flow: Webpay, tarjetas o transferencia. Revisamos el trámite.'], ['Pague impuesto y arancel', 'Desde el seguimiento, cuando el trámite está revisado.'], ['Firme en línea', 'Recibe el enlace por correo y WhatsApp; un notario autoriza.'], ['Listo en el Registro Civil', 'Recibe los documentos notariados por correo.']]
  return (
    <section id="como-funciona" className="sec-bloque">
      <div className="w">
        <h2>Así funciona</h2>
        <ol className="pasos-lista">{pasos.map(([t, d], i) => <li key={t}><b>{i + 1}</b><div><h3>{t}</h3><p>{d}</p></div></li>)}</ol>
      </div>
    </section>
  )
}
