import { url } from '@/lib/ruta'
import { GA_ID } from '@/lib/analitica'
import { abrirAvisoCookies } from './AvisoCookies'
import { ChevronLeft } from 'lucide-react'
import { ir } from './comun'

// Datos del responsable. Los que estén vacíos se muestran como «pendiente» y hay que rellenarlos antes de publicar.
export const TITULAR = {
  nombre: 'Rubén Aradilla',
  nif: '51121396D',
  domicilio: 'Algete (Madrid)',
  email: 'hola@preciopagado.es',
}
const ACTUALIZADO = '22 de diciembre de 2026'

const Dato = ({ v, falta }: { v: string; falta: string }) => v ? <>{v}</> : <span className="rounded bg-[#F0A979]/40 px-1.5 font-semibold text-[#9a4f1c]">[pendiente: {falta}]</span>
const Email = () => TITULAR.email ? <a href={`mailto:${TITULAR.email}`}>{TITULAR.email}</a> : <Dato v="" falta="email de contacto" />

function Marco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <main className="bg-suave text-azul">
      <div className="mx-auto max-w-3xl px-5 pb-24 pt-10 sm:px-8">
        <button onClick={() => ir('')} className="inline-flex items-center gap-1 text-[15px] text-azul/60 hover:text-azul"><ChevronLeft className="h-4 w-4" />Inicio</button>
        <h1 className="display mt-8 text-[40px] sm:text-[56px]">{titulo}</h1>
        <p className="mt-3 text-[14px] text-[#8a7f6e]">Última actualización: {ACTUALIZADO}</p>
        <div className="legal mt-10 space-y-5 text-[16.5px] leading-[1.7] text-[#3f3a30] [&_a]:font-medium [&_a]:text-azul [&_a]:underline [&_a]:decoration-azul/30 [&_a]:underline-offset-4 [&_h2]:pt-6 [&_h2]:text-[22px] [&_h2]:font-semibold [&_h2]:leading-tight [&_h2]:text-azul [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">
          {children}
        </div>
      </div>
    </main>
  )
}

export function AvisoLegal() {
  return (
    <Marco titulo="Aviso legal">
      <h2>Quién está detrás</h2>
      <p>En cumplimiento de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico (LSSI), te informamos de que esta web, Precio Pagado, es de:</p>
      <ul>
        <li>Titular: {TITULAR.nombre}</li>
        <li>NIF: {TITULAR.nif}</li>
        {TITULAR.domicilio && <li>Domicilio: {TITULAR.domicilio}</li>}
        <li>Email: <Email /></li>
      </ul>

      <h2>Qué es Precio Pagado</h2>
      <p>Una web gratuita que recopila precios de servicios (talleres, dentistas, veterinarios, reformas, fontanería, electricidad, cerrajeros, mudanzas, funerarias, autoescuelas, calderas y aire acondicionado, peluquería canina, seguros y otros) para que cualquiera pueda saber si el precio que le piden es habitual. Cada precio indica de dónde sale: una factura o presupuesto que ha subido alguien, una reclamación pública, una tarifa publicada, un estudio o una guía de precios.</p>

      <h2>Los precios son orientativos</h2>
      <p>La información de esta web es orientativa y no es asesoramiento profesional. Cada trabajo es distinto: el precio puede cambiar por las piezas, los materiales, la zona, la urgencia o el estado de lo que haya que reparar. Antes de aceptar un presupuesto, pide el desglose y compara. No respondemos de las decisiones que tomes a partir de esta información ni de que los precios de terceros sean exactos o estén actualizados.</p>
      <p>No valoramos a ningún negocio concreto. Los precios se muestran sin el nombre del negocio que emitió la factura.</p>

      <h2>Si subes una factura o un presupuesto</h2>
      <ul>
        <li>Solo puedes subir documentos tuyos o que tengas permiso para compartir, y lo que cuentes debe ser verdad.</li>
        <li>Nos autorizas a publicar, de forma gratuita y sin límite de tiempo, los datos del trabajo: qué se hizo, el precio, el desglose, la zona y la fecha. Nunca publicamos la factura ni tus datos personales. Cómo los tratamos está en la <a href={url('privacidad')}>política de privacidad</a>.</li>
        <li>Podemos no publicar, corregir o retirar un envío si parece falso, si no cuadra con la factura o si incluye datos de otras personas.</li>
        <li>No está permitido usar la web para dañar a un negocio, enviar contenido falso de forma masiva ni para cualquier fin ilegal.</li>
      </ul>

      <h2>Propiedad intelectual</h2>
      <p>El diseño, los textos y el código de la web son del titular. La recopilación de precios está a disposición de cualquiera para consulta personal; para usarla de forma comercial o masiva (por ejemplo, copiando la base de datos), escríbenos antes. Las fuentes enlazadas pertenecen a sus autores. El mapa usa datos del Instituto Geográfico Nacional.</p>

      <h2>Enlaces a otras webs</h2>
      <p>Enlazamos a la fuente de cada precio para que puedas comprobarlo. No controlamos esas webs ni respondemos de su contenido.</p>

      <h2>Ley aplicable</h2>
      <p>Estas condiciones se rigen por la ley española. Si eres consumidor, para cualquier conflicto serán competentes los juzgados de tu domicilio.</p>
    </Marco>
  )
}

