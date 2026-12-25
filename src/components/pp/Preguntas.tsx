import { Plus } from 'lucide-react'
import { TITULAR } from './Legal'

type P = { p: string; r: React.ReactNode; tema: 'datos' | 'precios' | 'uso' }
const Email = () => <a href={`mailto:${TITULAR.email}`}>{TITULAR.email}</a>

export const TEMAS = [['datos', 'Tus datos'], ['precios', 'Los precios'], ['uso', 'Cómo se usa']] as const

export const PREGUNTAS: P[] = [
  { tema: 'datos', p: '¿Qué pasa con mi factura cuando la subo?', r: <>Una inteligencia artificial la lee y rellena el formulario por ti. Tú lo revisas y lo corriges si hace falta. Después se publica solo el trabajo: qué se hizo, el precio con IVA, el desglose, el tipo de negocio, la zona aproximada y el mes. La zona junta precios de al menos 3 negocios distintos, así que nunca señala a uno. La factura en sí no se publica nunca.</> },
  { tema: 'datos', p: '¿Y si subo un presupuesto para revisarlo?', r: <>Lo leemos igual que una factura y comparamos cada trabajo con lo que paga la gente, pero no publicamos nada. El archivo se borra solo a los 2 días.</> },
  { tema: 'datos', p: '¿Se publica mi nombre, mi matrícula o el nombre del negocio?', r: <>No. Nunca publicamos tu nombre, DNI, dirección, teléfono, matrícula ni el nombre del negocio. Si quieres, puedes tapar esos datos antes de subirla, pero no hace falta.</> },
  { tema: 'datos', p: '¿Quién puede ver la factura?', r: <>Nadie desde la web. Se guarda en servidores de Google (Firebase) en la Unión Europea, la lee la IA de Anthropic y, solo si algo no cuadra, la reviso yo a mano. A los 30 días se borra sola (si está en revisión, cuando se resuelve).</> },
  { tema: 'datos', p: '¿Puedo borrar lo que he subido?', r: <>Sí. Escribe a <Email /> con el número de ticket que te damos al enviar (o la fecha y el importe de la factura) y borro la factura y los precios que salieron de ella.</> },
  { tema: 'datos', p: '¿Tengo que registrarme o dar mi email?', r: <>No. Comprobar un presupuesto y subir una factura es gratis y sin registro. Solo te pedimos el email si quieres que te avisemos cuando haya precios de un trabajo concreto, y puedes darte de baja cuando quieras.</> },
  { tema: 'precios', p: '¿De dónde salen los precios?', r: <>De facturas que sube la gente, de tarifas que los negocios publican, de baremos de seguros, de clínicas universitarias o convenios, de estudios y de guías de precios. Cada tipo se muestra por separado y cada precio enlaza a su fuente: nunca los mezclamos.</> },
  { tema: 'precios', p: '¿Cómo decidís si un precio es caro?', r: <>Lo comparamos con lo que se ha pagado por ese mismo trabajo. Si está entre los más baratos (el 25 % más bajo) es buen precio; si está en la mitad central, lo habitual; si es más caro que 3 de cada 4 casos, caro. Con menos de 5 precios te avisamos de que aún hay pocos casos.</> },
  { tema: 'precios', p: '¿Y si alguien sube precios falsos?', r: <>Cada envío tiene que traer la factura, y el total que escribes tiene que cuadrar con el que lee la IA. Las facturas repetidas se bloquean y los importes fuera de lo normal no se publican solos: pasan a revisión.</> },
  { tema: 'precios', p: '¿Los precios son exactos para mi caso?', r: <>Son orientativos. El precio cambia con el modelo de coche, el material, la zona o la urgencia. Úsalos para saber si un presupuesto se sale de lo normal y para preguntar por el desglose, no como un precio cerrado.</> },
  { tema: 'uso', p: '¿Qué puedo subir?', r: <>Facturas y presupuestos de cualquier sector. También recibos y pólizas de seguro: en «Tus seguros» te decimos cuáles necesitas y si pagas de más. Reconocemos qué es y te decimos qué hacer: si el precio es normal y qué puedes hacer.</> },
  { tema: 'uso', p: '¿Puedo mandar la factura por email?', r: <>Sí. Reenvía el correo con la factura adjunta (PDF o foto) a <a href="mailto:hola@preciopagado.es" className="font-medium underline">hola@preciopagado.es</a>. La leemos igual que si la subieras aquí, quitamos tus datos y los del negocio, y te contestamos en un par de minutos con lo que hemos leído. Te volvemos a escribir cuando se publique. Puedes mandar varias en el mismo correo.</> },
  { tema: 'uso', p: '¿Vendéis seguros o cuentas bancarias?', r: <>No. No vendemos nada ni cobramos de aseguradoras ni bancos, así que no empujamos a ninguno. Te explicamos lo que suele costar cada cosa y qué mirar, y la decisión es tuya.</> },
  { tema: 'uso', p: 'No encuentro mi trabajo o no hay precios', r: <>Pide que te avisemos cuando haya precios o, cuando lo pagues, sube la factura: así lo abrimos para la siguiente persona. Si es un sector que no tenemos, búscalo igual o pídelo en «¿Echas en falta un sector?»: lo que más se pide es lo próximo que añadimos.</> },
  { tema: 'uso', p: '¿Puedo mandar el presupuesto desde WhatsApp?', r: <>En Android, sí. Abre la web en Chrome y elige «Instalar la app» (en el menú o en el aviso que sale abajo). Después, en WhatsApp o en la galería, mantén pulsada la foto o el PDF, toca Compartir y elige Precio Pagado: te preguntamos si es un presupuesto o una factura y la abrimos. En iPhone Safari todavía no lo permite: guarda la foto y súbela desde la web.</> },
  { tema: 'uso', p: 'Tengo un negocio. ¿Puedo aparecer o corregir algo?', r: <>Ningún negocio paga por aparecer ni puede quitar precios. Si ves un error en una tarifa publicada o quieres que enlacemos la tuya, escríbeme a <Email />.</> },
]

export function ListaPreguntas({ temas, abierta }: { temas?: P['tema'][]; abierta?: number }) {
  const lista = temas ? PREGUNTAS.filter(x => temas.includes(x.tema)) : PREGUNTAS
  return (
    <ul className="divide-y divide-[#e9dfcf] border-y border-[#e9dfcf]">
      {lista.map((x, i) => (
        <li key={x.p}>
          <details open={i === abierta} className="group">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-5 text-[18px] font-semibold leading-snug outline-none focus-visible:underline [&::-webkit-details-marker]:hidden">
              {x.p}<Plus className="mt-1 h-5 w-5 shrink-0 transition-transform group-open:rotate-45" aria-hidden />
            </summary>
            <div className="-mt-1 max-w-2xl pb-6 text-[16px] leading-[1.65] text-[#5f594d] [&_a]:font-medium [&_a]:text-azul [&_a]:underline [&_a]:underline-offset-4">{x.r}</div>
          </details>
        </li>
      ))}
    </ul>
  )
}
