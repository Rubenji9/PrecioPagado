// /reclamar: te han cobrado de más. Un chat te pregunta qué pasó (con IA en la web publicada y, si no, con un lector
// propio), te dice qué dice la norma, lo compara con lo que paga la gente por lo mismo y te deja el escrito listo.
// Se puede abrir ya rellena desde el comprobador o el análisis de una factura (?s=sector&k=trabajo&cobrado=…&hab=…).
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUp, Check, Copy, ExternalLink, Mail, PencilLine } from 'lucide-react'
import { EJEMPLOS, habitualDe, leer, siguiente, type Estado, type Mensaje, type Pregunta } from '@/lib/reclamarChat'
import { entenderReclamacion } from '@/lib/firebase'
import { carta, casoDe, CASOS, FUENTES_RECLAMAR, mailtoCarta, MOTIVOS, NEGOCIOS, negocioDe, ORGANISMOS, pasos, PREGUNTAS_RECLAMAR, regla, type Caso, type EntradaReclamar, type Motivo, type Negocio } from '@/lib/reclamar'
import { OPCIONES } from '@/lib/comprobar'
import { fichas } from '@/lib/catalogo'
import { CCAA } from '@/lib/geo'
import { eur } from '@/lib/datos'
import { medir } from '@/lib/medir'
import { url } from '@/lib/ruta'
import { cn } from '@/lib/utils'
import { Campo, Elegir, Euros, Fuentes, H2, hoyLocal, Preguntas, Sello, Tarjeta } from './CalcComun'
import { LED_FUENTE } from './Led'

function inicial(caso?: Caso): EntradaReclamar & { ruta: string } {
  const q = new URLSearchParams(location.search), s = q.get('s') ?? caso?.sector ?? '', k = q.get('k') ?? caso?.k ?? ''
  const op = OPCIONES.find(o => o.sector === s && o.k === k)
  const n = (x: string | null) => { const v = Number(x); return Number.isFinite(v) && v > 0 ? Math.min(1e6, v) : 0 }
  const m = MOTIVOS.find(([x]) => x === q.get('m'))?.[0] ?? caso?.m ?? 'sin_presupuesto'
  // En la página de un caso con trabajo concreto, lo habitual sale de los precios
  const hab = n(q.get('hab')) || (op && caso ? fichas(op.sector).find(f => f.k === op.k)?.habitual?.med ?? 0 : 0)
  return { n: caso?.n ?? (s ? negocioDe(s) : 'taller'), m, empresa: '', fecha: '', que: op ? `el trabajo de ${op.nombre.toLowerCase().replace(/\s*\(.*\)/, '')}` : '', cobrado: n(q.get('cobrado')), presupuesto: 0, hab, ruta: op ? `${op.sector}/${op.k}` : '' }
}

const CCAA_ORDEN = Object.entries(CCAA).sort((a, b) => a[1].localeCompare(b[1], 'es')) as [string, string][]
const leerCcaa = () => { try { return localStorage.getItem('pp-ccaa') ?? '' } catch { return '' } }

// Si no contestan: a dónde ir en tu comunidad
function DondeReclamar() {
  const [c, setC] = useState(leerCcaa), o = ORGANISMOS[c]
  const elige = (x: string) => { setC(x); try { localStorage.setItem('pp-ccaa', x) } catch { /* sin almacenamiento */ } }
  return (
    <div className="mt-10 rounded-[22px] bg-white p-5 ring-1 ring-[#eadfce] sm:p-6">
      <H2>Si no te contestan, reclama en tu comunidad</H2>
      <p className="mt-2 text-[15px] leading-relaxed text-[#5f594d]">Es gratis. Adjunta el escrito que les mandaste, la factura y su respuesta si la hay. También puedes ir a la oficina de consumo (OMIC) de tu ayuntamiento.</p>
      <label htmlFor="rc-cc" className="mt-4 block text-[14px] font-semibold">Tu comunidad</label>
      <select id="rc-cc" value={c} onChange={x => elige(x.target.value)} className="mt-1.5 h-12 w-full max-w-[340px] rounded-full bg-suave px-5 text-[15px] outline-none ring-1 ring-[#e3d6c0] focus:ring-2 focus:ring-azul">
        <option value="">Elige tu comunidad</option>
        {CCAA_ORDEN.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
      </select>
      {o && <div className="mt-4">
        <a href={o.u} target="_blank" rel="noopener" className="pildora h-11 gap-2 bg-azul px-5 text-[14.5px] font-semibold text-white hover:bg-noche">{o.directo ? 'Presentar la reclamación' : 'Ver dónde reclamar'}<ExternalLink className="h-4 w-4" /></a>
        <p className="mt-2 text-[13.5px] leading-relaxed text-[#6b6455]">{o.directo ? `Página oficial de ${CCAA[c]} para reclamar en consumo. Por internet suele hacer falta certificado digital, Cl@ve o DNI electrónico; si no, te dice dónde hacerlo en persona.` : `Ficha oficial de los servicios de consumo de ${CCAA[c]}, con su web, teléfono y correo.`}</p>
      </div>}
    </div>
  )
}

const ListaCasos = ({ menos, titulo }: { menos?: string; titulo: string }) => (
  <div className="mt-10">
    <H2>{titulo}</H2>
    <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">{CASOS.filter(c => c.slug !== menos).map(c => (
      <li key={c.slug}><a href={url(`reclamar/${c.slug}`)} className="block h-full rounded-[18px] bg-white px-4 py-3.5 text-[15px] leading-snug ring-1 ring-[#eadfce] hover:bg-[#fffdf8]">{c.h1}</a></li>))}
    </ul>
  </div>
)

