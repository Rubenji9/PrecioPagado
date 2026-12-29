// /reclamar: te han cobrado de más. Un chat te pregunta qué pasó (con IA en la web publicada y, si no, con un lector
// propio), te dice qué dice la norma, lo compara con lo que paga la gente por lo mismo y te deja el escrito listo.
// Se puede abrir ya rellena desde el comprobador o el análisis de una factura (?s=sector&k=trabajo&cobrado=…&hab=…).
import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, ArrowDown, ArrowUp, Car, Check, Copy, ExternalLink, KeyRound, Mail, PaintRoller, Pencil, WashingMachine } from 'lucide-react'
import { EJEMPLOS, habitualDe, incoherencias, leer, siguiente, type Arreglo, type Estado, type Fallo, type Mensaje, type Pregunta } from '@/lib/reclamarChat'
import { LedMatriz, ZONAS } from './Led'
import { ZIGZAG } from './CalcComun'
import { entenderReclamacion } from '@/lib/firebase'
import { carta, casoDe, CASOS, FUENTES_RECLAMAR, mailtoCarta, MOTIVOS, NEGOCIOS, negocioDe, ORGANISMOS, pasos, PREGUNTAS_RECLAMAR, regla, type Caso, type EntradaReclamar, type Motivo, type Negocio } from '@/lib/reclamar'
import { OPCIONES } from '@/lib/comprobar'
import { fichas } from '@/lib/catalogo'
import { CCAA } from '@/lib/geo'
import { eur } from '@/lib/datos'
import { medir } from '@/lib/medir'
import { url } from '@/lib/ruta'
import { cn } from '@/lib/utils'
import { Fuentes, H2, hoyLocal, Preguntas } from './CalcComun'
import { LED_FUENTE } from './Led'
import { fechaLarga } from '@/lib/calculadoras'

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

const SELLO = { si: 'Puedes reclamar', depende: 'Depende', poco: 'Difícil', revisa: 'Revisa' } as const
const TINTA = { si: '#2F8F5B', depende: '#D9822B', poco: '#C4462F', revisa: '#D9822B' } as const
const PERSONAL = [/[^\s@]+@[^\s@]+\.[a-z]{2,}/i, /(?:\+34[\s-]?)?\b[6789](?:[\s.-]?\d){8}\b/, /\b\d{8}[\s-]?[A-HJ-NP-TV-Z]\b/i, /\bES\d{2}(?:[\s-]?\d{4}){5}\b/i]
const quieto = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const NEG_CORTO: Record<Negocio, string> = { taller: 'Un taller', aparatos: 'Un servicio técnico', otro: 'Otro servicio' }
const MOT_CORTO: Record<Motivo, string> = { sin_presupuesto: 'Sin decirme el precio', supera: 'Más que el presupuesto', no_pedido: 'Cosas que no pedí', garantia: 'Ha vuelto a fallar', sin_desglose: 'Sin factura detallada', caro: 'Me parece caro' }
const NORMA_CORTA = (n: Negocio, m: Motivo) => n === 'taller' ? 'Real Decreto 1457/1986' : n === 'aparatos' ? 'Real Decreto 58/1988' : m === 'supera' ? 'El presupuesto aceptado' : m === 'caro' ? 'Precios libres' : 'Ley de Consumidores'
const EJ_ICONO = [Car, WashingMachine, PaintRoller, KeyRound]

// Una cifra que sube hasta su valor cuando aparece
function useContar(v: number, espera: number) {
  const [x, setX] = useState(quieto() ? v : 0)
  useEffect(() => {
    if (quieto()) { setX(v); return }
    let raf = 0; const t0 = performance.now() + espera
    const paso = (t: number) => { const k = Math.min(1, Math.max(0, (t - t0) / 1000)); setX(v * (1 - (1 - k) ** 3)); if (k < 1) raf = requestAnimationFrame(paso) }
    raf = requestAnimationFrame(paso); return () => cancelAnimationFrame(raf)
  }, [v, espera])
  return x
}
// Algo que se enciende pasado un rato (para que la matriz se vaya iluminando después de imprimirse)
function useLuego(ms: number) { const [ok, setOk] = useState(quieto()); useEffect(() => { if (quieto()) return; const t = setTimeout(() => setOk(true), ms); return () => clearTimeout(t) }, [ms]); return ok }

// Texto que aparece palabra a palabra
const Palabras = ({ t, desde = 0 }: { t: string; desde?: number }) => <>{t.split(/(\s+)/).map((w, i) => /^\s+$/.test(w) ? w : <span key={i} className="pp-palabra" style={{ ['--i' as string]: desde + i / 2 }}>{w}</span>)}</>

