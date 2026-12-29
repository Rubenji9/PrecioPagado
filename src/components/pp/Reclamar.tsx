// /reclamar: te han cobrado de más. Qué dice la norma según el negocio y lo que pasó, qué pedir, los pasos y el
// escrito listo para copiar. Se puede abrir ya rellena desde el comprobador o el análisis de una factura
// (?s=sector&k=trabajo&cobrado=…&hab=…).
import { useMemo, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { carta, FUENTES_RECLAMAR, MOTIVOS, NEGOCIOS, negocioDe, pasos, PREGUNTAS_RECLAMAR, regla, type EntradaReclamar, type Motivo, type Negocio } from '@/lib/reclamar'
import { OPCIONES } from '@/lib/comprobar'
import { eur } from '@/lib/datos'
import { medir } from '@/lib/medir'
import { url } from '@/lib/ruta'
import { cn } from '@/lib/utils'
import { Campo, Elegir, Euros, Fuentes, H2, hoyLocal, Preguntas, Sello, Tarjeta } from './CalcComun'
import { LED_FUENTE } from './Led'

function inicial(): EntradaReclamar & { ruta: string } {
  const q = new URLSearchParams(location.search), s = q.get('s') ?? '', k = q.get('k') ?? ''
  const op = OPCIONES.find(o => o.sector === s && o.k === k)
  const n = (x: string | null) => { const v = Number(x); return Number.isFinite(v) && v > 0 ? Math.min(1e6, v) : 0 }
  const m = MOTIVOS.find(([x]) => x === q.get('m'))?.[0] ?? 'sin_presupuesto'
  return { n: s ? negocioDe(s) : 'taller', m, empresa: '', fecha: '', que: op ? `el trabajo de ${op.nombre.toLowerCase()}` : '', cobrado: n(q.get('cobrado')), presupuesto: 0, hab: n(q.get('hab')), ruta: op ? `${op.sector}/${op.k}` : '' }
}

const TONO = { si: 'verde', depende: 'naranja', poco: 'rojo' } as const
const SELLO = { si: 'Puedes reclamar', depende: 'Depende', poco: 'Difícil' } as const

export function Reclamar() {
  const base = useMemo(inicial, [])
  const [e, setE] = useState<EntradaReclamar>(base), [copiado, setCopiado] = useState(false)
  const pon = <K extends keyof EntradaReclamar>(k: K) => (x: EntradaReclamar[K]) => setE(o => ({ ...o, [k]: x }))
  const r = regla(e.n, e.m), texto = carta(e), ps = pasos(e)
  const copiar = async () => { try { await navigator.clipboard.writeText(texto); setCopiado(true); setTimeout(() => setCopiado(false), 2200); medir('reclamar', { sector: e.n, k: e.m }) } catch { /* sin portapapeles */ } }
  const texto2 = 'h-12 w-full max-w-[420px] rounded-full bg-suave px-5 text-[16px] outline-none ring-1 ring-[#e3d6c0] focus:ring-2 focus:ring-azul'
  return (
    <main className="bg-suave text-azul">
      <section className="mx-auto max-w-[1200px] px-4 pt-8 sm:px-8 sm:pt-12">
        <h1 className="display max-w-[900px] text-[34px] leading-[1.04] sm:text-[52px]">¿Te han cobrado de más? Cómo reclamar</h1>
        <p className="mt-3 max-w-2xl text-[16.5px] leading-relaxed text-[#5f594d]">Dinos qué ha pasado y te decimos si puedes reclamar, qué dice la norma, qué pedir y a dónde ir. Con el escrito listo para copiar y mandar.</p>
      </section>
      <section className="mx-auto max-w-[1200px] px-4 pb-10 pt-8 sm:px-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_440px] lg:items-start">
          <Tarjeta>
            <Campo id="rc-n" etiqueta="¿Quién te lo cobró?"><Elegir etiqueta="Tipo de negocio" v={e.n} cambia={pon('n') as (x: Negocio) => void} opciones={NEGOCIOS} /></Campo>
            <Campo id="rc-m" etiqueta="¿Qué ha pasado?"><Elegir etiqueta="Qué ha pasado" v={e.m} cambia={pon('m') as (x: Motivo) => void} opciones={MOTIVOS} /></Campo>
            <Campo id="rc-c" etiqueta="Lo que te cobraron" ayuda={e.hab > 0 ? <>Lo habitual por esto: {eur(e.hab)}{base.ruta && <> · <a href={url(base.ruta)} className="underline underline-offset-2">ver los precios</a></>}</> : undefined}><Euros id="rc-c" v={e.cobrado} cambia={pon('cobrado')} /></Campo>
            {e.m === 'supera' && <Campo id="rc-p" etiqueta="Lo que decía el presupuesto"><Euros id="rc-p" v={e.presupuesto} cambia={pon('presupuesto')} /></Campo>}
            <Campo id="rc-q" etiqueta="¿Qué te hicieron?" ayuda="Para el escrito. Por ejemplo: «el cambio de embrague» o «la reparación de la lavadora»."><input id="rc-q" value={e.que} maxLength={80} onChange={x => pon('que')(x.target.value)} placeholder="la reparación de…" className={texto2} /></Campo>
            <Campo id="rc-e" etiqueta="Nombre de la empresa" ayuda="Viene en la factura. Solo se usa para el escrito: no lo guardamos."><input id="rc-e" value={e.empresa} maxLength={80} onChange={x => pon('empresa')(x.target.value)} placeholder="Talleres…" className={texto2} /></Campo>
            <Campo id="rc-f" etiqueta="¿Cuándo te lo cobraron?"><input id="rc-f" type="date" max={hoyLocal()} value={e.fecha} onChange={x => pon('fecha')(x.target.value)} className={cn(texto2, 'max-w-[240px]')} /></Campo>
          </Tarjeta>

          <div aria-live="polite" className="rounded-[28px] bg-azul p-6 text-suave sm:p-7">
            <Sello texto={SELLO[r.puedes]} tono={TONO[r.puedes]} />
            <p className="mt-4 text-[21px] font-semibold leading-snug">{r.titulo}</p>
            <ul className="mt-4 space-y-2.5">{r.normas.map(x => <li key={x} className="flex gap-2.5 text-[14.5px] leading-relaxed text-suave/85"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-melocoton" />{x}</li>)}</ul>
            <div className="mt-5 rounded-[18px] bg-white/[.07] p-4"><p className="text-[14px] font-semibold text-melocoton">Qué pedir</p><p className="mt-1 text-[15px] leading-relaxed">{r.pide}</p></div>
            {e.hab > 0 && e.cobrado > e.hab * 1.2 && <p className="mt-4 text-[14px] text-suave/75">Te cobraron <span className="text-melocoton" style={LED_FUENTE}>{eur(Math.round(e.cobrado - e.hab))}</span> más de lo habitual.</p>}
            <ol className="mt-6 space-y-2.5 border-t border-dashed border-suave/20 pt-5">{ps.map((p, i) => (
              <li key={p} className="flex gap-3 text-[14.5px] leading-relaxed text-suave/85"><span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-suave/10 text-[13px]" style={LED_FUENTE}>{i + 1}</span>{p}</li>))}
            </ol>
          </div>
        </div>

        <article className="mt-12 max-w-[760px]">
          <H2>El escrito, listo para mandar</H2>
          <p className="mt-2 text-[15px] leading-relaxed text-[#5f594d]">Cambia lo que va entre corchetes y mándalo por correo o por el formulario de la empresa. Guarda una copia. Si la reclamas en el local, copia lo mismo en la hoja de reclamaciones.</p>
          <pre className="mt-4 whitespace-pre-wrap rounded-[20px] bg-white p-5 font-sans text-[14.5px] leading-relaxed ring-1 ring-[#eadfce]">{texto}</pre>
          <button type="button" onClick={copiar} className="pildora mt-3 h-11 gap-2 bg-azul px-5 text-[14.5px] font-semibold text-white hover:bg-noche">{copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copiado ? 'Copiado' : 'Copiar el escrito'}</button>

          <a href={url('subir')} className="mt-10 flex items-center justify-between gap-4 rounded-[22px] bg-white p-5 ring-1 ring-[#eadfce] hover:bg-[#fffdf8] sm:px-6">
            <span><b className="block text-[16px]">Sube la factura</b><span className="text-[14px] text-[#6b6455]">La comparamos línea a línea con lo que paga la gente. Te sirve para la reclamación y ayuda al siguiente.</span></span>
          </a>
          <Preguntas qs={PREGUNTAS_RECLAMAR} />
          <Fuentes xs={FUENTES_RECLAMAR} />
          <p className="mt-6 text-[13px] leading-relaxed text-[#8a7f6e]">Es información general sobre las normas de consumo en España, no asesoramiento legal. Algunas comunidades tienen normas propias para ciertos servicios: si tienes dudas, pregunta en la oficina de consumo de tu ayuntamiento o de tu comunidad.</p>
        </article>
      </section>
    </main>
  )
}