const TONO = { si: 'verde', depende: 'naranja', poco: 'rojo' } as const
const SELLO = { si: 'Puedes reclamar', depende: 'Depende', poco: 'Difícil' } as const
const PERSONAL = [/[^\s@]+@[^\s@]+\.[a-z]{2,}/i, /(?:\+34[\s-]?)?\b[6789](?:[\s.-]?\d){8}\b/, /\b\d{8}[\s-]?[A-HJ-NP-TV-Z]\b/i, /\bES\d{2}(?:[\s-]?\d{4}){5}\b/i]
const quieto = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

// Una cifra que sube hasta su valor (una vez, cuando aparece la respuesta)
function useContar(v: number, espera = 1100) {
  const [x, setX] = useState(quieto() ? v : 0)
  useEffect(() => {
    if (quieto()) { setX(v); return }
    let raf = 0; const t0 = performance.now() + espera
    const paso = (t: number) => { const k = Math.min(1, Math.max(0, (t - t0) / 900)); setX(v * (1 - (1 - k) ** 3)); if (k < 1) raf = requestAnimationFrame(paso) }
    raf = requestAnimationFrame(paso); return () => cancelAnimationFrame(raf)
  }, [v, espera])
  return x
}

// Lo que te cobraron frente a lo que paga la gente por lo mismo
function Comparar({ cobrado, h }: { cobrado: number; h: NonNullable<ReturnType<typeof habitualDe>> }) {
  const max = Math.max(cobrado, h.hi, h.med), c = useContar(cobrado), m = useContar(h.med, 1250), dif = Math.round(cobrado - h.med)
  return (
    <div className="pp-entra mt-5 rounded-[18px] bg-white/[.07] p-4" style={{ ['--i' as string]: 4 }}>
      <p className="text-[14px] font-semibold text-melocoton">Lo que paga la gente por {h.nombre.toLowerCase()}</p>
      <div className="mt-3 space-y-2.5">
        <div><div className="flex items-baseline justify-between text-[13.5px] text-suave/75"><span>A ti</span><span className="text-[19px] text-suave" style={LED_FUENTE}>{eur(Math.round(c))}</span></div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-suave/10"><div className="pp-barra h-full rounded-full bg-melocoton" style={{ width: `${(cobrado / max) * 100}%`, ['--i' as string]: 0 }} /></div></div>
        <div><div className="flex items-baseline justify-between text-[13.5px] text-suave/75"><span>Lo habitual</span><span className="text-[19px] text-suave" style={LED_FUENTE}>{eur(Math.round(m))}</span></div>
          <div className="relative mt-1 h-2.5 overflow-hidden rounded-full bg-suave/10"><div className="pp-barra absolute inset-y-0 rounded-full bg-suave/35" style={{ left: `${(h.lo / max) * 100}%`, width: `${Math.max(1.5, ((h.hi - h.lo) / max) * 100)}%`, ['--i' as string]: 1 }} /><div className="pp-barra absolute inset-y-0 w-1 rounded-full bg-suave" style={{ left: `calc(${(h.med / max) * 100}% - 2px)`, ['--i' as string]: 2 }} /></div></div>
      </div>
      <p className="mt-3 text-[13.5px] leading-relaxed text-suave/75">{h.pocos ? 'Con pocos precios todavía' : `La mitad paga entre ${eur(Math.round(h.lo))} y ${eur(Math.round(h.hi))}`} · <a href={url(h.ruta)} className="underline underline-offset-2">{h.n} precios con su fuente</a>.{cobrado > h.hi * 1.1 && dif > 0 ? <> Te cobraron <b className="text-melocoton">{eur(dif)} más</b> que lo habitual.</> : cobrado <= h.hi ? ' Está dentro de lo normal: si reclamas, que sea por lo que dice la norma, no por el precio.' : ''}</p>
    </div>
  )
}

