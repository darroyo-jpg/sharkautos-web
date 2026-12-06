import Marco from './Marco'
import { SOPORTE } from './api'

const S: [string, string[]][] = [
  ['1. Quiénes somos y qué ofrecemos', [
    'SharkAzul SpA, que opera la marca SharkAutos (en adelante, «SharkAutos»), ofrece un servicio de gestión de transferencias de vehículos motorizados usados entre personas naturales y/o jurídicas, íntegramente en línea («el Servicio»).',
    'SharkAutos actúa como gestor y plataforma: recopila los datos de las partes, prepara el contrato de compraventa, coordina su firma electrónica ante notario con un proveedor de firma y gestiona su ingreso al Registro Civil e Identificación («Registro Civil»). SharkAutos no es parte de la compraventa ni garantiza el estado mecánico, legal o comercial del vehículo.',
  ]],
  ['2. Aceptación', [
    'Al marcar la casilla de aceptación y solicitar el Servicio, usted declara haber leído y aceptado estos Términos y Condiciones. Si actúa en representación de una empresa, declara tener facultades para obligarla.',
  ]],
  ['3. Cómo funciona el Servicio', [
    'a) Usted ingresa la patente, el precio de venta y los datos del vendedor y del comprador. b) Paga el Pago 1 (servicio SharkAutos y servicios adicionales si los eligió). c) SharkAutos revisa el vehículo y los antecedentes de las partes. d) Usted paga el Pago 2 (impuesto y arancel del Registro Civil). e) Vendedor y comprador (y, cuando corresponda, el cónyuge o conviviente civil del vendedor y el representante legal de una empresa) reciben un enlace por correo y WhatsApp para firmar electrónicamente. f) Un notario autoriza el contrato y los documentos notariados se envían por correo a las partes. g) La transferencia se ingresa al Registro Civil.',
    'La transferencia solo se perfecciona cuando el Registro Civil la inscribe. SharkAutos no controla los plazos del Registro Civil ni de la notaría.',
  ]],
  ['4. Precios y medios de pago', [
    'Los precios incluyen IVA cuando corresponde y se muestran en pesos chilenos antes de pagar. El costo total se compone de: (i) el servicio de SharkAutos; (ii) servicios adicionales opcionales, como el informe completo del vehículo; (iii) el arancel del Registro Civil; y (iv) el impuesto de transferencia, equivalente al 1,5 % del mayor valor entre el precio de venta y la tasación fiscal del Servicio de Impuestos Internos, calculado sobre la tasación correspondiente a la versión del vehículo que usted indique.',
    'El cobro se realiza en dos pagos independientes: el Pago 1 al solicitar el Servicio y el Pago 2 (impuesto y arancel) desde el seguimiento del trámite, una vez revisado. Los pagos se procesan a través de Flow (tarjetas, Webpay y transferencia). SharkAutos no almacena datos de tarjetas.',
    'Los valores del impuesto y del arancel están fijados por la ley y el Registro Civil, y pueden cambiar. SharkAutos cobra los vigentes al momento de generar el pago.',
  ]],
  ['5. Responsabilidad por los datos', [
    'Usted es responsable de la veracidad de los datos entregados (RUT, nombres, correos, celulares, domicilio, estado civil, régimen matrimonial, precio y kilometraje). Datos errados pueden impedir o retrasar el trámite, o invalidar el contrato; los costos que ello genere son de su cargo.',
    'Usted declara que ambas partes tienen cédula de identidad vigente y pueden firmar con Clave Única o reconocimiento facial; que comprador y vendedor no son cónyuges ni convivientes civiles entre sí; y que ninguna de las partes figura en el Registro Nacional de Deudores de Pensiones de Alimentos.',
  ]],
  ['6. Situaciones que impiden o detienen el trámite', [
    'El trámite puede detenerse, sin posibilidad de continuar, si: alguna parte figura en el Registro Nacional de Deudores de Pensiones de Alimentos (Ley N° 21.389); el vehículo tiene prohibiciones, embargos u otras restricciones que impiden transferirlo; los datos no coinciden con los registros; alguna parte no firma dentro del plazo; el Registro Civil rechaza la inscripción; o existe sospecha razonable de fraude.',
    'Si el trámite se detiene antes del Pago 2, no se cobra el impuesto ni el arancel. Si se detiene después del Pago 2 por una causa no imputable a usted, se devolverá el impuesto y el arancel que no hayan sido ingresados al Registro Civil.',
  ]],
  ['7. Devoluciones y desistimiento', [
    'El Pago 1 corresponde a servicios de revisión y gestión que se prestan de inmediato; por eso no es reembolsable una vez iniciada la revisión, salvo que el Servicio no pueda prestarse por causas imputables a SharkAutos, caso en que se devuelve íntegro.',
    'Puede desistir antes de pagar el Pago 2 sin costo adicional. Después del Pago 2 y antes de que el contrato sea firmado, se devuelve el impuesto y el arancel que no hayan sido ingresados al Registro Civil. Las devoluciones se hacen por el mismo medio de pago, en un plazo de hasta 10 días hábiles. Para solicitarlas escriba a ' + SOPORTE + '.',
    'Esta cláusula no limita los derechos que la Ley N° 19.496 sobre Protección de los Derechos de los Consumidores le reconoce cuando resulten aplicables.',
  ]],
  ['8. Firma electrónica y documentos', [
    'Las partes aceptan firmar el contrato mediante firma electrónica avanzada, conforme a la Ley N° 19.799, a través del proveedor de firma que SharkAutos designe. El enlace de firma es personal e intransferible; no lo comparta. SharkAutos nunca le pedirá su Clave Única, claves bancarias ni códigos por chat, llamada o WhatsApp.',
    'Una vez firmados y autorizados por el notario, los documentos se envían por correo al vendedor y al comprador, y se conservan en nuestros sistemas para su consulta.',
  ]],
  ['9. Empresas', [
    'Cuando una de las partes es una empresa, firma su representante legal. SharkAutos puede solicitar el E-RUT y los estatutos vigentes en PDF y rechazar el trámite si no acreditan las facultades del representante.',
  ]],
  ['10. Plazos', [
    'Los plazos informados son estimados. Dependen de que las partes firmen oportunamente y de los plazos de la notaría y del Registro Civil. Los enlaces de firma pueden vencer; en tal caso se emiten nuevos.',
  ]],
  ['11. Datos personales', [
    'SharkAutos trata los datos personales entregados (identificación, contacto, domicilio, estado civil y datos del vehículo) para prestar el Servicio, cumplir obligaciones legales, enviar comunicaciones del trámite y prevenir fraudes. Los comparte solo con quienes son necesarios para el trámite: el proveedor de firma, el notario, el Registro Civil, el procesador de pagos y los proveedores de correo y alojamiento. Usted puede ejercer sus derechos de acceso, rectificación, supresión y oposición escribiendo a ' + SOPORTE + '.',
  ]],
  ['12. Limitación de responsabilidad', [
    'SharkAutos responde por la correcta gestión del Servicio. No responde por el estado mecánico, la procedencia o el precio del vehículo, ni por acuerdos entre comprador y vendedor, ni por retrasos del Registro Civil, la notaría o proveedores externos. Nuestra responsabilidad máxima por un trámite se limita a los montos efectivamente pagados por el Servicio, salvo dolo o culpa grave.',
  ]],
  ['13. Uso adecuado', [
    'Está prohibido usar el Servicio para suplantar identidades, entregar datos falsos o transferir vehículos de origen ilícito. SharkAutos puede suspender un trámite y poner los antecedentes a disposición de las autoridades.',
  ]],
  ['14. Cambios y contacto', [
    'Podemos modificar estos Términos; los cambios rigen para los trámites que se soliciten después de su publicación. Consultas y reclamos: ' + SOPORTE + '.',
    'Ley aplicable y jurisdicción: leyes de la República de Chile y tribunales ordinarios de justicia competentes.',
  ]],
]

export default function Terminos() {
  return (
    <Marco titulo="Términos y condiciones del servicio de transferencia | SharkAutos" descripcion="Términos y condiciones del servicio de transferencia de vehículos en línea de SharkAutos: pagos, firma electrónica, devoluciones y datos personales." noindex>
      <main className="wrap legal">
        <div className="card">
          <h1>Términos y condiciones del servicio de transferencia</h1>
          <p className="peq">Versión 1.0 · vigente desde el 6 de diciembre de 2026</p>
          {S.map(([t, ps]) => (
            <section key={t}>
              <h2>{t}</h2>
              {ps.map((p, i) => <p key={i}>{p}</p>)}
            </section>
          ))}
          <p><a href="/transferir/">← Volver a Transferir mi auto</a></p>
        </div>
      </main>
    </Marco>
  )
}