export function Privacidad() {
  return (
    <Marco titulo="Política de privacidad">
      <p>Aquí te contamos qué datos tratamos, para qué y qué derechos tienes, según el Reglamento General de Protección de Datos (RGPD) y la Ley Orgánica 3/2018 (LOPDGDD). Lo resumimos en una frase: solo publicamos precios, nunca a personas.</p>

      <h2>Responsable</h2>
      <ul>
        <li>{TITULAR.nombre}, NIF {TITULAR.nif}</li>
        {TITULAR.domicilio && <li>Domicilio: {TITULAR.domicilio}</li>}
        <li>Email para cualquier asunto de privacidad: <Email /></li>
      </ul>

      <h2>Qué datos tratamos</h2>
      <ul>
        <li><b>La factura o presupuesto que subes.</b> Puede incluir datos personales: tu nombre, DNI, dirección, matrícula o teléfono, además de los del negocio. Te recomendamos taparlos antes de subirla si puedes, pero no hace falta: no los publicamos nunca.</li>
        <li><b>«Tus seguros, según tu vida»:</b> tus respuestas (cómo vives y lo que pagas de cada seguro) se guardan solo en tu navegador. Si marcas «Sumar lo que pago», guardamos de forma anónima cada seguro con su compañía, lo que pagas al año, la modalidad, dónde lo contrataste y datos aproximados (tu edad en tramos de 5 años, tu provincia, con quién vives y tu tipo de vivienda), sin nombre, email ni número de póliza; los usamos para estadísticas públicas que solo enseñan grupos de al menos 3 personas, y los que vienen de un recibo leído se publican como precio pagado, igual que una factura. Si lo cuentas con tus palabras o haces una pregunta, ese texto se envía a la IA para entenderlo y no se guarda. Si subes un recibo o una póliza, se lee y se olvida. Para tu resumen solo enviamos respuestas cerradas y cifras, nunca tu nombre ni el número de póliza.</li>
        <li><b>Lo que escribes en el formulario:</b> sector, trabajos, precios, desglose, provincia, municipio, fecha y, si lo eliges, un comentario para revisión.</li>
        <li><b>Datos técnicos mínimos:</b> para evitar abusos limitamos cuántas facturas se pueden leer por hora desde una misma conexión. Para eso guardamos durante unas horas un código derivado de tu dirección IP (no la IP en sí).</li>
        <li><b>Protección contra abusos (reCAPTCHA de Google):</b> para comprobar que las subidas y búsquedas vienen de una persona usando esta web y no de un programa automático, usamos Firebase App Check con reCAPTCHA Enterprise (Google). Funciona en segundo plano, sin pedirte nada, y Google recibe datos técnicos de tu navegador para hacer esa comprobación. Base: nuestro interés legítimo en proteger el servicio. Está sujeto a la <a className="underline" href="https://policies.google.com/privacy" target="_blank" rel="noopener">política de privacidad de Google</a>.</li>
        <li><b>Tu email, si quieres seguir tu factura:</b> para mandarte el enlace a su página, avisarte cuando se publique y, si nos lo pides más adelante, mandarte los enlaces a todas tus facturas. Guardamos el email solo hasta avisarte de la publicación; después nos quedamos con una huella cifrada (no se puede saber de qué email viene) que solo sirve para encontrar tus facturas cuando vuelves a escribirlo.</li>
        <li><b>Tu email, solo si pides un aviso:</b> cuando haya precios de un trabajo, cuando alguien pague menos de la cifra que elijas (con el trabajo, esa cifra y, si la eliges, la provincia) o para recordarte subir la factura pasados 7, 14 o 30 días (con el trabajo y la fecha elegida).</li>
        <li><b>Si nos mandas una factura por email (a hola@preciopagado.es):</b> el correo con su adjunto y tu dirección de email. Leemos la factura igual que si la subieras en la web, te contestamos con el resultado y te avisamos cuando se publique. Tu email se borra al avisarte; el correo y la factura, como en el resto de envíos.</li>
        <li><b>Tu email, si te suscribes al Índice mensual:</b> solo para mandarte el boletín una vez al mes. Pedimos que lo confirmes con un enlace y puedes darte de baja con un clic desde cualquier boletín; al hacerlo borramos tu dirección. Si no confirmas en 7 días, también se borra.</li>
        <li><b>Estadísticas de uso anónimas.</b> Contamos qué se hace en la web (visitas, comprobaciones, resultados compartidos, envíos), desde qué web o red social llegas, la sección y si usas móvil. Si buscas algo que aún no tenemos, o nos pides un sector, guardamos ese texto (recortado y sin números ni emails) para decidir qué añadir. No escribas ahí datos personales. Si el buscador no entiende lo que escribes, envía solo ese texto a la IA de Anthropic para saber qué trabajo buscas; no se guarda con nada que te identifique. No usamos cookies ni identificadores, no guardamos tu IP y no podemos relacionar unos registros con otros ni contigo.</li>
        {GA_ID && <li><b>Google Analytics, solo si lo aceptas.</b> Si aceptas las cookies de análisis, Google Analytics (Google Ireland Ltd.) registra las páginas que visitas y lo que haces en la web, con un identificador en una cookie, para saber cuánta gente entra. No lo usamos para publicidad y tenemos desactivadas las señales de Google y la personalización de anuncios. Google puede tratar datos en Estados Unidos, al amparo del Marco de Privacidad de Datos UE-EE. UU. Base: tu consentimiento, que puedes retirar cuando quieras en «Configurar cookies», al pie de la web.</li>}
      </ul>
      <p>No pedimos registro ni teléfono, y el email solo si quieres un aviso. No usamos tus datos para publicidad ni los vendemos.</p>

      <h2>Para qué y con qué base legal</h2>
      <ul>
        <li><b>Leer la factura y publicar los precios sin datos personales.</b> Base: tu consentimiento, que das al marcar la casilla del formulario. Puedes retirarlo cuando quieras.</li>
        <li><b>Comprobar que el envío es real y cuadra con la factura,</b> y revisarlo a mano si hace falta. Base: tu consentimiento y nuestro interés legítimo en que los precios publicados sean fiables.</li>
        <li><b>Avisarte por email</b> cuando haya precios del trabajo que elegiste, cuando alguien pague menos de tu cifra o, si lo pides, para recordarte subir la factura del trabajo que comprobaste. Los emails se envían con Resend (proveedor de envío de correo). Base: tu consentimiento, que das al pedir el aviso. Te mandamos ese aviso y nada más.</li>
        <li><b>Mandarte el Índice mensual</b> si te suscribes. Base: tu consentimiento, que das al suscribirte y confirmar. Puedes retirarlo cuando quieras con el enlace de baja.</li>
        <li><b>Saber cómo se usa la web y mejorarla,</b> con las estadísticas anónimas. Base: interés legítimo. Como no identifican a nadie, no necesitan tu consentimiento.</li>
        <li><b>Seguridad y prevención de abusos</b> (límite de lecturas por hora y detección de facturas repetidas). Base: interés legítimo.</li>
      </ul>

      <h2>Qué se publica</h2>
      <p>Solo los datos del trabajo: qué se hizo, el precio con IVA, el desglose de piezas y mano de obra, el tipo de negocio (por ejemplo, taller oficial o independiente), la provincia, una zona aproximada que junta precios de al menos 3 negocios distintos (nunca el municipio exacto: para formar las zonas guardamos, sin publicarlos, el municipio del negocio y una huella cifrada de su nombre que solo sirve para contar negocios distintos) y el mes y el año. Nunca publicamos la factura, tu nombre, tu DNI, tu dirección, la matrícula ni el nombre del negocio.</p>

      <h2>Quién nos ayuda a tratar los datos</h2>
      <p>Usamos proveedores que actúan como encargados del tratamiento, con contrato y garantías según el RGPD:</p>
      <ul>
        <li><b>Google (Firebase)</b>: alojamiento de la web, base de datos y almacenamiento de las facturas. Los datos se guardan en servidores de la Unión Europea; Google puede acceder desde fuera de la UE con las garantías del Marco de Privacidad de Datos UE-EE. UU. y cláusulas contractuales tipo.</li>
        <li><b>Anthropic</b>: su inteligencia artificial (Claude) lee la factura para rellenar el formulario. La factura se envía a sus servidores en EE. UU. solo para esa lectura. También lee, si los usas, el texto y los recibos de «Tus seguros» (sin guardarlos) y el Estado de comisiones de tu banco si lo subes en «¿Cuánto te cobra tu banco?»: ese documento no se guarda (y si lo subes desde «Subir», se borra nada más leerlo); solo se leen las comisiones y se ignoran tu nombre y tu número de cuenta, con cláusulas contractuales tipo. Según sus condiciones para empresas, no usa estos datos para entrenar sus modelos.</li>
        <li><b>Resend.</b> Para enviar los emails que pides (avisos, seguimiento de facturas, boletín) y para recibir las facturas que nos mandas por email. Está en Estados Unidos y la transferencia se ampara en cláusulas contractuales tipo. Solo recibe tu email y el texto del aviso.</li>
      </ul>
      <p>No cedemos tus datos a nadie más, salvo obligación legal.</p>

      <h2>Nuestros vídeos en YouTube, Instagram y TikTok</h2>
      <p>Publicamos vídeos con precios en nuestros propios canales. Para subirlos a YouTube usamos los Servicios de API de YouTube, solo para publicar en el canal de Precio Pagado: no accedemos a datos de otras cuentas de YouTube ni de quien ve los vídeos. Al usar YouTube aceptas sus <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">Condiciones del servicio</a>, y Google trata los datos según su <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Política de privacidad</a>. Los vídeos no contienen datos personales de nadie, ni nombres de negocios. Quien administra el canal puede retirar el acceso en cualquier momento desde <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer">los permisos de su cuenta de Google</a>.</p>
      <p><b>Qué datos de YouTube guardamos y cómo se eliminan.</b> No leemos ni guardamos datos de YouTube: ni de usuarios, ni de espectadores, ni estadísticas. Lo único que conservamos es el permiso de subida del canal de Precio Pagado (un token de acceso), guardado cifrado como secreto en nuestros sistemas y usado solo para subir nuestros vídeos. Si se retira el acceso desde la cuenta de Google, el token deja de funcionar y lo borramos en un plazo máximo de 7 días. Para cualquier petición sobre estos datos, escribe a <Email />.</p>
      <p><b>TikTok.</b> Para publicar nuestros vídeos en la cuenta de TikTok de Precio Pagado usamos la Content Posting API de TikTok, con el permiso que da esa cuenta (Login Kit). Solo guardamos los códigos de acceso de nuestra propia cuenta y, para mostrar la pantalla de publicar, su nombre, foto y opciones de privacidad. No leemos ni guardamos datos de otros usuarios ni de quien ve los vídeos. Cada vídeo se publica solo cuando lo confirmamos a mano. Puedes leer las <a href="https://www.tiktok.com/legal/page/eea/terms-of-service/es" target="_blank" rel="noreferrer" className="underline">condiciones</a> y la <a href="https://www.tiktok.com/legal/page/eea/privacy-policy/es" target="_blank" rel="noreferrer" className="underline">política de privacidad</a> de TikTok. Desconectar la cuenta desde nuestro panel borra esos códigos al momento.</p>

      <h2>Cuánto tiempo los guardamos</h2>
      <ul>
        <li><b>La factura original y su lectura automática:</b> 30 días desde que la envías, para poder revisar el envío o resolver dudas. Si está en revisión, hasta que se resuelva (como mucho 12 meses). Si la subes pero no llegas a enviarla, 2 días. Después se borran automáticamente.</li>
        <li><b>Un presupuesto que subes solo para revisarlo:</b> se lee igual, no se publica nada y se borra a los 2 días.</li>
        <li><b>Los precios publicados</b> (sin datos personales): de forma indefinida, porque son el contenido de la web.</li>
        <li><b>El código para limitar abusos:</b> unas horas.</li>
        <li><b>Las estadísticas anónimas:</b> un máximo de 24 meses.</li>
        <li><b>Tu email para el aviso:</b> hasta que te lo enviemos o nos pidas la baja, y como mucho 24 meses.</li>
        <li><b>Tu email para seguir tu factura:</b> hasta que te avisemos de que está publicada (o la descartemos), o nos pidas la baja. La huella cifrada, como mucho 24 meses.</li>
        <li><b>Tu email para el recordatorio de subir la factura:</b> hasta que te lo enviemos (7, 14 o 30 días, según elijas) o nos pidas la baja, y como mucho 90 días.</li>
        <li><b>Tu email para el aviso del fin de la garantía o de la ITV:</b> junto con la fecha y, si lo escribes, qué compraste, hasta que te enviemos el aviso (un mes antes de esa fecha) o nos pidas la baja. Si la fecha ya ha pasado, se borra sin enviarlo.</li>
        <li><b>Tu email para el aviso de renovación del seguro:</b> junto con el tipo de seguro y el mes en que renueva, hasta que te enviemos el aviso (unas semanas antes de ese mes) o nos pidas la baja. Si el mes ya ha pasado, se borra sin enviarlo.</li>
      </ul>

      <h2>Tus derechos</h2>
      <p>Puedes pedir acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad, y retirar tu consentimiento en cualquier momento, escribiendo a <Email /> e indicando el número de ticket que te mostramos al enviar (o la fecha y el importe de la factura). Si retiras el consentimiento, borraremos la factura y los precios que vengan de ella. Para darte de baja de un aviso basta con responder al email o escribirnos.</p>
      <p>Si crees que no hemos atendido bien tu petición, puedes reclamar ante la Agencia Española de Protección de Datos (<a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer">aepd.es</a>).</p>

      <h2>Menores</h2>
      <p>La web no está pensada para menores de 14 años, que no deben subir facturas.</p>

      <h2>Datos de otras personas</h2>
      <p>Si subes una factura con datos de otra persona (por ejemplo, de un familiar), asegúrate de que está de acuerdo. En cualquier caso, esos datos tampoco se publican.</p>
    </Marco>
  )
}

export function Cookies() {
  return (
    <Marco titulo="Política de cookies">
      {GA_ID ? <>
        <h2>Qué cookies usamos</h2>
        <p>Solo una clase, y solo si la aceptas: las de <b>Google Analytics</b>, para saber cuánta gente entra y qué páginas mira. Mientras no aceptes, no se carga nada de Google Analytics. No usamos cookies de publicidad ni de redes sociales.</p>
        <p>Aparte, como protección técnica contra abusos, reCAPTCHA de Google puede usar almacenamiento en tu navegador para comprobar que eres una persona. Es necesario para que el servicio funcione con seguridad, por eso no depende del aviso de cookies.</p>
        <ul>
          <li><b>_ga</b>: distingue a un visitante de otro. Dura 2 años. De Google.</li>
          <li><b>_ga_{GA_ID.replace(/^G-/, '')}</b>: guarda el estado de la visita. Dura 2 años. De Google.</li>
        </ul>
        <p>Para recordar tu decisión guardamos en tu navegador si aceptaste o no (pp-cookies). Puedes cambiarla cuando quieras: <button type="button" onClick={abrirAvisoCookies} className="font-medium underline underline-offset-4">configurar cookies</button>. Si las rechazas, la web funciona exactamente igual.</p>
      </> : <>
        <h2>No usamos cookies</h2>
        <p>Precio Pagado no instala cookies propias ni de terceros: ni de análisis, ni de publicidad, ni de redes sociales. Por eso no te mostramos ningún aviso para aceptarlas.</p>
      </>}

      <h2>Lo que guardamos en tu navegador cuando nos lo pides</h2>
      <p>Algunas funciones guardan datos solo en tu navegador, sin cookies y sin enviarlos a ningún sitio, porque tú lo pides: el tema claro u oscuro que elijas (pp-tema), tus respuestas de «Tus seguros» y, si al comprobar un precio pulsas «Recuérdamelo cuando vuelva», el trabajo y el precio que miraste (pp-pendientes), para preguntarte días después si al final lo pagaste. Se borra al contestar o a los 60 días, y puedes borrarlo cuando quieras desde los ajustes de tu navegador.</p>

      <h2>Cómo contamos las visitas</h2>
      <p>Para saber qué funciona, contamos de forma anónima lo que pasa en la web: visitas, comprobaciones, resultados compartidos y envíos, junto con la web o red social desde la que llegas y si usas móvil. Esto se hace siempre sin cookies y sin identificadores, así que no se puede saber quién eres ni unir tus visitas. Más detalle en la <a href={url('privacidad')}>política de privacidad</a>.</p>

      <h2>Conexiones con terceros</h2>
      <ul>
        <li><b>Tipografías de Google Fonts.</b> Para mostrar las letras de la web, tu navegador las descarga de los servidores de Google, que reciben tu dirección IP como en cualquier conexión. No instalan cookies.</li>
        <li><b>Firebase (Google).</b> La web y los precios publicados se sirven desde Firebase. Cuando subes una factura, se envía a Firebase para guardarla y leerla. Lo explicamos en la <a href={url('privacidad')}>política de privacidad</a>.</li>
      </ul>

      <h2>Si esto cambia</h2>
      <p>Si en el futuro añadimos cookies que no sean técnicas, actualizaremos esta página y te pediremos permiso antes de instalarlas.</p>
      <p>Para cualquier duda: <Email />.</p>
    </Marco>
  )
}