// Lo que te cobraron frente a lo que paga la gente: matriz LED con cada precio real y tu marca
function Precios({ cobrado, h, puntos }: { cobrado: number; h: NonNullable<ReturnType<typeof habitualDe>>; puntos: { v: number; fuerte?: boolean }[] }) {
  // La escala: de la mitad barata a bastante por encima de lo caro (los extremos se quedan en los bordes)
  const lo = Math.max(0, Math.min(h.lo * 0.4, cobrado * 0.85)), hi = Math.max(h.hi * 1.8, cobrado * 1.12)
  const encender = useLuego(1900), c = useContar(cobrado, 1700), m = useContar(h.med, 1900), dif = Math.round(cobrado - h.med)
  const caro = cobrado > h.hi * 1.1 && dif > 0
  return (
    <div className="pp-pieza mt-7 rounded-[22px] bg-azul p-5 text-suave sm:p-6" style={{ ['--i' as string]: 3 }}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div><p className="text-[13.5px] text-suave/70">Te cobraron</p><p className={cn('text-[38px] leading-none sm:text-[46px]', caro ? 'text-melocoton' : 'text-suave')} style={LED_FUENTE}>{eur(Math.round(c))}</p></div>
        <div className="text-right"><p className="text-[13.5px] text-suave/70">Lo habitual</p><p className="text-[38px] leading-none sm:text-[46px]" style={LED_FUENTE}>{eur(Math.round(m))}</p></div>
      </div>
      <LedMatriz className="mt-5" puntos={encender ? puntos : []} lo={lo} hi={hi} cols={40} filas={7} marcador={cobrado} color={v => v < h.lo ? ZONAS.bien : v <= h.hi ? ZONAS.normal : ZONAS.caro} />
      <div className="relative mt-2 h-9">
        <div className="pp-marca absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: `${Math.min(97, Math.max(3, ((cobrado - lo) / (hi - lo)) * 100))}%` }}><span className="h-0 w-0 border-x-[6px] border-b-[8px] border-x-transparent border-b-melocoton" /><span className="mt-0.5 rounded-full bg-melocoton px-2 py-0.5 text-[11.5px] font-bold text-azul">Tú</span></div>
        <div className="flex justify-between pt-5 text-[12px] text-suave/50" style={LED_FUENTE}><span>{eur(Math.round(lo))}</span><span>{eur(Math.round(hi))}</span></div>
      </div>
      <p className="mt-4 text-[14.5px] leading-relaxed text-suave/85">Cada punto es un precio real de {h.nombre.toLowerCase()}{h.pocos ? '' : `; la mitad paga entre ${eur(Math.round(h.lo))} y ${eur(Math.round(h.hi))}`}. {caro ? <>A ti te cobraron <b className="text-melocoton">{eur(dif)} más</b> que lo habitual: úsalo en el escrito.</> : cobrado <= h.hi ? 'Lo tuyo entra dentro de lo normal: si reclamas, que sea por lo que dice la norma, no por el precio.' : 'Lo tuyo está algo por encima de lo normal.'} <a href={url(h.ruta)} className="underline underline-offset-2">Ver los {h.n} precios</a></p>
    </div>
  )
}

// El caso, impreso: sale de la ranura, se estampa el sello y va apareciendo cada parte
const BotonesArreglo = ({ xs, arreglar }: { xs: Arreglo[]; arreglar: (a: Arreglo) => void }) => xs.length ? <div className="mt-3 flex flex-wrap gap-2">{xs.map(a => <button key={a.t} type="button" onClick={() => arreglar(a)} className="rounded-full bg-azul px-3.5 py-2 text-[14px] font-semibold text-white hover:bg-noche">{a.t}</button>)}</div> : null

// Algo no cuadra: en vez del caso, la hoja pide revisarlo (con el arreglo a un toque)
function HojaRevisa({ fallos, arreglar }: { fallos: Fallo[]; arreglar: (a: Arreglo) => void }) {
  return (
    <section id="rc-caso" aria-live="polite" className="scroll-mt-24">
      <div className="pp-ranura relative z-10 mx-3 h-4 rounded-full bg-azul shadow-[inset_0_-3px_0_rgba(0,0,0,.35)] sm:mx-6" aria-hidden />
      <div className="pp-hoja-marco -mt-2 overflow-hidden px-5 sm:px-10">
        <div className="pp-hoja relative bg-white px-5 pb-14 pt-9 text-azul shadow-[0_24px_48px_-30px_rgba(31,42,72,.6)] ring-1 ring-[#eadfce] sm:px-9" style={{ mask: ZIGZAG, WebkitMask: ZIGZAG }}>
          <div className="pr-36 text-[13px] text-[#8a7f6e] sm:pr-52">Tu caso · {fechaLarga(hoyLocal())}</div>
          <div className="pp-sello-golpe pointer-events-none absolute right-4 top-14 sm:right-9 sm:top-12" aria-hidden>
            <span className="block rounded-[12px] border-[3px] px-3 py-1.5 text-[17px] font-black tracking-wide sm:text-[21px]" style={{ color: TINTA.revisa, borderColor: TINTA.revisa, fontStretch: '112%', fontFamily: 'Archivo, sans-serif' }}>REVISA</span>
          </div>
          <h2 className="pp-pieza display mt-10 max-w-[560px] pr-24 text-[27px] leading-[1.08] sm:mt-8 sm:pr-40 sm:text-[34px]" style={{ ['--i' as string]: 0 }}>Hay algo que no cuadra</h2>
          <ul className="mt-6 space-y-4">{fallos.filter(f => f.grave).map((f, i) => (
            <li key={f.texto} className="pp-pieza rounded-[18px] bg-[#FBF1E6] p-4 sm:p-5" style={{ ['--i' as string]: 1 + i }}>
              <p className="flex gap-3 text-[15.5px] leading-relaxed"><AlertTriangle className="mt-1 h-[18px] w-[18px] shrink-0 text-[#D9822B]" />{f.texto}</p>
              <div className="pl-[30px]"><BotonesArreglo xs={f.arreglos} arreglar={arreglar} /></div>
            </li>))}
          </ul>
          <p className="pp-pieza mt-6 text-[14.5px] text-[#6b6455]" style={{ ['--i' as string]: 3 }}>En cuanto lo corrijas, te preparo el caso y el escrito. También puedes tocar las piezas de arriba del chat.</p>
        </div>
      </div>
    </section>
  )
}