const aEntrada = (x: Estado, o: EntradaReclamar): EntradaReclamar => ({ ...o, ...(x.n ? { n: x.n } : {}), ...(x.m ? { m: x.m } : {}), ...(x.cobrado ? { cobrado: x.cobrado } : {}), ...(x.presupuesto ? { presupuesto: x.presupuesto } : {}), ...(x.que ? { que: x.que } : {}), ...(x.fecha ? { fecha: x.fecha } : {}) })

// El chat: pregunta solo lo que falta. Cada respuesta rellena el caso; al final, la respuesta y el escrito.
function Chat({ inicio, caso, alCambiar, listo, setListo, aMano }: { inicio: Estado; caso?: Caso; alCambiar: (x: Estado) => void; listo: boolean; setListo: (v: boolean) => void; aMano: () => void }) {
  const hechas0 = new Set<string>([...(inicio.n ? ['n'] : []), ...(inicio.m && (caso || new URLSearchParams(location.search).get('m')) ? ['m'] : []), ...(inicio.cobrado ? ['cobrado'] : [])])
  const primera = caso ? `${caso.h1.replace(/^(.)/, c => c.toLowerCase())}. Cuéntame un poco más: qué te hicieron y cuánto te cobraron.`.replace(/^(.)/, c => c.toUpperCase())
    : inicio.cobrado && inicio.que ? `Te cobraron ${eur(inicio.cobrado)} por ${inicio.que}. ¿Qué pasó? Elige lo que más se parezca o cuéntamelo.`
      : 'Cuéntame qué ha pasado: quién te lo cobró, qué te hicieron y cuánto. Con tus palabras, como se lo contarías a alguien.'
  const [msgs, setMsgs] = useState<Mensaje[]>([{ de: 'pp', t: primera }])
  const [est, setEst] = useState<Estado>(inicio), [hechas, setHechas] = useState(hechas0)
  const [preg, setPreg] = useState<Pregunta | null>(caso || inicio.cobrado ? siguiente(inicio, hechas0) : null)
  const [chips, setChips] = useState<{ t: string; set: Estado | null }[]>(caso ? [{ t: caso.ejemplo, set: null }] : inicio.cobrado ? siguiente(inicio, hechas0).opciones.map(o => ({ t: o.t, set: o.set })) : EJEMPLOS.map(t => ({ t, set: null })))
  const [t, setT] = useState(''), [pensando, setPensando] = useState(false), [aviso, setAviso] = useState('')
  const lista = useRef<HTMLDivElement>(null)
  useEffect(() => { const el = lista.current; if (el && msgs.length > 1) el.scrollTo({ top: el.scrollHeight, behavior: quieto() ? 'auto' : 'smooth' }) }, [msgs, pensando])

  async function responder(texto: string, set: Estado | null) {
    if (pensando) return
    const limpio = texto.replace(/\s+/g, ' ').trim().slice(0, 500)
    if (!limpio) return
    if (!set && PERSONAL.some(re => re.test(limpio))) { setAviso('Quita el teléfono, el email o el DNI: no los necesitamos para tu caso.'); return }
    setAviso(''); setT(''); setChips([])
    const campo = preg?.campo, nuevas = new Set(hechas); if (campo && campo !== 'listo') nuevas.add(campo)
    const conv: Mensaje[] = [...msgs, { de: 'tu', t: limpio }]
    setMsgs(conv)
    let x: Estado = set ? { ...est, ...set } : leer(limpio, est, campo)
    setPensando(true)
    const ia = await entenderReclamacion(conv, caso ? { n: caso.n, m: caso.m } : undefined)
    if (ia) {
      // Lo que entiende la IA completa lo leído (lo que la persona eligió con un botón no se toca)
      x = { ...x, ...(ia.n && !set?.n ? { n: ia.n as Estado['n'] } : {}), ...(ia.m && !set?.m ? { m: ia.m as Estado['m'] } : {}), ...(ia.cobrado && !(set && 'cobrado' in set) ? { cobrado: ia.cobrado } : {}), ...(ia.presupuesto ? { presupuesto: ia.presupuesto } : {}), ...(ia.fecha ? { fecha: ia.fecha } : {}), ...(ia.que ? { que: ia.que } : {}) }
      if (!x.k && (ia.trabajo || ia.sector)) { const y = leer(`${ia.trabajo} ${ia.sector}`, { ...x, n: x.n }); if (y.k) x = { ...x, sector: y.sector, k: y.k, que: x.que || y.que } }
    }
    await new Promise(r => setTimeout(r, ia ? 0 : 450))
    setPensando(false)
    setEst(x); setHechas(nuevas); alCambiar(x)
    const sig = siguiente(x, nuevas)
    setPreg(sig)
    if (sig.campo !== 'listo') {
      setMsgs(m => [...m, { de: 'pp', t: (ia?.pregunta && !ia.listo ? ia.pregunta : sig.texto) }])
      setChips(ia?.opciones?.length && !ia.listo ? ia.opciones.map(o => ({ t: o, set: null })) : sig.opciones.map(o => ({ t: o.t, set: o.set })))
    } else {
      const r = regla(x.n ?? 'otro', x.m ?? 'caro')
      setMsgs(m => [...m, { de: 'pp', t: ia?.explica || `${r.titulo}.` }, ...(listo ? [] : [{ de: 'pp' as const, t: 'Te lo dejo todo aquí: lo que dice la norma, lo que se paga normalmente y el escrito listo para mandar.' }])])
      setListo(true); medir('reclamar', { sector: x.n ?? 'otro', k: `${x.m ?? 'caro'}_chat` })
    }
  }

  return (
    <div className="flex min-h-[460px] flex-col rounded-[28px] bg-white ring-1 ring-[#e8dcc8]">
      <div ref={lista} aria-live="polite" className="max-h-[520px] flex-1 space-y-3 overflow-y-auto p-5 sm:p-6">
        {msgs.map((m, i) => (
          <div key={i} className={cn('pp-burbuja flex', m.de === 'tu' ? 'justify-end' : 'justify-start')}>
            <p className={cn('max-w-[86%] whitespace-pre-line px-4 py-3 text-[15.5px] leading-relaxed', m.de === 'tu' ? 'rounded-[20px] rounded-br-[6px] bg-azul text-white' : 'rounded-[20px] rounded-bl-[6px] bg-suave')}>{m.t}</p>
          </div>))}
        {pensando && <div className="pp-burbuja flex"><p className="pp-escribe flex gap-1 rounded-[20px] rounded-bl-[6px] bg-suave px-4 py-4" aria-label="Pensando"><span className="h-2 w-2 rounded-full bg-azul/50" /><span className="h-2 w-2 rounded-full bg-azul/50" /><span className="h-2 w-2 rounded-full bg-azul/50" /></p></div>}
        {!pensando && chips.length > 0 && <div className="flex flex-wrap gap-2 pt-1">{chips.map(c => (
          <button key={c.t} type="button" onClick={() => responder(c.t, c.set)} className={cn('pp-burbuja rounded-[16px] px-3.5 py-2 text-left text-[14px] leading-snug ring-1 ring-[#e3d6c0] hover:bg-suave', !c.set && msgs.length === 1 && 'max-w-full italic text-[#5f594d]')}>{!c.set && msgs.length === 1 ? `«${c.t}»` : c.t}</button>))}
        </div>}
        {listo && !pensando && <a href="#rc-respuesta" onClick={x => { x.preventDefault(); document.getElementById('rc-respuesta')?.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' }) }} className="pp-burbuja inline-flex items-center gap-1.5 rounded-[16px] bg-azul px-3.5 py-2 text-[14px] font-semibold text-white lg:hidden">Ver la respuesta</a>}
      </div>
      <form onSubmit={x => { x.preventDefault(); responder(t, null) }} className="border-t border-[#efe5d6] p-3 sm:p-4">
        <div className="flex items-end gap-2">
          <label htmlFor="rc-chat" className="sr-only">Cuéntame qué ha pasado</label>
          <textarea id="rc-chat" rows={1} value={t} onChange={x => setT(x.target.value.slice(0, 500))} onKeyDown={x => { if (x.key === 'Enter' && !x.shiftKey) { x.preventDefault(); responder(t, null) } }}
            placeholder={preg && preg.campo !== 'listo' ? 'Escribe tu respuesta…' : listo ? '¿Algo más? Corrige lo que quieras' : 'Me cobraron… por… y…'} className="max-h-32 min-h-12 flex-1 resize-none rounded-[22px] bg-suave px-4 py-3 text-[16px] leading-snug outline-none ring-1 ring-[#e3d6c0] focus:ring-2 focus:ring-azul" />
          <button type="submit" disabled={!t.trim() || pensando} aria-label="Enviar" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-azul text-white disabled:opacity-40"><ArrowUp className="h-5 w-5" /></button>
        </div>
        {aviso && <p role="alert" className="mt-2 px-2 text-[13.5px] text-[#b2452f]">{aviso}</p>}
        <p className="mt-2 flex flex-wrap items-center justify-between gap-2 px-2 text-[12.5px] text-[#8a7f6e]"><span>No escribas nombres ni datos personales. No guardamos lo que escribes.</span>
          <button type="button" onClick={aMano} className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-azul"><PencilLine className="h-3.5 w-3.5" />Prefiero rellenarlo a mano</button></p>
      </form>
    </div>
  )
}

export function Reclamar({ caso: slug }: { caso?: string }) {
  const caso = slug ? casoDe(slug) : undefined
  const base = useMemo(() => inicial(caso), [caso])
  const [e, setE] = useState<EntradaReclamar>(base), [copiado, setCopiado] = useState(false)
  const [ruta, setRuta] = useState(base.ruta), [listo, setListo] = useState(false), [mano, setMano] = useState(false), [vez, setVez] = useState(0)
  const pon = <K extends keyof EntradaReclamar>(k: K) => (x: EntradaReclamar[K]) => setE(o => ({ ...o, [k]: x }))
  const r = regla(e.n, e.m), texto = carta(e), ps = pasos(e)
  const [s0, k0] = ruta.split('/'), h = habitualDe({ sector: s0, k: k0 })
  const copiar = async () => { try { await navigator.clipboard.writeText(texto); setCopiado(true); setTimeout(() => setCopiado(false), 2200); medir('reclamar', { sector: e.n, k: e.m }) } catch { /* sin portapapeles */ } }
  const correo = () => medir('reclamar', { sector: e.n, k: `${e.m}_email` })
  const texto2 = 'h-12 w-full max-w-[420px] rounded-full bg-suave px-5 text-[16px] outline-none ring-1 ring-[#e3d6c0] focus:ring-2 focus:ring-azul'
  const inicio: Estado = { ...(caso || new URLSearchParams(location.search).get('s') ? { n: e.n } : {}), ...(caso || new URLSearchParams(location.search).get('m') ? { m: e.m } : {}), ...(e.cobrado ? { cobrado: e.cobrado } : {}), ...(e.que ? { que: e.que } : {}), ...(s0 ? { sector: s0, k: k0 } : {}) }
  const cambiaChat = (x: Estado) => { setE(o => ({ ...aEntrada(x, o), hab: 0 })); if (x.sector && x.k) setRuta(`${x.sector}/${x.k}`); setVez(v => v + 1) }
  const verAMano = () => { setMano(true); setListo(true); setVez(v => v + 1); setTimeout(() => document.getElementById('rc-datos')?.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' }), 50) }
  const habitual = h && !h.porHora ? h : null
  return (
    <main className="bg-suave text-azul">
      <section className="mx-auto max-w-[1200px] px-4 pt-8 sm:px-8 sm:pt-12">
        {caso && <nav className="mb-3 text-[14px] text-[#6b6455]"><a href={url('reclamar')} className="underline underline-offset-2 hover:text-azul">Reclamar un cobro de más</a></nav>}
        <h1 className="display max-w-[900px] text-[34px] leading-[1.04] sm:text-[52px]">{caso ? caso.h1 : '¿Te han cobrado de más? Cómo reclamar'}</h1>
        <p className="mt-3 max-w-2xl text-[16.5px] leading-relaxed text-[#5f594d]">{caso ? caso.intro : 'Cuéntanos qué ha pasado y te decimos si puedes reclamar, qué dice la norma, lo que paga la gente por lo mismo y a dónde ir. Con el escrito listo para mandar.'}</p>
      </section>
      <section className="mx-auto max-w-[1200px] px-4 pb-10 pt-8 sm:px-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_440px] lg:items-start">
          <Chat inicio={inicio} caso={caso} alCambiar={cambiaChat} listo={listo} setListo={setListo} aMano={verAMano} />

          {listo ? <div key={vez} id="rc-respuesta" aria-live="polite" className="pp-rc scroll-mt-20 rounded-[28px] bg-azul p-6 text-suave sm:p-7">
            <span className="pp-golpe inline-block"><Sello texto={SELLO[r.puedes]} tono={TONO[r.puedes]} /></span>
            <p className="pp-entra mt-4 text-[21px] font-semibold leading-snug" style={{ ['--i' as string]: 0 }}>{r.titulo}</p>
            <ul className="mt-4 space-y-2.5">{r.normas.map((x, i) => <li key={x} className="pp-entra flex gap-2.5 text-[14.5px] leading-relaxed text-suave/85" style={{ ['--i' as string]: i + 1 }}><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-melocoton" />{x}</li>)}</ul>
            {habitual && e.cobrado > 0 && <Comparar key={`${e.cobrado}-${ruta}`} cobrado={e.cobrado} h={habitual} />}
            <div className="pp-entra mt-5 rounded-[18px] bg-white/[.07] p-4" style={{ ['--i' as string]: 5 }}><p className="text-[14px] font-semibold text-melocoton">Qué pedir</p><p className="mt-1 text-[15px] leading-relaxed">{r.pide}</p></div>
            <ol className="mt-6 space-y-2.5 border-t border-dashed border-suave/20 pt-5">{ps.map((p, i) => (
              <li key={p} className="pp-entra flex gap-3 text-[14.5px] leading-relaxed text-suave/85" style={{ ['--i' as string]: i + 6 }}><span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-suave/10 text-[13px]" style={LED_FUENTE}>{i + 1}</span>{p}</li>))}
            </ol>
          </div>
            : <div className="rounded-[28px] border-2 border-dashed border-[#e3d6c0] p-6 sm:p-7">
              <p className="text-[19px] font-semibold leading-snug">Aquí verás tu respuesta</p>
              <ul className="mt-4 space-y-3 text-[15px] text-[#6b6455]">
                {['Si puedes reclamar, y por qué', 'Lo que paga la gente por lo mismo', 'Qué pedir y a dónde ir', 'El escrito, listo para mandar'].map((x, i) => <li key={x} className="flex items-center gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-[13px] ring-1 ring-[#e3d6c0]" style={LED_FUENTE}>{i + 1}</span>{x}</li>)}
              </ul>
            </div>}
        </div>

        {mano && <div id="rc-datos" className="mt-8 max-w-[760px] scroll-mt-24"><H2>Los datos de tu caso</H2>
          <Tarjeta className="mt-4">
            <Campo id="rc-n" etiqueta="¿Quién te lo cobró?"><Elegir etiqueta="Tipo de negocio" v={e.n} cambia={x => { pon('n')(x as Negocio); setVez(v => v + 1) }} opciones={NEGOCIOS} /></Campo>
            <Campo id="rc-m" etiqueta="¿Qué ha pasado?"><Elegir etiqueta="Qué ha pasado" v={e.m} cambia={x => { pon('m')(x as Motivo); setVez(v => v + 1) }} opciones={MOTIVOS} /></Campo>
            <Campo id="rc-c" etiqueta="Lo que te cobraron" ayuda={habitual ? <>Lo habitual por esto: {eur(habitual.med)} · <a href={url(habitual.ruta)} className="underline underline-offset-2">ver los precios</a></> : undefined}><Euros id="rc-c" v={e.cobrado} cambia={pon('cobrado')} /></Campo>
            {e.m === 'supera' && <Campo id="rc-p" etiqueta="Lo que decía el presupuesto"><Euros id="rc-p" v={e.presupuesto} cambia={pon('presupuesto')} /></Campo>}
            <Campo id="rc-q" etiqueta="¿Qué te hicieron?" ayuda="Para el escrito. Por ejemplo: «el cambio de embrague» o «la reparación de la lavadora»."><input id="rc-q" value={e.que} maxLength={80} onChange={x => pon('que')(x.target.value)} placeholder="la reparación de…" className={texto2} /></Campo>
            <Campo id="rc-e" etiqueta="Nombre de la empresa" ayuda="Viene en la factura. Solo se usa para el escrito: no lo guardamos."><input id="rc-e" value={e.empresa} maxLength={80} onChange={x => pon('empresa')(x.target.value)} placeholder="Talleres…" className={texto2} /></Campo>
            <Campo id="rc-f" etiqueta="¿Cuándo te lo cobraron?"><input id="rc-f" type="date" max={hoyLocal()} value={e.fecha} onChange={x => pon('fecha')(x.target.value)} className={cn(texto2, 'max-w-[240px]')} /></Campo>
          </Tarjeta></div>}

        <article className="mt-12 max-w-[760px]">
          {listo && <>
            <H2>El escrito, listo para mandar</H2>
            <p className="mt-2 text-[15px] leading-relaxed text-[#5f594d]">Cambia lo que va entre corchetes y mándalo por correo o por el formulario de la empresa. Guarda una copia. Si la reclamas en el local, copia lo mismo en la hoja de reclamaciones.{!mano && <> ¿Quieres poner el nombre de la empresa o la fecha? <button type="button" onClick={verAMano} className="underline underline-offset-2 hover:text-azul">Edita los datos</button>.</>}</p>
            <div className="pp-escrito mt-4 rounded-[20px] bg-white p-5 text-[14.5px] leading-relaxed ring-1 ring-[#eadfce]">{texto.split('\n\n').map((x, i) => <p key={`${vez}-${i}`} className="pp-entra whitespace-pre-line [&+p]:mt-3" style={{ ['--i' as string]: i }}>{x}</p>)}</div>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <a href={mailtoCarta(e)} onClick={correo} className="pildora h-11 gap-2 bg-azul px-5 text-[14.5px] font-semibold text-white hover:bg-noche"><Mail className="h-4 w-4" />Enviar por email</a>
              <button type="button" onClick={copiar} className="pildora h-11 gap-2 bg-white px-5 text-[14.5px] font-semibold ring-1 ring-[#e3d6c0] hover:bg-[#fffdf8]">{copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copiado ? 'Copiado' : 'Copiar el escrito'}</button>
            </div>
            <p className="mt-2 text-[13.5px] text-[#6b6455]">«Enviar por email» abre tu correo con el escrito ya puesto: solo falta la dirección de la empresa (suele venir en la factura o en su web).</p>
          </>}

          {caso && <div className="mt-10"><H2>Lo que conviene saber</H2><ul className="mt-4 space-y-2.5">{caso.consejos.map(x => <li key={x} className="flex gap-2.5 text-[15px] leading-relaxed"><span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-azul/50" />{x}</li>)}</ul>
            {base.ruta && <p className="mt-4 text-[15px]"><a href={url(base.ruta)} className="font-semibold underline underline-offset-2">Lo que paga la gente por {OPCIONES.find(o => `${o.sector}/${o.k}` === base.ruta)?.nombre.toLowerCase()}</a></p>}</div>}

          <DondeReclamar />

          <a href={url('subir')} className="mt-10 flex items-center justify-between gap-4 rounded-[22px] bg-white p-5 ring-1 ring-[#eadfce] hover:bg-[#fffdf8] sm:px-6">
            <span><b className="block text-[16px]">Sube la factura</b><span className="text-[14px] text-[#6b6455]">La comparamos línea a línea con lo que paga la gente. Te sirve para la reclamación y ayuda al siguiente.</span></span>
          </a>
          <ListaCasos menos={caso?.slug} titulo={caso ? 'Otros casos' : 'Casos frecuentes'} />
          <Preguntas qs={PREGUNTAS_RECLAMAR} />
          <Fuentes xs={FUENTES_RECLAMAR} />
          <p className="mt-6 text-[13px] leading-relaxed text-[#8a7f6e]">Es información general sobre las normas de consumo en España, no asesoramiento legal. Algunas comunidades tienen normas propias para ciertos servicios: si tienes dudas, pregunta en la oficina de consumo de tu ayuntamiento o de tu comunidad.</p>
        </article>
      </section>
    </main>
  )
}
