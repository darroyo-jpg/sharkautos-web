import Marco from './Marco'
import { SOPORTE } from './api'

type Sec = [string, string[]]

const DEF: string[] = [
  'a) Usuario Comprador: persona natural o empresa que, en la compraventa, adquiere el vehículo a su nombre o representando al comprador legal.',
  'b) Usuario Vendedor: persona natural o empresa que vende un vehículo de su propiedad o representa al propietario legal.',
  'c) Las partes: el Usuario Comprador y el Usuario Vendedor. No incluye a SharkAutos, que no es parte de la compraventa.',
  'd) Representante: persona que, mediante poder notarial vigente, representa al propietario o al comprador; o representante legal de una empresa, cuya representación consta en su constitución o modificaciones.',
  'e) Notarios asociados: ministros de fe pública que autorizan las firmas estampadas en los contratos privados gestionados en la plataforma y los archivan.',
  'f) Plataforma SharkAutos: cualquier sitio alojado en el dominio sharkautos.cl.',
  'g) Servicio de Transferencias: servicio que genera el contrato de compraventa para la transferencia de dominio de un vehículo motorizado, gestiona las firmas electrónicas de ambas partes y realiza las gestiones con notarios, Tesorería General de la República y el Servicio de Registro Civil e Identificación (el «Registro Civil»).',
  'h) CAV: Certificado de Anotaciones Vigentes del vehículo, con su identificación, historial de propietarios, limitaciones al dominio, anotaciones en trámite y multas.',
  'i) Limitaciones al dominio: prohibiciones de transferir el vehículo; las más comunes son la prohibición de enajenar, la prenda y el embargo.',
  'j) Contrato: documento que contiene el acuerdo entre las partes y detalla los antecedentes de la compraventa; debe ir firmado por todas las partes. Todos los contratos tienen el mismo formato y no admiten cláusulas especiales a petición de una de las partes.',
  'k) Contrato notariado: contrato firmado por las partes cuyas firmas han sido autorizadas por el notario.',
  'l) Solicitud de transferencia: documento del Registro Civil que respalda la solicitud presentada, con datos del vehículo, del propietario actual y del adquirente.',
  'm) Tradición: modo de adquirir el dominio de las cosas, que consiste en la entrega que el dueño hace de ellas a otro, con facultad e intención de transferir el dominio y capacidad e intención de adquirirlo.',
  'n) Mandato, mandatario y mandante: contrato por el cual una persona (mandante) confía la gestión de uno o más negocios a otra (mandatario), que se hace cargo de ellos por cuenta y riesgo de la primera.',
  'ñ) Certificado de firma electrónica: certificación que da fe del vínculo entre el firmante y los datos de creación de la firma electrónica.',
]

const RECHAZOS: string[] = [
  'El vendedor indicado en el contrato no coincide con el propietario actual del vehículo.',
  'El nombre del vendedor o del comprador indicado en el contrato no coincide con la información de las bases de datos del Registro Civil.',
  'El vehículo presenta alguna limitación al dominio que impide legalmente su transferencia.',
  'El comprador presenta Acuerdo de Unión Civil con comunidad de bienes que no fue informado en el contrato.',
  'El vendedor y el comprador tienen vínculo conyugal o de unión civil entre sí.',
  'Si compra una empresa, el Registro Civil no tiene actualizada la información de la empresa.',
  'El comprador o el vendedor se encuentra en alguna de las situaciones de la Ley N° 21.389, que crea el Registro Nacional de Deudores de Pensiones de Alimentos.',
  'El vendedor presenta prendas por constituyente que afectan la transferencia.',
]