function Expediente({ e, explica, h, puntos, avisos, arreglar }: { e: EntradaReclamar; explica: string; h: ReturnType<typeof habitualDe>; puntos: { v: number; fuerte?: boolean }[]; avisos: Fallo[]; arreglar: (a: Arreglo) => void }) {
  const r = regla(e.n, e.m), ps = pasos(e)
  return (
    <section id="rc-caso" aria-live="polite" className="scroll-mt-24">
      <div className="pp-ranura relative z-10 mx-3 h-4 rounded-full bg-azul shadow-[inset_0_-3px_0_rgba(0,0,0,.35)] sm:mx-6" aria-hidden />
      <div className="pp-hoja-marco -mt-2 overflow-hidden px-5 sm:px-10">
        <div className="pp-hoja relative bg-white px-5 pb-14 pt-9 text-azul shadow-[0_24px_48px_-30px_rgba(31,42,72,.6)] ring-1 ring-[#eadfce] sm:px-9" style={{ mask: ZIGZAG, WebkitMask: ZIGZAG }}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pr-36 text-[13px] text-[#8a7f6e] sm:pr-52"><span>Tu caso · {fechaLarga(hoyLocal())}</span><span className="rounded-full bg-suave px-2.5 py-1 text-[12px] font-semibold text-[#5f594d]">{NORMA_CORTA(e.n, e.m)}</span></div>
          <div key={r.puedes} className="pp-sello-golpe pointer-events-none absolute right-4 top-14 sm:right-9 sm:top-12" aria-hidden>
            <span className="block rounded-[12px] border-[3px] px-3 py-1.5 text-[17px] font-black tracking-wide sm:text-[21px]" style={{ color: TINTA[r.puedes], borderColor: TINTA[r.puedes], fontStretch: '112%', fontFamily: 'Archivo, sans-serif' }}>{SELLO[r.puedes].toUpperCase()}</span>
          </div>
          <h2 className="pp-pieza display mt-10 max-w-[560px] pr-24 text-[27px] leading-[1.08] sm:mt-8 sm:pr-40 sm:text-[34px]" style={{ ['--i' as string]: 0 }}>{r.titulo}</h2>
          {explica && <p className="pp-pieza mt-4 max-w-[620px] text-[16px] leading-relaxed text-[#4c473d]" style={{ ['--i' as string]: 1 }}>{explica}</p>}
          {avisos.length > 0 && <ul className="mt-5 space-y-3">{avisos.map(f => (
            <li key={f.texto} className="pp-pieza rounded-[16px] bg-[#FBF1E6] p-4" style={{ ['--i' as string]: 1.5 }}>
              <p className="flex gap-3 text-[14.5px] leading-relaxed"><AlertTriangle className="mt-0.5 h-[17px] w-[17px] shrink-0 text-[#D9822B]" />{f.texto}</p>
              <div className="pl-[29px]"><BotonesArreglo xs={f.arreglos} arreglar={arreglar} /></div>
            </li>))}</ul>}
          <ol className="mt-7 divide-y divide-dashed divide-[#e3d6c0] border-y border-dashed border-[#e3d6c0]">
            {r.normas.map((x, i) => <li key={x} className="pp-pieza flex gap-4 py-3.5 text-[15px] leading-relaxed" style={{ ['--i' as string]: 2 + i * 0.5 }}><span className="w-6 shrink-0 pt-0.5 text-[15px] text-[#b3a48c]" style={LED_FUENTE}>{String(i + 1).padStart(2, '0')}</span>{x}</li>)}
          </ol>
          {h && e.cobrado > 0 && puntos.length > 2 && <Precios key={`${e.cobrado}-${h.ruta}`} cobrado={e.cobrado} h={h} puntos={puntos} />}
          <div className="pp-pieza mt-7 border-l-4 border-melocoton pl-4" style={{ ['--i' as string]: 4 }}>
            <p className="text-[14px] font-semibold text-[#b86a3a]">Qué pedir</p>
            <p className="mt-1 text-[19px] font-semibold leading-snug">{r.pide}</p>
          </div>
          <p className="pp-pieza mt-9 text-[14px] font-semibold text-[#8a7f6e]" style={{ ['--i' as string]: 5 }}>Los pasos</p>
          <ol className="mt-3 grid gap-x-6 gap-y-5 sm:grid-cols-2">{ps.map((p, i) => (
            <li key={p} className="pp-pieza flex gap-3.5 text-[14.5px] leading-relaxed text-[#4c473d]" style={{ ['--i' as string]: 5.5 + i * 0.5 }}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-azul text-[15px] text-suave" style={LED_FUENTE}>{i + 1}</span><p className="pt-1">{p}</p>
            </li>))}
          </ol>
        </div>
      </div>
    </section>
  )
}

const aEntrada = (x: Estado, o: EntradaReclamar): EntradaReclamar => ({ ...o, n: x.n ?? o.n, m: x.m ?? o.m, cobrado: x.cobrado ?? 0, presupuesto: x.presupuesto ?? 0, que: x.que ?? o.que, fecha: x.fecha || o.fecha })

type Pieza = 'n' | 'm' | 'cobrado' | 'presupuesto' | 'que'

export function Reclamar({ caso: slug }: { caso?: string }) {
  const caso = slug ? casoDe(slug) : undefined
  const base = useMemo(() => inicial(caso), [caso])
  const q = new URLSearchParams(location.search)
  const inicio: Estado = { ...(caso || q.get('s') ? { n: base.n } : {}), ...(caso || q.get('m') ? { m: base.m } : {}), ...(base.cobrado ? { cobrado: base.cobrado } : {}), ...(base.que ? { que: base.que } : {}), ...(base.ruta ? { sector: base.ruta.split('/')[0], k: base.ruta.split('/')[1] } : {}) }
  const hechas0 = new Set<string>(Object.keys(inicio).filter(k => ['n', 'm', 'cobrado'].includes(k)))
  const primera = caso ? `Cuéntame un poco más: qué te hicieron y cuánto te cobraron. Por ejemplo: «${caso.ejemplo}».`
    : inicio.cobrado && inicio.que ? `Te cobraron ${eur(inicio.cobrado)} por ${inicio.que}. ¿Qué pasó? Elige lo que más se parezca o cuéntamelo.`
      : ''
  const [est, setEst] = useState<Estado>(inicio), [hechas, setHechas] = useState(hechas0)
  const [msgs, setMsgs] = useState<Mensaje[]>(primera ? [{ de: 'pp', t: primera }] : [])
  const [preg, setPreg] = useState<Pregunta | null>(primera ? siguiente(inicio, hechas0) : null)
  const [rapidas, setRapidas] = useState<{ t: string; set: Estado | null; editar?: Pieza }[]>(!caso && inicio.cobrado ? siguiente(inicio, hechas0).opciones.map(o => ({ t: o.t, set: o.set })) : [])
  const [t, setT] = useState(''), [pensando, setPensando] = useState(false), [aviso, setAviso] = useState(''), [explica, setExplica] = useState('')
  const [listo, setListo] = useState(false), [editando, setEditando] = useState<Pieza | null>(null)
  const [empresa, setEmpresa] = useState(''), [fecha, setFecha] = useState(''), [copiado, setCopiado] = useState(false)
  const lista = useRef<HTMLDivElement>(null), entrada = useRef<HTMLTextAreaElement>(null)
  const e: EntradaReclamar = { ...aEntrada(est, { ...base, n: est.n ?? 'otro', m: est.m ?? 'caro' }), empresa, fecha: fecha || est.fecha || '', hab: 0 }
  const h = habitualDe(est), habitual = h && !h.porHora ? h : null
  const puntos = useMemo(() => est.sector && est.k ? (fichas(est.sector).find(f => f.k === est.k)?.puntos ?? []).filter(p => p.p > 0).map(p => ({ v: p.p, fuerte: p.pagado })) : [], [est.sector, est.k])
  // Lo habitual solo entra en el escrito si de verdad te cobraron bastante más
  const fallos = incoherencias(est, fecha || est.fecha || ''), grave = fallos.some(f => f.grave)
  const texto = carta({ ...e, hab: habitual && e.cobrado > habitual.hi * 1.1 ? habitual.med : 0 })
  useEffect(() => { const el = lista.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: quieto() ? 'auto' : 'smooth' }) }, [msgs, pensando])

  // Cuando ya está todo: el caso se imprime debajo y bajamos a verlo
  const terminar = (x: Estado, explicaIA: string, primeraVez: boolean) => {
    const r = regla(x.n ?? 'otro', x.m ?? 'caro'), g = incoherencias(x, fecha || x.fecha || '').find(f => f.grave)
    // Si algo no cuadra, se dice antes que nada y se ofrece cómo arreglarlo (sin explicación de la IA, que daría por bueno el caso)
    if (g) { setExplica(''); setMsgs(m => [...m, { de: 'pp', t: `Un momento: ${g.texto}` }]); setRapidas(g.arreglos.map(a => ({ t: a.t, set: a.set ?? null, editar: a.editar }))) }
    else { if (explicaIA) setExplica(explicaIA); setMsgs(m => [...m, { de: 'pp', t: explicaIA || `${r.titulo}.` }, ...(primeraVez ? [{ de: 'pp' as const, t: 'Te he preparado tu caso aquí debajo: lo que dice la norma, lo que se paga normalmente y el escrito listo para mandar.' }] : [])]) }
    if (primeraVez) { setListo(true); medir('reclamar', { sector: x.n ?? 'otro', k: `${x.m ?? 'caro'}_chat` }); setTimeout(() => document.getElementById('rc-caso')?.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' }), Math.min(3600, 1300 + (explicaIA || r.titulo).split(/\s+/).length * 35)) }
  }

  async function responder(texto: string, set: Estado | null) {
    if (pensando) return
    const limpio = texto.replace(/\s+/g, ' ').trim().slice(0, 500)
    if (!limpio) return
    if (!set && PERSONAL.some(re => re.test(limpio))) { setAviso('Quita el teléfono, el email o el DNI: no los necesitamos para tu caso.'); return }
    setAviso(''); setT(''); setRapidas([]); setEditando(null)
    const campo = preg?.campo, nuevas = new Set(hechas); if (campo && campo !== 'listo') nuevas.add(campo)
    const conv: Mensaje[] = [...msgs, { de: 'tu', t: limpio }]
    setMsgs(conv)
    let x: Estado = set ? { ...est, ...set } : leer(limpio, est, campo)
    setPensando(true)
    const ia = await entenderReclamacion(conv, caso ? { n: caso.n, m: caso.m } : undefined)
    if (ia) {
      x = { ...x, ...(ia.n && !set?.n ? { n: ia.n as Negocio } : {}), ...(ia.m && !set?.m ? { m: ia.m as Motivo } : {}), ...(ia.cobrado && !(set && 'cobrado' in set) ? { cobrado: ia.cobrado } : {}), ...(ia.presupuesto && !(set && 'presupuesto' in set) ? { presupuesto: ia.presupuesto } : {}), ...(ia.fecha ? { fecha: ia.fecha } : {}), ...(ia.que ? { que: ia.que } : {}) }
      if (!x.k && (ia.trabajo || ia.sector)) { const y = leer(`${ia.trabajo} ${ia.sector}`, x); if (y.k) x = { ...x, sector: y.sector, k: y.k, que: x.que || y.que } }
    }
    await new Promise(r => setTimeout(r, ia ? 150 : 650))
    setPensando(false); setEst(x); setHechas(nuevas)
    const sig = siguiente(x, nuevas); setPreg(sig)
    if (sig.campo !== 'listo') {
      setMsgs(m => [...m, { de: 'pp', t: ia?.pregunta && !ia.listo ? ia.pregunta : sig.texto }])
      setRapidas(ia?.opciones?.length && !ia.listo ? ia.opciones.map(o => ({ t: o, set: null })) : sig.opciones.map(o => ({ t: o.t, set: o.set })))
    } else terminar(x, ia?.explica ?? '', !listo)
    setTimeout(() => entrada.current?.focus({ preventScroll: true }), 50)
  }

  // Corregir a mano una pieza del caso (o rellenarlo todo sin chat)
  const fijar = (campo: string, v: Estado) => {
    const x = { ...est, ...v }, nuevas = new Set(hechas); nuevas.add(campo)
    if (campo === 'que' && v.que) { const y = leer(v.que, { ...x, sector: undefined, k: undefined }); if (y.k) Object.assign(x, { sector: y.sector, k: y.k }) }
    setEst(x); setHechas(nuevas); setEditando(null)
    const sig = siguiente(x, nuevas)
    if (sig.campo === 'listo' && !listo) { setPreg(sig); setRapidas([]); terminar(x, '', true) }
    else if (sig.campo !== 'listo' && msgs.length) { setPreg(sig); setRapidas(sig.opciones.map(o => ({ t: o.t, set: o.set }))) }
    else if (listo) {
      // Ya estaba el caso: si ahora algo no cuadra (o ya cuadra), se dice en el chat
      const g = incoherencias(x, fecha || x.fecha || '').find(f => f.grave)
      if (g) { setMsgs(m => [...m, { de: 'pp', t: `Un momento: ${g.texto}` }]); setRapidas(g.arreglos.map(a => ({ t: a.t, set: a.set ?? null, editar: a.editar }))) }
      else if (grave) { setMsgs(m => [...m, { de: 'pp', t: 'Ahora sí cuadra. Te he preparado el caso aquí debajo.' }]); setRapidas([]); setTimeout(() => document.getElementById('rc-caso')?.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' }), 700) }
    }
  }
  const arreglar = (a: Arreglo) => {
    if (a.editar) { setEditando(a.editar); document.getElementById('rc-tarjeta')?.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' }) }
    else if (a.set) fijar(Object.keys(a.set)[0] ?? 'arreglo', a.set)
  }
  const piezas: { c: Pieza; et: string; v: string }[] = [
    { c: 'n', et: 'Quién', v: est.n ? NEG_CORTO[est.n] : '' },
    { c: 'm', et: 'Qué pasó', v: est.m ? MOT_CORTO[est.m] : '' },
    { c: 'cobrado', et: 'Te cobraron', v: est.cobrado ? eur(est.cobrado) : '' },
    ...(est.m === 'supera' ? [{ c: 'presupuesto' as Pieza, et: 'Presupuesto', v: est.presupuesto ? eur(est.presupuesto) : '' }] : []),
    { c: 'que', et: 'El trabajo', v: habitual?.nombre ?? (est.que ? est.que.replace(/^el trabajo de /, '') : '') },
  ]
  const empezado = msgs.some(m => m.de === 'tu')
  const copiar = async () => { try { await navigator.clipboard.writeText(texto); setCopiado(true); setTimeout(() => setCopiado(false), 2200); medir('reclamar', { sector: e.n, k: e.m }) } catch { /* sin portapapeles */ } }
  const correo = () => medir('reclamar', { sector: e.n, k: `${e.m}_email` })
  const campoTxt = 'h-11 w-full rounded-full bg-suave px-4 text-[15.5px] outline-none ring-1 ring-[#e3d6c0] focus:ring-2 focus:ring-azul'

  return (
    <main className="bg-suave text-azul">
      <section className="mx-auto max-w-[860px] px-4 pt-8 sm:px-8 sm:pt-12">
        {caso && <nav className="mb-3 text-[14px] text-[#6b6455]"><a href={url('reclamar')} className="underline underline-offset-2 hover:text-azul">Reclamar un cobro de más</a></nav>}
        <h1 className="display text-[36px] leading-[1.02] sm:text-[58px]">{caso ? caso.h1 : '¿Te han cobrado de más?'}</h1>
        <p className="mt-4 max-w-[640px] text-[17px] leading-relaxed text-[#5f594d]">{caso ? caso.intro : 'Cuéntamelo como se lo contarías a un amigo. Te digo si puedes reclamar, qué dice la norma, lo que paga la gente por lo mismo y te dejo el escrito listo para mandar.'}</p>
      </section>

      <section className="mx-auto max-w-[860px] px-4 pb-4 pt-8 sm:px-8">
        <div id="rc-tarjeta" className="scroll-mt-24 rounded-[32px] bg-white p-2 shadow-[0_30px_60px_-40px_rgba(31,42,72,.45)] ring-1 ring-[#e8dcc8]">
          {/* Lo que he entendido: cada pieza se enciende al detectarla y se puede tocar para cambiarla */}
          <div className="flex flex-wrap items-center gap-2 rounded-[26px] bg-suave/70 px-3 py-3 sm:px-4">
            <span className="mr-1 text-[13px] text-[#8a7f6e]">{empezado || listo ? 'Lo que he entendido' : 'Tu caso'}</span>
            {piezas.map(p => (
              <button key={p.c} type="button" onClick={() => setEditando(editando === p.c ? null : p.c)} aria-expanded={editando === p.c}
                className={cn('group inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13.5px] transition-colors', p.v ? 'pp-pieza-on bg-azul text-white' : 'border border-dashed border-[#cdbfa6] text-[#8a7f6e] hover:border-azul hover:text-azul', editando === p.c && 'ring-2 ring-melocoton ring-offset-2 ring-offset-white')}>
                {p.v ? <><Check className="h-3.5 w-3.5 text-melocoton" /><span className="text-white/60">{p.et}</span><b className="font-semibold">{p.v}</b></> : <>{p.et}<Pencil className="h-3 w-3 opacity-60" /></>}
              </button>))}
          </div>
          {editando && <div className="pp-burbuja mx-2 mt-2 rounded-[22px] bg-suave/60 p-4">
            {editando === 'n' && <div className="flex flex-wrap gap-2">{NEGOCIOS.map(([k, tx]) => <button key={k} type="button" onClick={() => fijar('n', { n: k })} className={cn('rounded-full px-3.5 py-2 text-left text-[14px] ring-1 ring-[#e3d6c0]', est.n === k ? 'bg-azul text-white' : 'bg-white hover:bg-suave')}>{tx}</button>)}</div>}
            {editando === 'm' && <div className="flex flex-wrap gap-2">{MOTIVOS.map(([k, tx]) => <button key={k} type="button" onClick={() => fijar('m', { m: k })} className={cn('rounded-full px-3.5 py-2 text-left text-[14px] ring-1 ring-[#e3d6c0]', est.m === k ? 'bg-azul text-white' : 'bg-white hover:bg-suave')}>{tx}</button>)}</div>}
            {(editando === 'cobrado' || editando === 'presupuesto') && <form className="flex flex-wrap items-center gap-2" onSubmit={x => { x.preventDefault(); const v = Number(String(new FormData(x.currentTarget).get('v')).replace(/\./g, '').replace(',', '.')); if (v > 0 && v < 1e6) fijar(editando, { [editando]: v }) }}>
              <label className="text-[14px] font-semibold" htmlFor="rc-v">{editando === 'cobrado' ? 'Lo que te cobraron' : 'Lo que ponía el presupuesto'}</label>
              <span className="flex h-11 items-center gap-2 rounded-full bg-white px-4 ring-1 ring-[#e3d6c0] focus-within:ring-2 focus-within:ring-azul"><input id="rc-v" name="v" inputMode="decimal" autoFocus defaultValue={(editando === 'cobrado' ? est.cobrado : est.presupuesto) || ''} className="w-28 bg-transparent text-[16px] outline-none" /><span className="text-[#8a7f6e]">€</span></span>
              <button className="pildora h-11 bg-azul px-5 text-[14.5px] font-semibold text-white">Guardar</button></form>}
            {editando === 'que' && <form className="flex flex-wrap items-center gap-2" onSubmit={x => { x.preventDefault(); const v = String(new FormData(x.currentTarget).get('v')).trim().slice(0, 80); if (v) fijar('que', { que: v }) }}>
              <label className="sr-only" htmlFor="rc-q">Qué te hicieron</label>
              <input id="rc-q" name="v" autoFocus defaultValue={est.que ?? ''} placeholder="el cambio de embrague, la reparación de la lavadora…" className={cn(campoTxt, 'min-w-0 flex-1 bg-white')} />
              <button className="pildora h-11 bg-azul px-5 text-[14.5px] font-semibold text-white">Guardar</button></form>}
          </div>}

          {/* La conversación */}
          {empezado || msgs.length ? <div ref={lista} className="max-h-[56vh] min-h-[180px] space-y-5 overflow-y-auto px-4 pb-2 pt-6 sm:px-6">
            {msgs.map((m, i) => m.de === 'tu'
              ? <div key={i} className="pp-burbuja flex justify-end"><p className="max-w-[82%] rounded-[22px] rounded-br-[8px] bg-azul px-4 py-3 text-[15.5px] leading-relaxed text-white">{m.t}</p></div>
              : <div key={i} className="flex gap-3"><img src="/favicon.svg" alt="" className="pp-burbuja mt-0.5 h-8 w-8 shrink-0 rounded-[10px]" /><p className="max-w-[88%] pt-1 text-[16px] leading-relaxed"><Palabras t={m.t} /></p></div>)}
            {pensando && <div className="flex gap-3"><img src="/favicon.svg" alt="" className="h-8 w-8 shrink-0 rounded-[10px]" /><span className="pp-escribe flex items-center gap-1.5 pt-3" aria-label="Pensando"><span className="h-2 w-2 rounded-full bg-azul" /><span className="h-2 w-2 rounded-full bg-azul" /><span className="h-2 w-2 rounded-full bg-azul" /></span></div>}
            {!pensando && rapidas.length > 0 && <div className="flex flex-wrap gap-2 pl-11">{rapidas.map((c, i) => (
              <button key={c.t} type="button" onClick={() => c.editar ? arreglar({ t: c.t, editar: c.editar }) : c.set && listo ? (setMsgs(m => [...m, { de: 'tu', t: c.t }]), setRapidas([]), fijar(Object.keys(c.set)[0] ?? 'arreglo', c.set)) : responder(c.t, c.set)} className="pp-burbuja rounded-full bg-white px-3.5 py-2 text-[14px] ring-1 ring-[#d9ccb6] hover:bg-suave hover:ring-azul" style={{ animationDelay: `${i * 60 + 200}ms` }}>{c.t}</button>))}
            </div>}
            {listo && !pensando && <div className="pl-11"><a href="#rc-caso" onClick={x => { x.preventDefault(); document.getElementById('rc-caso')?.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' }) }} className="pp-burbuja inline-flex items-center gap-1.5 rounded-full bg-melocoton px-4 py-2 text-[14px] font-semibold text-azul">Ver tu caso<ArrowDown className="h-4 w-4" /></a></div>}
          </div> : null}

          {/* Escribir */}
          <form onSubmit={x => { x.preventDefault(); responder(t, null) }} className={cn('p-2', (empezado || msgs.length) && 'pt-3')}>
            <div className={cn('rounded-[26px] bg-suave/70 ring-1 ring-[#e3d6c0] transition-shadow focus-within:ring-2 focus-within:ring-azul', !empezado && !msgs.length && 'bg-white')}>
              <label htmlFor="rc-chat" className="sr-only">Cuéntame qué ha pasado</label>
              <textarea id="rc-chat" ref={entrada} rows={empezado || msgs.length ? 1 : 3} value={t} onChange={x => setT(x.target.value.slice(0, 500))} onKeyDown={x => { if (x.key === 'Enter' && !x.shiftKey) { x.preventDefault(); responder(t, null) } }}
                placeholder={preg && preg.campo !== 'listo' ? 'Escribe tu respuesta…' : listo ? '¿Algo más? Cuéntamelo y lo corrijo' : 'El taller me cobró… por… y no me…'} className={cn('block w-full resize-none bg-transparent px-5 pt-4 leading-snug outline-none placeholder:text-[#a2957f]', empezado || msgs.length ? 'min-h-12 text-[16px]' : 'min-h-[104px] text-[18px] sm:text-[20px]')} />
              <div className="flex items-center justify-between gap-3 px-3 pb-3 pt-1">
                <span className="pl-2 text-[12.5px] leading-snug text-[#8a7f6e]">Sin nombres ni datos personales. No guardamos lo que escribes.</span>
                <button type="submit" disabled={!t.trim() || pensando} aria-label="Enviar" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-azul text-white transition-[transform,opacity] hover:scale-105 disabled:opacity-30"><ArrowUp className="h-5 w-5" /></button>
              </div>
            </div>
            {aviso && <p role="alert" className="mt-2 px-4 text-[13.5px] text-[#b2452f]">{aviso}</p>}
          </form>

          {/* Antes de empezar: ejemplos para tocar */}
          {!empezado && !msgs.length && <div className="grid gap-2 px-2 pb-2 sm:grid-cols-2">{EJEMPLOS.map((x, i) => { const I = EJ_ICONO[i] ?? Car; return (
            <button key={x} type="button" onClick={() => responder(x, null)} className="pp-burbuja flex items-start gap-3 rounded-[22px] bg-suave/60 p-4 text-left text-[14.5px] leading-snug text-[#4c473d] transition-colors hover:bg-suave" style={{ animationDelay: `${i * 70}ms` }}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-azul ring-1 ring-[#e3d6c0]"><I className="h-[18px] w-[18px]" /></span><span>«{x}»</span></button>) })}
          </div>}
        </div>
        {!listo && <p className="mt-3 px-2 text-center text-[13.5px] text-[#8a7f6e]">¿Prefieres no escribir? Toca las piezas de arriba y rellénalo tú.</p>}
      </section>

      {listo && <section className="mx-auto max-w-[860px] px-1 pt-6 sm:px-6">
        {grave ? <HojaRevisa key="revisa" fallos={fallos} arreglar={arreglar} /> : <Expediente key="caso" e={e} explica={explica} h={habitual} puntos={puntos} avisos={fallos.filter(f => !f.fecha)} arreglar={arreglar} />}
      </section>}

      <section className="mx-auto max-w-[860px] px-4 pb-12 sm:px-8">
        <article>
          {listo && !grave && <div className="mt-12">
            <H2>El escrito, listo para mandar</H2>
            <p className="mt-2 text-[15px] leading-relaxed text-[#5f594d]">Pon el nombre de la empresa y la fecha, y mándalo por correo o por su formulario. Guarda una copia. Si reclamas en el local, copia lo mismo en la hoja de reclamaciones.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_220px]">
              <label className="block text-[13.5px] font-semibold">Empresa<input value={empresa} maxLength={80} onChange={x => setEmpresa(x.target.value)} placeholder="Viene en la factura" className={cn(campoTxt, 'mt-1 bg-white font-normal')} /></label>
              <label className="block text-[13.5px] font-semibold">Fecha del cobro<input type="date" max={hoyLocal()} value={fecha || est.fecha || ''} onChange={x => setFecha(x.target.value)} className={cn(campoTxt, 'mt-1 bg-white font-normal')} /></label>
            </div>
            {fallos.filter(f => f.fecha).map(f => <p key={f.texto} role="alert" className="mt-3 flex gap-2.5 rounded-[14px] bg-[#FBF1E6] px-4 py-3 text-[14px] leading-relaxed"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D9822B]" />{f.texto}</p>)}
            <div className="pp-escrito relative mt-4 bg-white px-6 pb-12 pt-7 text-[15px] leading-relaxed shadow-[0_18px_40px_-30px_rgba(31,42,72,.55)] ring-1 ring-[#eadfce] sm:px-9" style={{ mask: ZIGZAG, WebkitMask: ZIGZAG, borderRadius: '20px 20px 0 0' }}>
              {texto.split('\n\n').map((x, i) => <p key={i} className="pp-linea-escrito whitespace-pre-line [&+p]:mt-3.5" style={{ ['--i' as string]: i }}>{x}</p>)}
            </div>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <a href={mailtoCarta(e)} onClick={correo} className="pildora h-12 gap-2 bg-azul px-6 text-[15px] font-semibold text-white hover:bg-noche"><Mail className="h-4 w-4" />Enviar por email</a>
              <button type="button" onClick={copiar} className="pildora h-12 gap-2 bg-white px-6 text-[15px] font-semibold ring-1 ring-[#e3d6c0] hover:bg-[#fffdf8]">{copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copiado ? 'Copiado' : 'Copiar el escrito'}</button>
            </div>
            <p className="mt-2 text-[13.5px] text-[#6b6455]">«Enviar por email» abre tu correo con el escrito ya puesto: solo falta la dirección de la empresa (suele venir en la factura o en su web).</p>
          </div>}

          {caso && <div className="mt-12"><H2>Lo que conviene saber</H2><ul className="mt-4 space-y-2.5">{caso.consejos.map(x => <li key={x} className="flex gap-2.5 text-[15px] leading-relaxed"><span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-azul/50" />{x}</li>)}</ul>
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
