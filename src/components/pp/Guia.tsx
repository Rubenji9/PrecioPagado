// Guía de un trabajo: lo que hay que saber antes de pagar (qué entra en el precio, de qué depende, señales de que
// te cobran de más, qué preguntar, tus derechos y preguntas frecuentes). El texto viene de src/data/guias.json;
// las cifras las pone la cabecera de la página con los datos del momento. Las preguntas usan <details>, así que
// las respuestas están en la página aunque estén plegadas (Google las lee igual).
import { AlertTriangle, BadgeCheck, ChevronDown, CircleHelp, ExternalLink, FileUp, ListChecks, Scale, SearchCheck } from 'lucide-react'
import { derechosDe, mesTexto, type Guia } from '@/lib/guias'
import { preguntaDeTrabajo } from '@/lib/esnormal'
import { ir, url } from '@/lib/ruta'
import { cn } from '@/lib/utils'

const H2 = ({ children, icono }: { children: React.ReactNode; icono?: React.ReactNode }) =>
  <h2 className="flex items-center gap-2 text-[22px] font-semibold leading-tight sm:text-[24px]">{icono}{children}</h2>

export function GuiaTrabajo({ g, sector, nombre, otras = [], k }: { g: Guia; sector: string; nombre: string; otras?: { k: string; nombre: string }[]; k?: string }) {
  const sec = derechosDe(sector), pregunta = k ? preguntaDeTrabajo(sector, k) : null
  const fuentes = [...g.fuentes, ...(sec?.fuentes ?? []).filter(x => !g.fuentes.some(y => y.u === x.u))]
  return (
    <section aria-label={`Guía: ${g.titulo}`} className="mx-auto max-w-[1200px] px-4 pb-4 pt-8 sm:px-8">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <article className="pp-guia min-w-0 max-w-[720px] text-azul">
          <p className="text-[17px] leading-[1.65] text-[#4a4538]">{g.intro}</p>

          <div className="mt-9"><H2>Qué entra en el precio</H2>
            <ul className="mt-4 space-y-2.5">{g.incluye.map(x => <li key={x} className="flex gap-3 text-[16px] leading-relaxed"><span aria-hidden className="mt-[11px] h-1.5 w-1.5 shrink-0 rounded-full bg-melocoton" />{x}</li>)}</ul>
          </div>

          <div className="mt-10"><H2>De qué depende que pagues más o menos</H2>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">{g.depende.map(([t, d]) => (
              <div key={t} className="rounded-[18px] bg-white p-4 ring-1 ring-[#eadfce]"><dt className="text-[15.5px] font-semibold">{t}</dt><dd className="mt-1 text-[14.5px] leading-relaxed text-[#5f594d]">{d}</dd></div>))}
            </dl>
          </div>

          <div className="mt-10"><H2 icono={<AlertTriangle className="h-5 w-5 text-[#c0702f]" />}>Señales de que te pueden estar cobrando de más</H2>
            <ul className="mt-4 space-y-2.5">{g.caro.map(x => <li key={x} className="flex gap-3 rounded-[14px] bg-[#fbf1e6] px-4 py-3 text-[15.5px] leading-relaxed dark:bg-[#2a2219]">{x}</li>)}</ul>
          </div>

          <div className="mt-10"><H2 icono={<ListChecks className="h-5 w-5" />}>Qué preguntar antes de aceptar el presupuesto</H2>
            <ul className="mt-4 space-y-2.5">{g.preguntas.map(x => <li key={x} className="flex gap-3 text-[16px] leading-relaxed"><BadgeCheck aria-hidden className="mt-1 h-[18px] w-[18px] shrink-0 text-[#2f7d58]" />{x}</li>)}</ul>
            <a href="/comparar-presupuestos" className="mt-4 flex items-center gap-3 rounded-[16px] bg-white px-4 py-3.5 ring-1 ring-[#eadfce] hover:ring-azul/30"><Scale aria-hidden className="h-5 w-5 shrink-0" /><span className="text-[15px] leading-snug"><b className="font-semibold">¿Tienes varios presupuestos?</b> Súbelos y te decimos cuál conviene.</span></a>
          </div>

          {g.faq.length > 0 && <div className="mt-10"><H2>Preguntas frecuentes</H2>
            <div className="mt-4 overflow-hidden rounded-[22px] bg-white ring-1 ring-[#eadfce]">{g.faq.map((q, i) => (
              <details key={q.p} open={i === 0} className="group border-t border-dashed border-[#e3d8c6] first:border-t-0 open:bg-[#fcf9f4]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[16px] font-semibold leading-snug [&::-webkit-details-marker]:hidden">{q.p}<ChevronDown aria-hidden className="h-5 w-5 shrink-0 text-[#8a7f6e] transition-transform group-open:rotate-180" /></summary>
                <p className="px-5 pb-5 text-[15.5px] leading-relaxed text-[#4a4538]">{q.r}</p>
              </details>))}
            </div>
          </div>}

          {otras.length > 0 && <nav aria-label="Otras guías" className="mt-10">
            <h2 className="text-[16px] font-semibold">Otras guías de precios</h2>
            <ul className="mt-3 flex flex-wrap gap-2">{otras.map(o => <li key={o.k}><a href={`/${sector}/${o.k}`} className="inline-flex h-9 items-center rounded-full bg-white px-3.5 text-[14px] ring-1 ring-[#eadfce] hover:ring-azul/30">{o.nombre}</a></li>)}</ul>
          </nav>}

          <p className="mt-8 text-[13.5px] leading-relaxed text-[#8a7f6e]">Texto revisado en {mesTexto(g.revisado)}. Las cifras de esta página se recalculan solas con cada precio nuevo. Es información general: para tu caso, pide siempre presupuesto por escrito.</p>
        </article>

        <aside className="space-y-4">
          {sec && sec.derechos.length > 0 && <div className="rounded-[22px] bg-white p-5 ring-1 ring-[#eadfce]">
            <h2 className="flex items-center gap-2 text-[16px] font-semibold"><Scale className="h-[18px] w-[18px]" />Tus derechos</h2>
            <ul className="mt-3 space-y-2 text-[14.5px] leading-relaxed text-[#4a4538]">{sec.derechos.map(x => <li key={x} className="flex gap-2.5"><span aria-hidden className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-azul/40" />{x}</li>)}</ul>
          </div>}
          <div className="rounded-[22px] bg-azul p-5 text-suave">
            <p className="text-[16.5px] font-semibold leading-snug">¿Ya lo has pagado?</p>
            <p className="mt-1 text-[14px] leading-relaxed text-suave/70">Sube la factura de {nombre.toLowerCase()}: le sirve de referencia al siguiente y ves al momento si pagaste bien.</p>
            <button onClick={() => ir('subir')} className="pildora mt-4 h-11 gap-2 bg-melocoton px-5 text-[14.5px] font-semibold text-azul hover:bg-[#f4b98f]"><FileUp className="h-4 w-4" />Subir mi factura</button>
          </div>
          {pregunta && <a href={url(`es-normal/${pregunta.slug}`)} className="flex items-center gap-2.5 rounded-[18px] bg-white px-4 py-3.5 text-[14.5px] leading-snug ring-1 ring-[#eadfce] hover:ring-azul/30"><CircleHelp aria-hidden className="h-[18px] w-[18px] shrink-0" /><span><b className="font-semibold">¿Ya te lo han cobrado?</b> Mira si es normal lo que pagaste.</span></a>}
          <a href="#todos-los-precios" className="flex items-center gap-2.5 rounded-[18px] bg-white px-4 py-3.5 text-[14.5px] font-medium ring-1 ring-[#eadfce] hover:ring-azul/30"><SearchCheck className="h-[18px] w-[18px]" />Ver cada precio con su fuente</a>
          {fuentes.length > 0 && <div className="rounded-[22px] p-1">
            <h2 className="text-[13.5px] font-semibold text-[#6b6455]">Fuentes del texto</h2>
            <ul className="mt-2 space-y-1.5">{fuentes.map(x => <li key={x.u}><a href={x.u} target="_blank" rel="noopener noreferrer" className={cn('inline-flex items-start gap-1 text-[13.5px] leading-snug text-azul/80 underline decoration-azul/25 underline-offset-2 hover:text-azul')}>{x.t}<ExternalLink aria-hidden className="mt-[3px] h-3 w-3 shrink-0" /></a></li>)}</ul>
          </div>}
        </aside>
      </div>
    </section>
  )
}