const PASOS: string[] = [
  'Paso previo, inicio y primer pago. El Usuario Comprador o el Usuario Vendedor (el «Usuario») ingresa a https://sharkautos.cl/transferir/, indica la patente, su rol (comprador o vendedor), su correo y su celular, confirma que el vehículo mostrado es el correcto, acepta estos Términos y paga el Pago 1 (honorarios del servicio y, si los elige, servicios adicionales), cuyo valor se detalla en la cláusula 7. Solo se solicitan los datos mínimos antes del primer pago.',
  'Paso 1. Datos del contrato. Una vez pagado el Pago 1, SharkAutos habilita en el seguimiento del trámite el formulario para completar los datos de ambas partes (nombre, RUT, domicilio estructurado por región, comuna, calle y número, celular y correo; estado civil y régimen matrimonial cuando corresponda), el kilometraje, el precio de venta, la forma de pago entre las partes y la versión del vehículo según la tasación del Servicio de Impuestos Internos. Si compra o vende una empresa, se solicitarán su constitución y certificado de vigencia; si interviene un representante, el poder notarial vigente (máximo un año de antigüedad) y fotografía de ambos lados de las cédulas. El domicilio debe ser correcto: el Registro Civil envía el padrón a la dirección informada. El celular y el correo son los medios oficiales de notificación.',
  'Paso 2. Revisión y elaboración del contrato. Con los datos entregados, SharkAutos revisa los antecedentes, obtiene un CAV del día y confecciona el contrato de compraventa, que se envía a ambas partes. SharkAutos no se responsabiliza por datos mal ingresados, erróneos o falsos. Al continuar a la etapa siguiente, las partes dan su pleno consentimiento a los datos ingresados.',
  'Paso 3. Servicios adicionales. Si corresponde, se informan los servicios adicionales disponibles y sus valores, que implican un costo extra. Es responsabilidad del Usuario informarse de los costos antes de contratar.',
  'Paso 4. Segundo pago (Pago 2): impuesto y arancel. Cuando los datos están completos y revisados, se habilita el Pago 2, que corresponde al impuesto de transferencia y al arancel del Registro Civil, según la cláusula 7. Se indica quién de las partes realiza el pago.',
  'Paso 5. Firma electrónica del contrato. Pagado el Pago 2, cada parte recibe un enlace personal para firmar cuando le acomode, sin reservar cita. Una vez firmado por una de las partes, el contrato ya no puede modificarse. Las partes declaran comprender el alcance y la forma en que se perfecciona la firma y que no pueden pedirse formas especiales de firma.',
  'Paso 6. Tramitación notarial. Firmado el contrato, SharkAutos y su proveedor de firma y notaría realizan las gestiones necesarias: el pago del impuesto a Tesorería General de la República y la autorización de las firmas por el notario. SharkAutos puede hacer una primera revisión general, aprobar o rechazar el proceso y solicitar información adicional. El notario puede rechazar el contrato si la información no es correcta o no corresponde; en ese caso se notificará a las partes y se solicitará la información para corregirlo y reenviarlo. Una vez autorizadas las firmas, el contrato constituye respaldo legal para ambas partes y el proceso ya no puede detenerse.',
  'Paso 7. Ingreso al Registro Civil. El contrato notariado se ingresa al Registro Civil y se notifica a las partes por correo. El Registro Civil es quien oficializa el cambio de dominio y puede rechazar la solicitud por los motivos de la cláusula 3; de ser así se solicitará la información para corregir y reingresar, y si no es posible se aplicará la cláusula 8.',
  'Paso 8. Término del servicio. El servicio finaliza cuando el Registro Civil formaliza el cambio de dominio, lo que puede comprobarse con el CAV o el certificado de inscripción (padrón). SharkAutos enviará un correo a las partes con el comprobante de finalización. Es responsabilidad del Registro Civil enviar el padrón, con el cual el comprador acreditará su dominio frente a terceros.',
]

