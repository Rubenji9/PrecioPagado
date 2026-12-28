import { Plus } from 'lucide-react'
import * as Acordeon from '@radix-ui/react-accordion'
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

// Preguntas en acordeón «más-menos» (a partir de «Table w/ plus-minus» de Origin UI, 21st.dev) con nuestro toque:
// una sola ficha blanca con separadores de ticket, el + que se convierte en − y gira, una franja melocotón
// que crece en la pregunta abierta y la respuesta que se despliega y aparece después.
export function ListaPreguntas({ temas, abierta = 0 }: { temas?: P['tema'][]; abierta?: number }) {
  const lista = temas ? PREGUNTAS.filter(x => temas.includes(x.tema)) : PREGUNTAS
  return (
    <Acordeon.Root type="single" collapsible defaultValue={String(abierta)} className="overflow-hidden rounded-[24px] bg-white ring-1 ring-[#EADFCE]">
      {lista.map((x, i) => (
        <Acordeon.Item key={x.p} value={String(i)} className="pp-pregunta group/p relative border-t border-dashed border-[#E3D8C6] first:border-t-0 data-[state=open]:bg-[#FCF9F4]" style={{ ['--i' as string]: i }}>
          <span aria-hidden className="absolute inset-y-0 left-0 w-[3px] origin-top scale-y-0 bg-melocoton transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] group-data-[state=open]/p:scale-y-100" />
          <Acordeon.Header className="flex">
            <Acordeon.Trigger className="group/t flex flex-1 items-center justify-between gap-5 px-5 py-[18px] text-left text-[16.5px] font-semibold leading-snug text-azul outline-none transition-colors hover:text-noche focus-visible:bg-[#F6F0E6] sm:px-7 sm:py-5 sm:text-[17.5px]">
              {x.p}
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#F6F0E6] text-azul ring-1 ring-[#EADFCE] transition-[background-color,color,box-shadow,transform] duration-300 group-hover/t:ring-azul/30 group-data-[state=open]/t:bg-azul group-data-[state=open]/t:text-white group-data-[state=open]/t:ring-azul">
                <Plus size={17} strokeWidth={2.2} aria-hidden className="transition-transform duration-500 ease-[cubic-bezier(.3,1.4,.5,1)] group-data-[state=open]/t:rotate-180 [&>path:last-child]:origin-center [&>path:last-child]:transition-[transform,opacity] [&>path:last-child]:duration-300 group-data-[state=open]/t:[&>path:last-child]:rotate-90 group-data-[state=open]/t:[&>path:last-child]:opacity-0" />
              </span>
            </Acordeon.Trigger>
          </Acordeon.Header>
          <Acordeon.Content className="pp-respuesta overflow-hidden">
            <div className="pp-respuesta-texto max-w-2xl px-5 pb-6 pr-16 text-[15.5px] leading-[1.7] text-[#5f594d] sm:px-7 sm:pr-20 sm:text-[16px] [&_a]:font-medium [&_a]:text-azul [&_a]:underline [&_a]:underline-offset-4">{x.r}</div>
          </Acordeon.Content>
        </Acordeon.Item>
      ))}
    </Acordeon.Root>
  )
}
