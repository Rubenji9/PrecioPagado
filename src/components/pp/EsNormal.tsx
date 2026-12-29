// «¿Es normal lo que me han cobrado por…?»: una página por pregunta, con la respuesta en la primera frase (cifra,
// cuántos precios y de cuándo), a partir de cuánto es caro, cuándo es normal que salga más caro y cuándo no, casos
// reales con su fuente, qué hacer si ya lo has pagado y tus derechos. Y el índice de todas las preguntas.
// Las preguntas frecuentes usan <details>: las respuestas están en la página aunque estén plegadas.
import { useState } from 'react'
import { AlertTriangle, ArrowRight, BookOpen, ChevronDown, ExternalLink, FileUp, Scale } from 'lucide-react'
import { anoDatos, eurExacto, fichaDe, nombreSectorDe, preguntaDe, preguntas, SI_YA_PAGASTE, textoReclamaciones, veredicto, type EsNormal as Pregunta } from '@/lib/esnormal'
import { derechosDe, guiaDe } from '@/lib/guias'
import { eur, redondo } from '@/lib/datos'
import { ir, url } from '@/lib/ruta'
import { ICONOS_SECTOR } from './comun'
import { LED_FUENTE } from './Led'
import { NoEncontrada } from './NoEncontrada'

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const fecha = (f: string) => { const m = /^(\d{4})(?:-(\d{2}))?/.exec(f); return m ? (m[2] ? `${MESES[+m[2] - 1]} ${m[1]}` : m[1]) : '' }
const lugar = (l: string) => l && !/^(No consta|España)$/.test(l) ? l : ''

const H2 = ({ children, icono, id }: { children: React.ReactNode; icono?: React.ReactNode; id?: string }) =>
  <h2 id={id} className="flex items-center gap-2 text-[22px] font-semibold leading-tight sm:text-[24px]">{icono}{children}</h2>

// La cifra grande de la tarjeta: lo habitual, o la franja si aún hay pocos precios
function Cifra({ v, etiqueta }: { v: string; etiqueta: string }) {
  return (
    <div>
      <p className="text-[13.5px] text-suave/65">{etiqueta}</p>
      <p className="mt-1 whitespace-nowrap text-[44px] leading-none text-melocoton sm:text-[54px]" style={LED_FUENTE}>{v}</p>
    </div>
  )
}

function Comprobar({ e, ejemplo }: { e: Pregunta; ejemplo: string }) {
  const [v, setV] = useState('')
  const n = parseFloat(v.replace(/\./g, '').replace(',', '.'))
  const ok = Number.isFinite(n) && n > 0
  return (
    <form onSubmit={ev => { ev.preventDefault(); if (!ok) { document.getElementById('en-precio')?.focus(); return } ir(`c=${e.sector}.${e.k}.${Math.round(n * 100) / 100}`) }} className="mt-6">
      <label htmlFor="en-precio" className="text-[14.5px] font-medium text-suave/85">¿Cuánto te han cobrado a ti?</label>
      <div className="mt-2 flex gap-2">
        <div className="relative min-w-0 flex-1">
          <input id="en-precio" inputMode="decimal" autoComplete="off" value={v} onChange={x => setV(x.target.value.replace(/[^\d.,]/g, ''))} placeholder={ejemplo}
            className="h-12 w-full rounded-full bg-suave/10 pl-5 pr-10 text-[17px] text-suave outline-none ring-1 ring-suave/20 placeholder:text-suave/40 focus:ring-2 focus:ring-melocoton" />
          <span aria-hidden className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[16px] text-suave/50">€</span>
        </div>
        <button className="pildora h-12 shrink-0 bg-melocoton px-5 text-[15px] font-semibold text-azul hover:bg-[#f4b98f]">Comprobar</button>
      </div>
    </form>
  )
}