const S: Sec[] = [
  ['1. Condiciones generales', [
    'Al contratar el Servicio de Transferencias de SharkAutos, la persona natural o jurídica que lo solicita (el «Usuario») acepta las condiciones que se establecen a continuación y manifiesta su total conformidad con ellas. Si actúa en representación de una empresa, declara tener facultades para obligarla.',
    'Este instrumento regula el uso y los alcances del Servicio de Transferencias dispuesto en la plataforma web de SharkAzul SpA, que opera la marca SharkAutos («SharkAutos»), válido en el territorio nacional y en la extensión correspondiente a las jurisdicciones habilitadas por los notarios con los que opera.',
  ]],
  ['2. Definiciones', DEF],
  ['3. Antecedentes previos', [
    'SharkAutos es una empresa de información y tecnología que dispone de una plataforma web en la que las dos partes de una compraventa de vehículo pueden generar y firmar un contrato privado, cuyas firmas un notario autoriza posteriormente y que luego se ingresa al Registro Civil, según se detalla en la cláusula 4.',
    'SharkAutos no tiene las facultades legales de un notario, por lo que no se hace responsable de la revisión legal de la información entregada para confeccionar el contrato ni de los documentos y poderes que son requisito esencial de la transferencia. Esa revisión corresponde a los notarios, quienes validan que la información entregada sea correcta y veraz. Asimismo, SharkAutos no responde si la documentación es errónea o falsa, o si existe suplantación, robo u otra irregularidad de quienes suscriben el contrato o de sus representantes.',
    'Los notarios pueden rechazar las firmas estampadas en los contratos si la información no es correcta o no corresponde; en tal caso las partes serán notificadas y se les solicitará la información necesaria para corregir el contrato y enviarlo nuevamente. Todo lo anterior se respalda en la Ley N° 19.799 sobre documentos electrónicos, firma electrónica y servicios de certificación de dicha firma. Si el contrato no puede corregirse, o los notarios consideran inviable la transferencia por un motivo atribuible a sus facultades, se procederá según la cláusula 8.',
    'SharkAutos tampoco tiene las facultades del Registro Civil: no puede modificar los CAV, enviar el padrón, cambiar razones sociales de empresas ni aceptar o rechazar solicitudes de transferencia o anotación. Si necesita realizar alguno de esos trámites antes de transferir, debe acudir directamente al Registro Civil. Este organismo oficializa el cambio de dominio y puede rechazar la solicitud. Los motivos de rechazo más comunes, a modo ilustrativo y no exhaustivo, son:',
    ...RECHAZOS.map((r) => '• ' + r),
    'Si el notario o el Registro Civil rechazan la solicitud, SharkAutos notificará a las partes y solicitará la información para corregir y volver a ingresar el contrato; si no es posible, se procederá según la cláusula 8.',
    'SharkAutos no tiene contacto directo con el vehículo. Por ello recomienda al comprador revisar físicamente el vehículo, su documentación y la del vendedor para reducir el riesgo de una compra fraudulenta. SharkAutos no garantiza que ello ocurra y, si el vehículo resultara fraudulento (robado, clonado u otro), las partes responderán según la cláusula 13.',
  ]],
  ['4. Descripción del servicio', [
    'Mediante el Servicio de Transferencias, SharkAutos permite realizar transferencias de dominio de vehículos mediante la confección de contratos de compraventa, procesos digitales de firma y la posterior gestión del contrato con notarios, Tesorería General de la República y el Registro Civil. El servicio consta de 8 pasos, precedidos de un paso previo:',
    ...PASOS,
    'Consideraciones sobre la firma electrónica. El proceso de firma consta de pasos de verificación de la identidad de comprador y vendedor, que pueden incluir Clave Única, un desafío de preguntas, validación de la cédula de identidad (por NFC, lo que puede requerir descargar una aplicación), reconocimiento facial, biometría y/o validación mediante transferencia bancaria desde una cuenta asociada al firmante, de forma individual o combinada según el flujo habilitado. SharkAutos se reserva el derecho de prestar el servicio a quien no tenga Clave Única, se equivoque más de una vez en el desafío o no logre validar su cédula. Las firmas de las partes y de los notarios operan conforme a la Ley N° 19.799; los antecedentes provistos se presentan al notario, quien puede considerarlos correctos o suficientes para acreditar la autenticidad de las firmas.',
    'Es responsabilidad esencial de las partes usar correctamente el sistema de firma. Cualquier intento de violación, adulteración, mal uso o manipulación es causal inmediata para dejar sin efecto el proceso, según la cláusula 8, y los afectados podrán ejercer las acciones que estimen pertinentes, judiciales o no.',
    'El servicio se entrega solo si el vehículo y las partes se encuentran en condiciones legales aptas para la transferencia, es decir, si no existen: i) limitaciones al dominio vigentes o en proceso de inscripción; ii) impedimentos o restricciones legales (por ejemplo, las de la Ley N° 21.389); o iii) otras situaciones estimadas por los organismos competentes que impidan la transferencia. Si el vehículo está en proceso de alzamiento de una limitación, el proceso solo podrá continuar cuando esta se haya extinguido. SharkAutos no responde por limitaciones que surjan una vez iniciado el proceso. Asimismo, el servicio solo se entrega si las partes entregan digitalmente toda la documentación requerida, vigente según la legislación aplicable.',
  ]],
  ['5. Mandatos de gestión interna', [
    'En casos excepcionales en que el comprador o el vendedor esté domiciliado fuera de las jurisdicciones de los notarios con que opera el servicio, SharkAutos podrá disponer y hacer uso de contratos de mandato con el único fin de llevar a cabo el traspaso de dominio y facilitar el proceso. Estos mandatos se rigen por las siguientes condiciones:',
    '• Solo se usan cuando las jurisdicciones de los domicilios informados no permitan usar directamente un contrato de compraventa entre las partes.',
    '• Es un mandato especial, otorgado a SharkAzul SpA, para vender o comprar, ceder y transferir el vehículo dentro del proceso, y para representar al mandante ante instituciones oficiales como la Tesorería General de la República.',
    '• El mandatario puede suscribir el contrato de compraventa y los documentos necesarios para la venta y la transferencia, y completar o corregir los campos del contrato por errores que afecten la transferencia.',
    '• El mandante se obliga a no enajenar, gravar ni celebrar acto alguno relativo al vehículo desde la emisión del mandato.',
    '• El mandato rige hasta la fiel ejecución del encargo, es gratuito, y el mandatario no puede usar el vehículo ni percibir el precio de la venta. Los gastos de la transacción son de cargo del mandante, y el mandatario no responde por incumplimientos del mandante ni del comprador.',
    '• El mandante es el único responsable de la información que entregue y exime al mandatario si presenta alguna irregularidad.',
  ]],
  ['6. Obligaciones de las partes', [
    'SharkAutos gestiona el servicio considerando que las partes cumplen los requisitos previos para iniciar la transferencia de dominio. Antes de comenzar y durante el proceso, el comprador, el vendedor y sus representantes deberán:',
    'a) Hacer correcto uso de la plataforma, respetar el proceso y etapas del servicio, y seguir las instrucciones al iniciar, completar formularios, adjuntar documentación y pagar.',
    'b) Entregar información completa y veraz en todo el proceso y certificar que los datos son reales (código de tasación, kilometraje, permiso de circulación, domicilio). SharkAutos no responde por datos que no correspondan a la realidad o estén incompletos, y puede tomar acciones legales si detecta hechos que vulneren la ley, este documento o causen perjuicio a las partes o a terceros.',
    'c) Pagar íntegramente los valores del servicio (honorarios, impuesto y arancel). Si no lo hacen, el trámite no avanza.',
    'd) Usar correctamente el sistema de firma. SharkAutos puede anular o cancelar una transferencia y tomar acciones legales si se comprueban acciones fraudulentas en documentos, firmas o imágenes.',
    'e) Informar a SharkAutos a la brevedad de cualquier impedimento o antecedente que pueda afectar la transferencia.',
    'f) Acordar entre ellas quién realiza los pagos a SharkAutos.',
    'g) Acordar entre ellas el momento de entrega de llaves y el monto de la venta. SharkAutos no tiene responsabilidad si ese acuerdo no se cumple.',
    'h) Si el vehículo pertenece a una empresa o será adquirido por una, ingresar la constitución de la sociedad y el certificado de vigencia en la forma solicitada. De no hacerlo, el servicio no avanza aunque esté pagado.',
    'i) Si existe representación de terceros, ingresar un poder emitido por notario, digitalizado y validable en línea, con la conformidad de las partes, y copia de ambos lados de la cédula del representado y del representante, junto con sus datos en el formulario.',
    'j) Mantener sus datos de contacto (correo y celular) vigentes y responder oportunamente a las comunicaciones de SharkAutos.',
  ]],
  ['7. Valores del servicio', [
    'Los valores del servicio están disponibles en la plataforma antes de pagar y se cobran en dos pagos independientes:',
    'Pago 1 · Honorarios (al iniciar). Corresponde al servicio de gestión del proceso, la disposición de plataformas y la revisión documental, e incluye el servicio de los notarios asociados que participan en la operación, la revisión y la firma de contratos. Se paga antes de comenzar el proceso. SharkAutos puede actualizar sus honorarios, lo que se comunicará en la plataforma antes de iniciar el proceso. Opcionalmente, en este pago puede contratar servicios adicionales, como el informe completo del vehículo de SharkAutos.',
    'Pago 2 · Impuesto y arancel (cuando los datos están completos y revisados). Comprende: (i) el impuesto a la compraventa a la Tesorería General de la República, equivalente al 1,5 % del mayor valor entre el precio de venta y la tasación fiscal del vehículo, de acuerdo con la Ley de Rentas Municipales, art. 41 N° 7, y la Circular N° 24 de la Tesorería; y (ii) el arancel fijado por el Registro Civil, único para todos los vehículos. Una vez pagado, se habilita la firma de las partes y se realizan los pagos a las instituciones correspondientes.',
    'Los pagos se procesan a través de Flow (tarjetas, Webpay y transferencia). SharkAutos no almacena datos de tarjetas. El comprobante del pago del servicio se envía al correo del Usuario; los comprobantes del impuesto y el arancel se ponen a disposición en el seguimiento del trámite.',
    'Para la entrega del servicio, SharkAutos solicita al inicio un CAV del día en el Registro Civil, cuyo valor está incluido en el servicio. SharkAutos no asume el costo adicional de un CAV extra si, una vez indicada y prepagada una patente, un usuario se arrepiente o indica una patente diferente; ese costo lo asume quien desee modificarla y continuar.',
    'Los valores del impuesto y del arancel están fijados por la ley y el Registro Civil y pueden cambiar; se cobran los vigentes al generar el pago. Es exclusiva responsabilidad del Usuario informarse de los costos antes de contratar.',
  ]],
  ['8. Suspensión y no entrega del servicio', [
    'El servicio solo se entrega si el vehículo y las partes están en condiciones legales aptas para la transferencia. SharkAutos suspenderá o cancelará la entrega del servicio en los siguientes casos:',
    '• Si existe un pago de origen fraudulento.',
    '• Si en la revisión se detectan antecedentes de origen fraudulento o ilegal, como documentación falsa o suplantación de identidad.',
    '• Si una o más partes incumplen alguna de las obligaciones de la cláusula 6.',
    '• Si una de las partes se arrepiente por una causa justificable y se cumplen las condiciones de la cláusula 9.',
    '• Si no se entrega toda la información o documentación requerida, o se entrega incompleta, errónea o ilegible.',
    '• Si el comprador y el vendedor tienen vínculo conyugal o unión civil entre sí.',
    '• Si el vehículo presenta limitaciones al dominio, prenda, encargo por robo o embargo. Es responsabilidad de los usuarios gestionar su alzamiento; sin evidencia en el CAV de que hay un proceso de alzamiento en curso, no es posible prestar el servicio.',
    '• Si el comprador o el vendedor está inscrito en el Registro Nacional de Deudores de Pensiones de Alimentos.',
    '• Si el proceso no avanza porque las partes no realizan las acciones requeridas ni responden a las comunicaciones de SharkAutos.',
    'En cualquiera de estos casos SharkAutos podrá contactar a los usuarios por correo, WhatsApp o llamado telefónico, con los datos informados, para notificar la situación y, cuando corresponda, solicitar antecedentes o correcciones (la «Notificación de Corrección»). Si transcurridos 30 días corridos desde esa notificación (el «Plazo de Saneamiento») no se entrega la información o no se subsana la situación, SharkAutos podrá poner término al proceso y devolverá las sumas pagadas según la cláusula 11.',
  ]],
  ['9. Desistimientos', [
    'La cancelación de un proceso por voluntad de los usuarios no siempre es posible: depende del grado de avance, de que ambas partes concuerden en la cancelación y de lo estimado por las instituciones oficiales. Según el artículo 41 de la Ley de Tránsito, si el acto que sirvió de título de transferencia es consensual, se acredita mediante declaración escrita conjunta ante el Oficial del Registro Civil o mediante instrumento público o privado autorizado ante notario. Un contrato firmado por ambas partes es instrumento con validez legal para demostrar su voluntad de ceder y recibir el dominio, aun antes de la tradición. En consecuencia:',
    '• Ninguna parte ha firmado y se desea cancelar: basta con que una de las partes lo pida para que el proceso se detenga y se reembolse según la cláusula 11.',
    '• Solo una parte firmó y es quien desea cancelar: si su contraparte también desea cancelar, se gestiona la devolución según la cláusula 11; si desea continuar, se le permite firmar y el proceso continúa, pues la voluntad de transferir de quien firmó ya fue expresada.',
    '• Solo una parte firmó y quien desea desistir es quien no ha firmado: el proceso se cancela de inmediato según la cláusula 11.',
    '• Ambas partes firmaron y desean desistir: no es posible detener el proceso. Si, finalizada la transferencia, desean revertirla, pueden hacerlo mediante un contrato de resciliación ante notario o directamente en el Registro Civil.',
    'Esta cláusula busca proteger los derechos de todos los usuarios y cumplir las normas de las instituciones oficiales. No limita los derechos que la Ley N° 19.496 sobre Protección de los Derechos de los Consumidores reconoce al Usuario cuando resulten aplicables.',
  ]],
  ['10. Horarios de atención y servicio al cliente', [
    'El equipo de SharkAutos atiende de lunes a viernes en horario laboral. Fuera de ese horario, los mensajes y correos podrán responderse el siguiente día hábil. La firma del contrato puede hacerse a cualquier hora, una vez generado el contrato, sin reservar cita. SharkAutos se compromete a responder lo antes posible y a entregar la asesoría necesaria cuando la información de este documento o de la plataforma no haya resuelto las dudas del Usuario. Contacto: ' + SOPORTE + '.',
  ]],
  ['11. Devoluciones', [
    'Cuando estos Términos habiliten la devolución de lo pagado, se aplica esta cláusula. Dado que la naturaleza del servicio no permite detener el proceso a libre disposición, SharkAutos puede limitar o denegar solicitudes de devolución que no estén amparadas por estos Términos; se invita a revisar cuidadosamente los datos y la situación de la compraventa antes de pagar.',
    '11.1 Pago 1 (honorarios). a) Si el servicio está en cualquier etapa previa a la firma del contrato por todas las partes: se devuelve el 95 % del monto pagado por el servicio. b) Si está en cualquier etapa posterior a la firma por todas las partes y previa al ingreso al Registro Civil: se devuelve el 75 %. c) Si está en cualquier etapa posterior al ingreso al Registro Civil: no hay devolución. En el caso de la letra a), SharkAutos podrá ofrecer, como alternativa al reembolso en dinero, un voucher por el monto pagado para iniciar un nuevo servicio. Los servicios adicionales (por ejemplo, el informe del vehículo) no son reembolsables una vez entregados.',
    '11.2 Pago 2 (impuesto y arancel). a) El impuesto se devuelve íntegramente en toda etapa previa a que SharkAutos pague el impuesto a la Tesorería General de la República. b) El arancel se devuelve íntegramente en toda etapa previa al ingreso del contrato al Registro Civil. SharkAutos pondrá a disposición los comprobantes de pago de impuesto y de ingreso al Registro Civil.',
    '11.3 Proceso de devolución. Cuando proceda una devolución por término del proceso, SharkAutos enviará a ambas partes una notificación de término para que confirmen cuál de ellas recibirá la devolución, dentro de un plazo máximo de 6 meses. Luego se enviará un formulario de devolución, que deberá completarse íntegra y correctamente (incluidos datos bancarios) dentro del mismo plazo; vencido, SharkAutos podrá cerrar administrativamente la solicitud. SharkAutos no responde por datos erróneos o incompletos ingresados por el usuario ni por los retrasos que ello cause. El plazo máximo para efectuar la devolución es de 30 días corridos desde que se recibe íntegramente la información solicitada.',
  ]],
  ['12. Tiempos de duración del servicio', [
    'Los siguientes son tiempos estimados que consideran solo las operaciones que dependen de SharkAutos o de terceros (notarios, Registro Civil), no las acciones que corresponden a los usuarios, y pueden alterarse por contingencias externas:',
    '• Generación del contrato: máximo de 3 horas hábiles desde que los datos están completos y revisados. Cualquier circunstancia anormal se informará en la plataforma.',
    '• Firma del contrato: inmediatamente después del pago del impuesto y el arancel; disponible todos los días, a toda hora; demora en promedio 8 minutos.',
    '• Autorización notarial: hasta 48 horas hábiles desde que constan las firmas de todas las partes y el proceso pasó la revisión inicial.',
    '• Ingreso al Registro Civil: el día hábil siguiente a contar con la firma y aprobación del notario.',
    '• Cambio de propietario en el Registro Civil: habitualmente hasta 20 días desde el ingreso, para contratos con pre-ingreso digital. Los casos especiales se ingresan por sistema manual y la actualización del CAV puede tomar desde 3 semanas hasta 3 meses.',
    '• Envío del padrón: el Registro Civil lo envía por correo electrónico al comprador una vez finalizada la transferencia. SharkAutos no responde por los tiempos del Registro Civil, aun cuando superen los señalados.',
  ]],
  ['13. Responsabilidades', [
    'El buen uso del Servicio de Transferencias es responsabilidad exclusiva de los usuarios, quienes aceptan lo siguiente antes de iniciar el servicio:',
    '• Los equipos y procesos que usen para el trámite están sujetos a fallas e interrupciones, y los errores tecnológicos de estos no son responsabilidad de SharkAutos. SharkAutos tampoco responde por demoras producto del abandono del proceso por una de las partes.',
    '• Son exclusivamente responsables de la veracidad, autenticidad y honestidad de los datos y documentos entregados. SharkAutos no responde por las consecuencias legales de información o documentación errónea o falsa, sin perjuicio de las revisiones que realizará por sí misma y por los notarios para evitar fraudes o errores.',
    '• Eximen a SharkAutos si el pago del vehículo o la entrega de llaves no se realiza o no hay acuerdo; ello no detiene el proceso salvo que una de las partes comunique su decisión de detenerlo, sujeto a las cláusulas 9 y 11.',
    '• Se obligan a la confidencialidad respecto de la información del proceso y responden por su divulgación indebida, intencional o accidental, y por la manipulación del sistema.',
    '• Son responsables si se comete fraude o dolo en el monto o la forma de pago acordados entre ellas.',
    '• Son responsables si el vehículo es fraudulento (robado, clonado u otro). SharkAutos no garantiza que ello no ocurra.',
    '• Son responsables si durante el proceso se inscribe una limitación al dominio (embargo, prenda, prohibición u otra) o si el propietario realiza paralelamente otra transferencia con un tercero, lo que imposibilita aprobar el contrato o ingresarlo al Registro Civil.',
    '• Declaran estar debidamente informados de los antecedentes del vehículo que afecten su valor comercial. SharkAutos no responde por perjuicios económicos derivados de desinformación del comprador.',
    '• Es responsabilidad del comprador conocer las multas de tránsito impagas inscritas en el Registro de Multas de Tránsito No Pagadas del Registro Civil; quedarán a cargo del nuevo propietario una vez transferido el dominio, y las partes deben acordar las condiciones de pago de ese concepto.',
    '• Si los notarios o el Registro Civil rechazan el contrato en razón de sus facultades legales, SharkAutos no responde por demoras o detenciones que ello cause.',
    'Salvo dolo o culpa grave, la responsabilidad máxima de SharkAutos por un trámite se limita a los montos efectivamente pagados por el servicio de SharkAutos. SharkAutos no es parte de la compraventa y no garantiza el estado mecánico, legal o comercial del vehículo.',
  ]],
  ['14. Propiedad intelectual', [
    'El sistema de información, la tecnología, la verificación de datos, la plataforma web, las comunicaciones, el sistema de gestión de firma y cualquier otra herramienta del Servicio de Transferencias son propiedad de SharkAzul SpA o de sus proveedores, y su copia o reproducción está prohibida conforme a la Ley N° 17.336 sobre Propiedad Intelectual. Los usuarios no pueden revender, distribuir ni explotar comercialmente el sistema sin autorización escrita de SharkAutos.',
  ]],
  ['15. Uso de la información y confidencialidad', [
    'El Usuario autoriza a SharkAutos a recolectar y usar los datos personales y del vehículo que entregue o genere con ocasión del servicio, para el adecuado funcionamiento de la plataforma y del servicio, incluidos la facturación, el envío de comunicaciones del trámite y la prevención de fraudes. Con fines comerciales, el Usuario podrá oponerse en cualquier momento escribiendo a ' + SOPORTE + '.',
    'Los datos se comparten solo con quienes son necesarios para el trámite: el proveedor de firma electrónica, los notarios, el Registro Civil, la Tesorería General de la República, el procesador de pagos y los proveedores de correo y alojamiento; y con las autoridades si se detecta información o antecedentes de origen fraudulento o ilegal. El tratamiento de los datos y los derechos de acceso, rectificación, supresión y oposición se rigen por la Ley N° 19.628 sobre Protección de la Vida Privada y la normativa que la reemplace. El Usuario puede ejercerlos escribiendo a ' + SOPORTE + ', sin perjuicio de los datos que SharkAutos deba conservar para cumplir obligaciones legales y del servicio.',
  ]],
  ['16. Modificaciones y ley aplicable', [
    'SharkAutos puede actualizar estos Términos; las modificaciones sustanciales se comunicarán en la plataforma o por correo. A cada servicio le aplican los Términos vigentes al momento de iniciarse el proceso, y no sus actualizaciones posteriores. Este documento se complementa con las políticas generales de uso y de privacidad del sitio web.',
    'Se rige por las leyes de la República de Chile, y cualquier controversia se someterá a los tribunales ordinarios de justicia competentes, sin perjuicio de los derechos que la Ley N° 19.496 reconoce al consumidor.',
  ]],
]

export default function Terminos() {
  return (
    <Marco titulo="Términos y condiciones del servicio de transferencia | SharkAutos" descripcion="Términos y condiciones del servicio de transferencia de vehículos en línea de SharkAutos: pasos, pagos, firma electrónica, desistimientos, devoluciones y datos personales." noindex>
      <main className="wrap legal">
        <div className="card">
          <h1>Términos y condiciones del servicio de transferencia de vehículos</h1>
          <p className="peq">Versión 2.0 · vigente desde el 6 de diciembre de 2026</p>
          {S.map(([t, ps]) => (
            <section key={t}>
              <h2>{t}</h2>
              {ps.map((p, i) => <p key={i} style={p.startsWith('•') ? { paddingLeft: 14 } : undefined}>{p}</p>)}
            </section>
          ))}
          <p><a href="/transferir/">← Volver a Transferir mi auto</a></p>
        </div>
      </main>
    </Marco>
  )
}