export function PaginaEsNormal({ slug }: { slug: string }) {
  const e = preguntaDe(slug), f = e && fichaDe(e)
  if (!e || !f) return <NoEncontrada />
  const v = veredicto(f), sec = derechosDe(e.sector), guia = guiaDe(e.sector, e.k), nombreSector = nombreSectorDe(e)
  const Icono = ICONOS_SECTOR[e.sector], ano = anoDatos(f)
  const h = f.habitual, r = h ?? f.orientativo
  const cifra = v.oficial != null ? { v: eurExacto(v.oficial), etiqueta: `Precio oficial${v.hora}` } : h && !h.pocos ? { v: eur(redondo(h.med)), etiqueta: `Lo habitual${v.hora}` }
    : r ? { v: redondo(r.lo) === redondo(r.hi) ? eur(redondo(r.lo)) : `${redondo(r.lo)}–${eur(redondo(r.hi))}`, etiqueta: `Referencias${v.hora} (aún pocas)` } : null
  const otras = preguntas().filter(x => x.slug !== e.slug).sort((a, b) => +(b.sector === e.sector) - +(a.sector === e.sector)).slice(0, 8)
  return (
    <main className="bg-suave text-azul">
      <section className="mx-auto max-w-[1200px] px-4 pt-8 sm:px-8 sm:pt-12">
        <nav aria-label="Estás en" className="flex flex-wrap items-center gap-x-1.5 text-[14px] text-[#6b6455]">
          <a href={url('es-normal')} className="hover:text-azul">¿Es normal lo que me han cobrado?</a><span aria-hidden>›</span>
          <a href={url(e.sector)} className="inline-flex items-center gap-1.5 hover:text-azul">{Icono && <Icono aria-hidden className="h-4 w-4" />}{nombreSector}</a>
        </nav>
        <h1 className="display mt-4 max-w-[900px] text-[34px] leading-[1.04] sm:text-[52px]">{e.pregunta}</h1>
        <p className="mt-3 max-w-2xl text-[16.5px] leading-relaxed text-[#5f594d]">{e.corta}</p>

        <div className="mt-7 grid gap-6 rounded-[28px] bg-azul p-6 text-suave sm:p-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10">
          <div>
            <p className="text-[13.5px] text-suave/65">La respuesta corta{ano ? `, con precios de ${ano}` : ''}</p>
            <p className="mt-2 text-[19px] font-medium leading-snug sm:text-[22px]">{v.respuesta}</p>
            {v.umbrales.length > 0 && <ul className="mt-5 space-y-2 border-t border-dashed border-suave/20 pt-5">
              {v.umbrales.map(u => <li key={u} className="flex gap-2.5 text-[15.5px] leading-relaxed text-suave/85"><span aria-hidden className="mt-[10px] h-1.5 w-1.5 shrink-0 rounded-full bg-melocoton" />{u}</li>)}
            </ul>}
          </div>
          <div className="lg:border-l lg:border-dashed lg:border-suave/20 lg:pl-10">
            {cifra && <Cifra {...cifra} />}
            <Comprobar e={e} ejemplo={String(redondo((h?.hi ?? r?.hi ?? v.oficial ?? 100) * 1.2))} />
            <p className="mt-3 text-[13px] leading-relaxed text-suave/55">Te decimos si es buen precio, lo habitual o caro, frente a {f.total} precios con su fuente.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-4 pb-16 pt-10 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <article className="min-w-0 max-w-[720px]">
            {v.reclamaciones && <p className="flex gap-3 rounded-[18px] bg-[#fbf1e6] px-4 py-3.5 text-[15.5px] leading-relaxed dark:bg-[#2a2219]"><AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-[#c0702f]" /><span>{textoReclamaciones(v.reclamaciones, v.hora)} No entran en lo habitual: son casos que la gente ha denunciado por cobrarle de más.</span></p>}

            <div className={v.reclamaciones ? 'mt-10' : ''}><H2>Cuándo es normal que salga más caro</H2>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">{e.normal.map(([t, d]) => (
                <div key={t} className="rounded-[18px] bg-white p-4 ring-1 ring-[#eadfce]"><dt className="text-[15.5px] font-semibold">{t}</dt><dd className="mt-1 text-[14.5px] leading-relaxed text-[#5f594d]">{d}</dd></div>))}
              </dl>
            </div>

            <div className="mt-10"><H2 icono={<AlertTriangle className="h-5 w-5 text-[#c0702f]" />}>Cuándo no es normal</H2>
              <ul className="mt-4 space-y-2.5">{e.alarma.map(x => <li key={x} className="rounded-[14px] bg-[#fbf1e6] px-4 py-3 text-[15.5px] leading-relaxed dark:bg-[#2a2219]">{x}</li>)}</ul>
            </div>

            {v.casos.length > 0 && <div className="mt-10"><H2>Precios reales, con su fuente</H2>
              <p className="mt-2 text-[15px] leading-relaxed text-[#5f594d]">Algunos de los {f.total} precios que tenemos, de más barato a más caro.</p>
              <ul className="mt-4 overflow-hidden rounded-[22px] bg-white ring-1 ring-[#eadfce]">{v.casos.map((c, i) => (
                <li key={i} className="flex items-start gap-4 border-t border-dashed border-[#e3d8c6] px-5 py-4 first:border-t-0">
                  <span className="w-[92px] shrink-0 whitespace-nowrap text-[20px] leading-tight" style={LED_FUENTE}>{eurExacto(c.p)}</span>
                  <span className="min-w-0 flex-1 text-[14.5px] leading-snug">
                    <span className="block text-azul">{c.com ? c.trabajo : c.d || c.trabajo}</span>
                    <span className="mt-1 block text-[13.5px] text-[#8a7f6e]">{[c.tipo, lugar(c.l), fecha(c.fe)].filter(Boolean).join(', ')}{c.u ? <> · <a href={c.u} target="_blank" rel="nofollow noopener noreferrer" className="inline-flex items-center gap-0.5 underline decoration-azul/25 underline-offset-2 hover:text-azul">{c.fu || 'Fuente'}<ExternalLink aria-hidden className="h-3 w-3" /></a></> : c.fu ? ` · ${c.fu}` : ''}</span>
                  </span>
                </li>))}
              </ul>
              <a href={url(`${e.sector}/${e.k}`)} className="mt-3 inline-flex items-center gap-1.5 text-[14.5px] font-medium">Ver los {f.total} precios<ArrowRight className="h-4 w-4" /></a>
            </div>}

            <div className="mt-10"><H2>Si ya lo has pagado y crees que es de más</H2>
              <ol className="mt-4 space-y-3">{SI_YA_PAGASTE.map(([t, d], i) => (
                <li key={t} className="flex gap-4 rounded-[18px] bg-white p-4 ring-1 ring-[#eadfce]">
                  <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-azul text-[15px] text-suave" style={LED_FUENTE}>{i + 1}</span>
                  <span><b className="block text-[15.5px] font-semibold">{t}</b><span className="mt-1 block text-[14.5px] leading-relaxed text-[#5f594d]">{d}</span></span>
                </li>))}
              </ol>
            </div>

            <div className="mt-10"><H2>Preguntas frecuentes</H2>
              <div className="mt-4 overflow-hidden rounded-[22px] bg-white ring-1 ring-[#eadfce]">{e.faq.map((q, i) => (
                <details key={q.p} open={i === 0} className="group border-t border-dashed border-[#e3d8c6] first:border-t-0 open:bg-[#fcf9f4]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[16px] font-semibold leading-snug [&::-webkit-details-marker]:hidden">{q.p}<ChevronDown aria-hidden className="h-5 w-5 shrink-0 text-[#8a7f6e] transition-transform group-open:rotate-180" /></summary>
                  <p className="px-5 pb-5 text-[15.5px] leading-relaxed text-[#4a4538]">{q.r}</p>
                </details>))}
              </div>
            </div>

            <nav aria-label="Otras preguntas" className="mt-10">
              <h2 className="text-[16px] font-semibold">Otras preguntas</h2>
              <ul className="mt-3 space-y-1.5">{otras.map(o => <li key={o.slug}><a href={url(`es-normal/${o.slug}`)} className="text-[15px] leading-snug underline decoration-azul/20 underline-offset-[3px] hover:decoration-azul">{o.pregunta}</a></li>)}</ul>
            </nav>

            <p className="mt-8 text-[13.5px] leading-relaxed text-[#8a7f6e]">Las cifras de esta página se recalculan solas con cada precio nuevo. Es información general: para tu caso, pide siempre presupuesto por escrito.</p>
          </article>

          <aside className="space-y-4">
            {sec && sec.derechos.length > 0 && <div className="rounded-[22px] bg-white p-5 ring-1 ring-[#eadfce]">
              <h2 className="flex items-center gap-2 text-[16px] font-semibold"><Scale className="h-[18px] w-[18px]" />Tus derechos</h2>
              <ul className="mt-3 space-y-2 text-[14.5px] leading-relaxed text-[#4a4538]">{sec.derechos.map(x => <li key={x} className="flex gap-2.5"><span aria-hidden className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-azul/40" />{x}</li>)}</ul>
              {sec.fuentes.length > 0 && <ul className="mt-3 space-y-1 border-t border-dashed border-[#e3d8c6] pt-3">{sec.fuentes.map(x => <li key={x.u}><a href={x.u} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-1 text-[13px] leading-snug text-azul/75 underline decoration-azul/25 underline-offset-2 hover:text-azul">{x.t}<ExternalLink aria-hidden className="mt-[3px] h-3 w-3 shrink-0" /></a></li>)}</ul>}
            </div>}
            {guia && <a href={url(`${e.sector}/${e.k}`)} className="flex items-center gap-3 rounded-[18px] bg-white px-4 py-3.5 ring-1 ring-[#eadfce] hover:ring-azul/30"><BookOpen aria-hidden className="h-5 w-5 shrink-0" /><span className="text-[14.5px] leading-snug"><b className="font-semibold">{guia.titulo}</b><span className="block text-[#5f594d]">La guía completa: qué entra en el precio y qué preguntar.</span></span></a>}
            <div className="rounded-[22px] bg-azul p-5 text-suave">
              <p className="text-[16.5px] font-semibold leading-snug">Sube tu factura</p>
              <p className="mt-1 text-[14px] leading-relaxed text-suave/70">Ves al momento si pagaste bien y le sirve de referencia a la próxima persona que se lo pregunte.</p>
              <button onClick={() => ir('subir')} className="pildora mt-4 h-11 gap-2 bg-melocoton px-5 text-[14.5px] font-semibold text-azul hover:bg-[#f4b98f]"><FileUp className="h-4 w-4" />Subir mi factura</button>
            </div>
            <a href={url('comparar-presupuestos')} className="flex items-center gap-3 rounded-[18px] bg-white px-4 py-3.5 ring-1 ring-[#eadfce] hover:ring-azul/30"><Scale aria-hidden className="h-5 w-5 shrink-0" /><span className="text-[14.5px] leading-snug"><b className="font-semibold">¿Aún no has pagado?</b> Compara hasta 3 presupuestos y te decimos cuál conviene.</span></a>
          </aside>
        </div>
      </section>
    </main>
  )
}

// Índice: todas las preguntas, por sector, con la respuesta corta de hoy
export function IndiceEsNormal() {
  const grupos = new Map<string, Pregunta[]>()
  for (const e of preguntas()) if (fichaDe(e)) grupos.set(e.sector, [...(grupos.get(e.sector) ?? []), e])
  return (
    <main className="bg-suave text-azul">
      <section className="mx-auto max-w-[1200px] px-4 pb-6 pt-10 sm:px-8 sm:pt-14">
        <h1 className="display max-w-[900px] text-[38px] leading-[1.02] sm:text-[60px]">¿Es normal lo que me han cobrado?</h1>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-[#4a4538]">Las dudas más habituales después de pagar, respondidas con precios reales: lo que paga la gente, a partir de cuánto es caro, cuándo está justificado y qué hacer si crees que te han cobrado de más.</p>
      </section>
      <div className="mx-auto max-w-[1200px] space-y-10 px-4 pb-16 sm:px-8">
        {[...grupos].map(([sector, es]) => {
          const Icono = ICONOS_SECTOR[sector]
          return (
            <section key={sector} aria-labelledby={`en-${sector}`}>
              <h2 id={`en-${sector}`} className="flex items-center gap-2 text-[20px] font-semibold">{Icono && <Icono className="h-5 w-5" />}{nombreSectorDe(es[0])}</h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {es.map(e => (
                  <li key={e.slug}>
                    <a href={url(`es-normal/${e.slug}`)} className="group flex h-full flex-col rounded-[20px] bg-white p-5 ring-1 ring-[#eadfce] transition-shadow hover:ring-azul/30">
                      <span className="text-[16.5px] font-semibold leading-snug">{e.pregunta}</span>
                      <span className="mt-2 flex-1 text-[14px] leading-relaxed text-[#5f594d]">{veredicto(fichaDe(e)!).respuesta}</span>
                      <span className="mt-3 inline-flex items-center gap-1.5 text-[14px] font-medium">Ver la respuesta<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></span>
                    </a>
                  </li>))}
              </ul>
            </section>)
        })}
      </div>
    </main>
  )
}
