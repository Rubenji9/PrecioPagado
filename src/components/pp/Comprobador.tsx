import { colorGrupo, useTema } from '@/lib/tema'
import { rutaActual } from '@/lib/ruta'
import { pendienteSeguros, ASESOR_ACTIVO } from '@/lib/asesorSeguros'
import { SEGUROS_ACTIVO } from '@/lib/datos'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Search, X, ArrowRight, FileUp, CircleHelp, Share2, Check, LoaderCircle, Smartphone } from 'lucide-react'
import { dibujarTarjeta } from '@/lib/tarjetaStory'
import { eur, pendiente } from '@/lib/datos'
import { OPCIONES, sugerir, entenderSeguro, textoPeriodo, precioEn, analizar, juzgar, cifraRara, frente, paginaDe, nombreSector, compartido, enlaceDe, type Opcion, type Analisis } from '@/lib/comprobar'
import { medir, textoLibre } from '@/lib/medir'
import { Avisos } from './Avisos'
import { ComoCalculamos, fechaActualizado } from './Confianza'
import { Responder } from './Responder'
import { iaBuscador, entenderBusqueda } from '@/lib/firebase'
import { ICONOS_SECTOR, ir } from './comun'
import { CurvaLed } from './Curva'
import { ZONAS, LED_FUENTE } from './Led'
import { cn } from '@/lib/utils'

const EJEMPLOS: [string, string, number][] = [['talleres', 'embrague', 1200], ['dentistas', 'empaste', 90], ['reformas', 'pintar_piso', 900], ['veterinarios', 'castracion_gato', 120], ['hogar', 'desatasco', 150], ['mudanzas', 'local', 700]]
const num = (t: string) => { const v = parseFloat(t.replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return isFinite(v) && v > 0 ? v : null }
const fmt = (v: number) => String(v).replace('.', ',')

// Barra luminosa para cuando hay pocos casos (con 5 o más se usa la curva)
// Número que cuenta hasta su valor (como un marcador que se enciende)
function Cuenta({ v }: { v: number }) {
  const [n, setN] = useState(v), previo = useRef<number | null>(null)
  useEffect(() => {
    const desde = previo.current ?? 0; previo.current = v
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || desde === v) { setN(v); return }
    let raf = 0; const t0 = performance.now(), dur = desde === 0 ? 900 : 380
    const paso = (t: number) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); setN(desde + (v - desde) * e); if (k < 1) raf = requestAnimationFrame(paso) }
    raf = requestAnimationFrame(paso); return () => cancelAnimationFrame(raf)
  }, [v])
  return <>{eur(Math.abs(n - v) < 0.01 ? v : Math.round(n))}</>
}

function BarraLed({ valores, marcador, onElegir }: { valores: { v: number; fuerte: boolean }[]; marcador: number | null; onElegir?: (v: number) => void }) {
  const v = valores.map(x => x.v), lo = Math.min(...v) * 0.8, hi = Math.max(...v) * 1.15
  const x = (n: number) => `${Math.min(100, Math.max(0, ((n - lo) / (hi - lo)) * 100))}%`
  const [activo, setActivo] = useState<number | null>(null)
  return (
    <div className="relative mt-2 h-20">
      <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-white/10" />
      <div className="absolute top-1/2 h-[3px] origin-left -translate-y-1/2 animate-[sube-x_.9s_cubic-bezier(.65,0,.35,1)_both] rounded-full" style={{ left: x(Math.min(...v)), right: `calc(100% - ${x(Math.max(...v))})`, background: `linear-gradient(90deg,${ZONAS.bien},${ZONAS.normal},${ZONAS.caro})`, boxShadow: '0 0 12px rgba(240,169,121,.45)' }} />
      {valores.map((p, i) => (
        <button key={i} type="button" aria-label={`${eur(p.v)}, ${p.fuerte ? 'pagado' : 'presupuesto o tarifa'}. Probar este precio`}
          onPointerEnter={() => setActivo(i)} onPointerLeave={() => setActivo(a => a === i ? null : a)} onFocus={() => setActivo(i)} onBlur={() => setActivo(null)}
          onClick={() => onElegir?.(p.v)}
          className="absolute top-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 animate-[aparece_.4s_ease-out_both] place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white/60" style={{ left: x(p.v), animationDelay: `${0.5 + i * 0.06}s` }}>
          <span className="h-2.5 w-2.5 rounded-full transition-transform" style={{ transform: activo === i ? 'scale(1.6)' : undefined, background: p.fuerte ? '#F6F0E6' : 'transparent', boxShadow: p.fuerte ? '0 0 10px rgba(246,240,230,.8)' : 'inset 0 0 0 1.5px rgba(246,240,230,.8)' }} />
        </button>))}
      {activo != null && <span className="pointer-events-none absolute -top-1 z-10 -translate-x-1/2 whitespace-nowrap rounded-[10px] bg-[#F6F0E6] px-2.5 py-1 text-[12.5px] text-azul" style={{ left: x(valores[activo].v) }}><b style={LED_FUENTE}>{eur(valores[activo].v)}</b> · {valores[activo].fuerte ? 'pagado' : 'presupuesto'}</span>}
      {marcador != null && <span className="pointer-events-none absolute inset-y-3 w-[2px] -translate-x-1/2 rounded bg-white shadow-[0_0_14px_rgba(255,255,255,.9)] transition-[left] duration-300" style={{ left: x(marcador) }} />}
      <span className="absolute bottom-0 left-0 text-[12px] text-white/45" style={LED_FUENTE}>{eur(Math.round(Math.min(...v)))}</span>
      <span className="absolute bottom-0 right-0 text-[12px] text-white/45" style={LED_FUENTE}>{eur(Math.round(Math.max(...v)))}</span>
    </div>
  )
}

export function Resultado({ a, precio, setPrecio, cerrar }: { a: Analisis; precio: number | null; setPrecio: (v: number | null) => void; cerrar: () => void }) {
  const tema = useTema()
  const [txt, setTxt] = useState(precio ? fmt(precio) : '')
  const v = juzgar(a, precio)
  const s = a.s
  const rara = cifraRara(a, precio)
  const color = rara || !v || !s || s.pocos || !precio ? ZONAS.normal : precio < s.p25 ? ZONAS.bien : precio <= s.p75 ? ZONAS.normal : ZONAS.caro
  const titulo = !s ? 'SIN PRECIOS PAGADOS TODAVÍA' : !precio ? 'PRECIO HABITUAL' : rara ? 'REVISA LA CIFRA' : s.pocos ? 'POCOS CASOS TODAVÍA' : precio < s.p25 ? 'BUEN PRECIO' : precio <= s.p75 ? 'LO HABITUAL' : 'CARO'
  const I = ICONOS_SECTOR[a.op.sector]
  const titulo_id = useId()
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === 'Escape' && cerrar(); addEventListener('keydown', f); document.body.style.overflow = 'hidden'; return () => { removeEventListener('keydown', f); document.body.style.overflow = '' } }, [cerrar])
  const [copiado, setCopiado] = useState(''), [enlaceVisible, setEnlaceVisible] = useState('')
  const compartir = async () => {
    const url = enlaceDe(a.op, precio)
    const texto = precio && v && s && !s.pocos && !rara
      ? `${a.op.nombre}: me piden ${eur(precio)} y según Precio Pagado es ${titulo === 'BUEN PRECIO' ? 'buen precio' : titulo === 'CARO' ? 'caro' : 'un precio normal'} (lo habitual ronda ${eur(Math.round(s.med))}). Compruébalo tú:`
      : s ? `${a.op.nombre}: lo habitual ronda ${eur(Math.round(s.med))}, según lo que ha pagado la gente de verdad. Compruébalo tú:` : `${a.op.nombre}: mira lo que ha pagado la gente de verdad:`
    medir('compartir', { sector: a.op.sector, k: a.op.k })
    try {
      if (navigator.share) { await navigator.share({ title: 'Precio Pagado', text: texto, url }); return }
      await navigator.clipboard.writeText(`${texto} ${url}`); setCopiado('Enlace copiado. Pégalo donde quieras.'); setTimeout(() => setCopiado(''), 4000)
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return
      setEnlaceVisible(`${texto} ${url}`)
    }
  }
  // Tarjeta vertical para Stories: se dibuja aquí mismo y se comparte como imagen
  const [story, setStory] = useState<{ url: string; blob: Blob } | null>(null), [haciendo, setHaciendo] = useState(false)
  useEffect(() => () => { if (story) URL.revokeObjectURL(story.url) }, [story])
  const hacerStory = async () => {
    if (!s) return
    setHaciendo(true)
    try {
      const juzgable = precio != null && v && !s.pocos && !rara
      const blob = await dibujarTarjeta({
        sector: nombreSector(a.op.sector), trabajo: a.variante?.usada ? a.variante.nombre : a.op.nombre,
        precio: juzgable ? precio : null, veredicto: juzgable ? (titulo === 'BUEN PRECIO' ? 'bien' : titulo === 'CARO' ? 'caro' : 'normal') : null,
        med: s.med, p25: s.p25, p75: s.p75, min: s.min, max: s.max, n: s.n, pagados: s.pagados, valores: a.valores.map(x => x.v),
      })
      setStory({ url: URL.createObjectURL(blob), blob }); medir('story', { sector: a.op.sector, k: a.op.k })
    } finally { setHaciendo(false) }
  }
  const compartirStory = async () => {
    if (!story) return
    const f = new File([story.blob], `precio-pagado-${a.op.k}.png`, { type: 'image/png' })
    try {
      if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title: 'Precio Pagado', text: `Compruébalo tú: ${enlaceDe(a.op, precio)}` }); return }
    } catch (e) { if ((e as Error)?.name === 'AbortError') return }
    const l = document.createElement('a'); l.href = story.url; l.download = f.name; l.click()
  }
  const verCasos = () => { if (a.op.sector === 'talleres') pendiente.precio = precio ? String(precio) : ''; cerrar(); ir(paginaDe(a.op)) }
  const lo = s ? Math.max(0, s.min * 0.75) : 0, hi = s ? s.max * 1.12 : 1
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#1F2A48]/55 sm:items-center sm:p-6" onClick={cerrar}>
      <div role="dialog" aria-modal="true" aria-labelledby={titulo_id} onClick={e => e.stopPropagation()} className="animate-capitulo max-h-[94svh] w-full max-w-[780px] overflow-y-auto rounded-t-[28px] bg-[#FBF7F0] text-azul shadow-[0_40px_90px_-30px_rgba(20,25,45,.6)] sm:rounded-[28px]">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-[#FBF7F0] px-5 pb-3 pt-5 sm:px-7">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[12.5px] font-medium ring-1 ring-[#eadfce]"><I className="h-3.5 w-3.5" />{nombreSector(a.op.sector)}</span>
            <h2 id={titulo_id} className="mt-2 truncate text-[24px] font-semibold leading-tight sm:text-[28px]">{a.variante?.usada ? a.variante.nombre : a.op.nombre}</h2>
            {a.variante && !a.variante.usada && <p className="mt-1 text-[13px] text-[#6b6455]">Aún hay pocos precios de {a.variante.nombre.toLowerCase()}: lo comparamos con todos los de {a.op.nombre.toLowerCase()}.</p>}
          </div>
          <button onClick={cerrar} aria-label="Cerrar" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white ring-1 ring-[#eadfce] hover:bg-suave"><X className="h-5 w-5" /></button>
        </div>

        {story && <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 bg-[#0d1324]/90 p-5" onClick={() => setStory(null)}>
          <img src={story.url} alt="Tarjeta para compartir con tu resultado" className="max-h-[70svh] w-auto rounded-[22px] shadow-[0_30px_80px_-20px_rgba(0,0,0,.7)]" onClick={e => e.stopPropagation()} />
          <div className="flex w-full max-w-[420px] gap-2" onClick={e => e.stopPropagation()}>
            <button onClick={compartirStory} className="pildora h-12 flex-1 gap-2 bg-melocoton px-5 text-[15px] font-semibold text-azul hover:bg-[#f4b98f]"><Share2 className="h-4 w-4" />Compartir imagen</button>
            <button onClick={() => setStory(null)} className="pildora h-12 px-5 text-[15px] text-white ring-1 ring-white/30 hover:bg-white/10">Cerrar</button>
          </div>
          <p className="text-[13px] text-white/60">En el móvil se abre para elegir Instagram, WhatsApp… En el ordenador, se descarga.</p>
        </div>}
        <div className="px-3 sm:px-5">
          <div className="rounded-[24px] bg-[#131a2e] p-5 text-suave sm:p-7">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[12.5px] font-semibold tracking-[0.14em]" style={{ color }}>{titulo}</p>
                <p className="mt-2 text-[52px] leading-none tracking-[0.02em] sm:text-[64px]" style={{ ...LED_FUENTE, color, textShadow: `0 0 22px ${color}66` }}>{precio || s ? <Cuenta v={precio ?? Math.round(s!.med)} /> : '—'}</p>
              </div>
              <label className="flex items-center gap-2 text-[13px] text-white/60">{precio ? 'Prueba otro' : 'Te piden'}
                <span className="relative"><input inputMode="decimal" value={txt} onChange={e => { const t = e.target.value.replace(/[^\d.,]/g, ''); setTxt(t); setPrecio(num(t)) }} placeholder="0" className="h-11 w-32 rounded-[12px] bg-white/10 pl-3 pr-8 text-right text-[18px] text-white outline-none ring-1 ring-white/15 placeholder:text-white/30 focus:ring-2 focus:ring-white/50" style={LED_FUENTE} /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50">€</span></span>
              </label>
            </div>
            <p className="mt-4 max-w-xl text-[15.5px] leading-relaxed text-white/80 min-h-[calc(3*1.625em)] sm:min-h-[calc(2*1.625em)]">
              {!s ? 'Aún no tenemos precios pagados ni tarifas publicadas de este trabajo. Abajo ves cómo queda tu precio frente a las referencias que sí hay.'
                : !precio ? `Es lo que se paga normalmente, con ${s.n} ${s.n === 1 ? 'precio' : 'precios'}. Escribe cuánto te piden para compararlo.`
                : rara ? `¿Seguro que son ${eur(precio)}? Lo que se paga por esto va de ${eur(Math.round(s.min))} a ${eur(Math.round(s.max))}. Si es un error, corrígelo aquí al lado.`
                : v!.texto}
            </p>
            {s && (s.n >= 5
              ? <div className="mt-4"><CurvaLed puntos={a.valores} lo={lo} hi={hi} p25={s.p25} p75={s.p75} marcador={precio} alto={170} onElegir={v => { setTxt(fmt(v)); setPrecio(v) }} /></div>
              : <BarraLed valores={a.valores} marcador={precio} onElegir={v => { setTxt(fmt(v)); setPrecio(v) }} />)}
            {s && <p className="mt-3 text-[13px] text-white/50">{s.n} {s.n === 1 ? 'precio' : 'precios'} {textoPeriodo(a)}{s.pagados === 0
              ? `: ${a.op.sector === 'talleres' ? 'presupuestos' : 'tarifas publicadas y presupuestos'}. Aún no hay ninguno pagado de verdad: si lo pagas, tu factura sería la primera. Actualizado el ${fechaActualizado()}.`
              : `, ${s.pagados} ${s.pagados === 1 ? 'pagado' : 'pagados'} de verdad${s.pagados < s.n ? (a.op.sector === 'talleres' ? ' y el resto presupuestos' : ' y el resto presupuestos o tarifas publicadas') : ''}. Los puntos llenos son pagados. Actualizado el ${fechaActualizado()}.`}</p>}
          </div>
        </div>

        <div className="space-y-6 px-5 py-6 sm:px-7">
          {precio && s && !s.pocos && !rara && precio > s.med && <Responder a={a} precio={precio} />}
          {a.rangos.length > 0 && <div>
            <h3 className="text-[15px] font-semibold">{precio ? 'Tu precio frente a cada tipo de referencia' : 'Referencias por tipo'}</h3>
            <ul className="mt-3 divide-y divide-[#efe6d8] rounded-[18px] bg-white px-4">
              {a.rangos.map(r => (
                <li key={r.g.k} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 py-3 text-[14.5px]">
                  <span className="flex min-w-0 items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colorGrupo(r.g.color, tema) }} /><span className="truncate">{r.g.nombre}</span><span className="shrink-0 text-[12.5px] text-[#8a7f6e]">{r.n}</span></span>
                  <span className="text-right tabular-nums">{r.min === r.max ? eur(r.min) : `${Math.round(r.min).toLocaleString('es-ES')}–${eur(Math.round(r.max))}`}</span>
                  {precio && <span className={cn('col-span-2 text-[13px]', frente(precio, r) === 'por encima' ? 'text-[#c46a2f]' : frente(precio, r) === 'por debajo' ? 'text-[#3f7d5c]' : 'text-[#6b6455]')}>Tu precio está {frente(precio, r)}{frente(precio, r) === 'dentro' ? ' de este rango' : ''}</span>}
                </li>
              ))}
            </ul>
          </div>}

          {(a.nota || a.preguntas.length > 0) && <div className={cn('grid gap-4', a.nota && a.preguntas.length > 0 && 'sm:grid-cols-2')}>
            {a.nota && <div className="rounded-[18px] bg-white p-4"><h3 className="text-[14.5px] font-semibold">Qué suele incluir</h3><p className="mt-1.5 text-[14.5px] leading-relaxed text-[#5f594d]">{a.nota}</p></div>}
            {a.preguntas.length > 0 && <div className="rounded-[18px] bg-white p-4"><h3 className="flex items-center gap-1.5 text-[14.5px] font-semibold"><CircleHelp className="h-4 w-4" />Pregunta antes de aceptar</h3><ul className="mt-1.5 list-disc space-y-1 pl-5 text-[14.5px] leading-snug text-[#5f594d]">{a.preguntas.slice(0, 3).map(p => <li key={p}>{p}</li>)}</ul></div>}
          </div>}

          {a.op.sector === 'dentistas' && SEGUROS_ACTIVO && <button onClick={() => { cerrar(); ir('seguro-dental') }} className="flex w-full items-center justify-between gap-3 rounded-[18px] bg-white p-4 text-left text-[14.5px] ring-1 ring-[#eadfce] hover:bg-[#fffdf8]"><span><b className="block">¿Te compensa un seguro dental?</b><span className="text-[#6b6455]">Calcúlalo con los tratamientos que necesitas</span></span><ArrowRight className="h-5 w-5 shrink-0" /></button>}
          {s && <ComoCalculamos sector={a.op.sector} n={s.n} pagados={s.pagados} />}
          <Avisos key={`${a.op.sector}.${a.op.k}`} a={a} precio={precio} />
          {(copiado || enlaceVisible) && <div role="status" className="rounded-[14px] bg-white px-4 py-3 text-[14px] ring-1 ring-[#eadfce]">{copiado || <>Copia este texto para compartirlo:<textarea readOnly value={enlaceVisible} onFocus={e => e.target.select()} className="mt-2 h-20 w-full resize-none rounded-[10px] bg-suave p-2 text-[13px] outline-none" /></>}</div>}
          <div className="flex flex-col gap-3 sm:flex-row">
            <button onClick={compartir} className="pildora h-12 gap-2 bg-melocoton px-5 text-[15px] font-semibold text-azul hover:bg-[#f4b98f]">{copiado ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}Compartir</button>
            {s && <button onClick={hacerStory} disabled={haciendo} className="pildora h-12 gap-2 bg-white px-5 text-[15px] font-semibold ring-1 ring-azul/15 hover:bg-suave disabled:opacity-60"><Smartphone className="h-4 w-4" />{haciendo ? 'Creando…' : 'Para Stories'}</button>}
            <button onClick={verCasos} className="pildora h-12 sm:flex-1 gap-2 bg-azul px-5 text-[15px] text-white hover:bg-noche">Ver cada precio y su fuente<ArrowRight className="h-4 w-4" /></button>
            <button onClick={() => { cerrar(); ir('subir') }} className="pildora h-12 sm:flex-1 gap-2 px-5 text-[15px] ring-1 ring-azul/20 hover:bg-white"><FileUp className="h-4 w-4" />Cuando lo pagues, súbelo</button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

// Buscador del comprobador. grande: versión principal del inicio. sector: limita a un sector (páginas de sector).
const irASeguros = (t: string) => { pendienteSeguros.texto = t.trim(); ir('seguros') }
const irARenovacion = (t: string) => {
  const n = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const nums = [...n.matchAll(/(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?\s*(€|eur\w*|%|anos?|meses?)?/g)].filter(m => !m[3] || /^(€|eur)/.test(m[3])).map(m => parseFloat(m[1].replace(/\./g, '') + (m[2] ? '.' + m[2] : '')))
  const tipo = /moto/.test(n) ? 'moto' : /coche|auto|vehiculo/.test(n) ? 'coche' : /hogar|casa|piso|vivienda/.test(n) ? 'hogar' : /dental|dentista/.test(n) ? 'dental' : /salud|medico|sanitas|adeslas|asisa/.test(n) ? 'salud' : /deceso|entierro/.test(n) ? 'decesos' : /vida/.test(n) ? 'vida' : undefined
  pendienteSeguros.renovacion = { tipo, antes: nums.length >= 2 ? nums[0] : undefined, ahora: nums.length >= 2 ? nums[1] : nums[0] }
  ir('seguros')
}

export function Comprobador({ grande, sector, ejemplos = true, ejemplosMovil = true }: { grande?: boolean; sector?: string; ejemplos?: boolean; ejemplosMovil?: boolean }) {
  const [q, setQ] = useState(''), [sel, setSel] = useState<Opcion | null>(null), [ptxt, setPtxt] = useState('')
  const [abierto, setAbierto] = useState(false), [activo, setActivo] = useState(0), [foco, setFoco] = useState(false), [error, setError] = useState('')
  const [res, setRes] = useState<{ a: Analisis; precio: number | null } | null>(null)
  const [pensando, setPensando] = useState<number | null>(null)
  const lista = useMemo(() => sel && q === sel.nombre ? [] : sugerir(q, sector), [q, sel, sector])
  const ref = useRef<HTMLInputElement>(null), id = useId()
  useEffect(() => { const f = () => { ref.current?.focus({ preventScroll: true }) }; addEventListener('pp-comprobar', f); return () => removeEventListener('pp-comprobar', f) }, [])
  // Si se llega desde un enlace compartido, se abre directamente ese resultado
  useEffect(() => {
    if (!grande) return
    const abrir = (desdeEnlace: boolean) => {
      if (!compartido.v) return
      const { op, precio } = compartido.v; compartido.v = null
      setSel(op); setQ(op.nombre); setPtxt(precio ? fmt(precio) : '')
      setRes({ a: analizar(op), precio })
      medir(desdeEnlace ? 'abrir_compartido' : 'comprobar', { sector: op.sector, k: op.k, veredicto: 'sin_precio' })
    }
    abrir(true)
    const f = () => abrir(false)
    addEventListener('pp-abrir', f); return () => removeEventListener('pp-abrir', f)
  }, [grande])
  const cerrarResultado = () => { setRes(null); if (rutaActual().startsWith('c=')) ir('', { arriba: false, reemplazar: true }) }

  const elegir = (o: Opcion) => { setSel(o); setQ(o.nombre); setAbierto(false); setError('') }
  const comprobar = async (o?: Opcion | null, p?: number | null) => {
    if (pensando != null) return
    let op = o ?? sel ?? null
    const precio = p !== undefined ? p : num(ptxt) ?? precioEn(q)
    // Comisiones del banco: tienen su propia herramienta
    if (!op && /\bbancos?\b|comisi[oó]n(es)? de (mantenimiento|la cuenta|mi cuenta)|mantenimiento de (la |mi )?cuenta|estado de comisiones/i.test(q)) { ir('banco'); return }
    // Renovación del seguro: "me suben el seguro del coche de 480 a 530" → la calculadora de renovación con los números
    if (SEGUROS_ACTIVO && !op && /seguro|p[oó]liza/i.test(q) && /sub(e|en|ido|ida|ir)|renova|increment|encarec/i.test(q)) { irARenovacion(q); return }
    // Qué seguros necesita: cuenta su situación o lo pregunta (sin precio) → el asesor de seguros con su texto
    if (ASESOR_ACTIVO && !op && !precio && (/qu[eé] seguros?|seguros? (necesito|me (conviene|hace falta|hacen falta))|necesito (alg[uú]n |un )?seguro|me conviene (un )?seguro/i.test(q) || (/seguro/i.test(q) && /\b\d{2} a[nñ]os|hipoteca|alquiler|hijos?|perro|gato|aut[oó]nomo/i.test(q)))) { irASeguros(q); return }
    if (!op && q.trim()) {
      const e = entenderSeguro(q, sector)
      op = e.fuerte ? e.op : null
      // Si no está claro, le preguntamos a la IA en vez de dar un resultado que no tiene que ver
      if (!op && iaBuscador()) {
        setPensando(-1); setAbierto(false)
        const r = await entenderBusqueda(q)
        setPensando(null)
        if (r) {
          const x = r.k ? OPCIONES.find(z => z.sector === r.sector && z.k === r.k && (!sector || z.sector === sector)) : undefined
          if (r.intencion === 'banco') { ir('banco'); return }
          if (r.intencion === 'asesor_seguros') { ASESOR_ACTIVO ? irASeguros(q) : ir('seguros'); return }
          if (x) op = x
          else {
            const que = r.que || textoLibre(q)
            if (que.length > 2) medir('sin_resultado', { sector: sector ?? '', k: textoLibre(r.sectorNuevo || que) })
            setError(`Aún no tenemos precios de ${que}${sector && r.k ? ' en este sector' : ''}. Lo apuntamos: lo que más se busca es lo próximo que añadimos.`); return
          }
        }
      }
      // Sin IA (o si falla) no adivinamos: mejor que la persona elija entre las sugerencias
      if (!op && e.op) { setError('No tenemos claro qué es. Elige una de las sugerencias o escríbelo de otra forma.'); setAbierto(true); return }
    }
    if (!op) {
      if (q.trim()) { const k = textoLibre(q); if (k.length > 2) medir('sin_resultado', { sector: sector ?? '', k }) }
      setError(q.trim() ? 'Aún no tenemos precios de eso. Lo apuntamos: lo que más se busca es lo próximo que añadimos.' : 'Escribe qué te van a hacer.'); return
    }
    if (precio && !ptxt) setPtxt(fmt(precio))
    setSel(op); setQ(op.nombre); setAbierto(false); setError('')
    const a = analizar(op, q)
    // Un instante de "comparando" para que se entienda que se calcula con precios reales
    const lento = grande && !matchMedia('(prefers-reduced-motion: reduce)').matches
    if (lento) { setPensando(a.n); setTimeout(() => { setPensando(null); setRes({ a, precio }) }, 750) } else setRes({ a, precio })
    medir('comprobar', { sector: op.sector, k: op.k, conPrecio: !!precio, veredicto: cifraRara(a, precio) ? 'cifra_rara' : precio && a.s ? (a.s.pocos ? 'pocos' : precio < a.s.p25 ? 'bien' : precio <= a.s.p75 ? 'normal' : 'caro') : 'sin_precio', n: a.n })
  }
  const tecla = (e: React.KeyboardEvent) => {
    if (!lista.length || !abierto) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActivo(i => (i + 1) % lista.length) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActivo(i => (i - 1 + lista.length) % lista.length) }
    if (e.key === 'Enter') { e.preventDefault(); elegir(lista[activo]) }
    if (e.key === 'Escape') setAbierto(false)
  }
  const ej = sector ? OPCIONES.filter(o => o.sector === sector).slice(0, 4).map(o => [o.sector, o.k, 0] as [string, string, number]) : EJEMPLOS

  return (
    <div>
      <form data-forma={grande ? '' : undefined} onSubmit={e => { e.preventDefault(); comprobar() }} className={cn('relative rounded-[22px] bg-white ring-1 transition-shadow', foco ? 'ring-2 ring-azul shadow-[0_20px_50px_-28px_rgba(31,42,72,.55)]' : 'ring-[#e4d9c7]', grande ? 'p-2' : 'p-1.5')}>
        <div className={cn('flex flex-col gap-1.5', !grande && 'sm:flex-row sm:items-stretch')}>
          <label className="relative flex min-w-0 flex-1 items-center gap-3 rounded-[16px] px-3 hover:bg-[#fbf7f0]" htmlFor={`${id}q`}>
            <Search data-forma-icono={grande ? '' : undefined} className={cn('shrink-0 text-[#8a7f6e]', grande ? 'h-5 w-5' : 'h-4 w-4')} />
            <span className="min-w-0 flex-1 py-1.5 sm:py-2">
              <span className="block text-[12px] font-semibold text-[#8a7f6e]">Trabajo o tratamiento</span>
              <input id={`${id}q`} ref={ref} data-comprobador={grande ? 'principal' : undefined} value={q} autoComplete="off" role="combobox" aria-expanded={abierto && lista.length > 0} aria-controls={`${id}l`} aria-autocomplete="list"
                onChange={e => { setQ(e.target.value); setSel(null); setAbierto(true); setActivo(0); setError('') }} onKeyDown={tecla}
                onFocus={() => { setFoco(true); setAbierto(true) }} onBlur={() => { setFoco(false); setTimeout(() => setAbierto(false), 150) }}
                placeholder={sector ? 'Busca un trabajo' : 'Embrague, empaste, pintar el piso…'} className={cn('w-full bg-transparent outline-none placeholder:text-[#b3a893]', grande ? 'text-[18px]' : 'text-[16px]')} />
            </span>
          </label>
          <span className={cn('hidden w-px self-stretch bg-[#ece2d2]', !grande && 'sm:block')} />
          <div className={cn('flex items-stretch gap-1.5 border-t border-[#f0e8dc] pt-1.5', !grande && 'sm:contents sm:border-0 sm:pt-0')}>
          <label className={cn('flex min-w-0 flex-1 items-center gap-2 rounded-[16px] px-3 hover:bg-[#fbf7f0]', !grande && 'sm:w-[170px] sm:flex-none')} htmlFor={`${id}p`}>
            <span className="min-w-0 flex-1 py-1.5 sm:py-2">
              <span className="block text-[12px] font-semibold text-[#8a7f6e]">Cuánto te piden</span>
              <input id={`${id}p`} inputMode="decimal" value={ptxt} onChange={e => setPtxt(e.target.value.replace(/[^\d.,]/g, ''))} onFocus={() => setFoco(true)} onBlur={() => setFoco(false)} placeholder="Opcional" className={cn('w-full bg-transparent outline-none placeholder:text-[#b3a893]', grande ? 'text-[18px]' : 'text-[16px]')} />
            </span>
            <span className="text-[#8a7f6e]">€</span>
          </label>
          <button className={cn('pildora shrink-0 gap-2 self-center bg-azul text-white hover:bg-noche', grande ? 'h-12 px-5 text-[15px] sm:h-14 sm:px-7 sm:text-[16px]' : 'h-12 px-5 text-[15px]')} disabled={pensando != null}>{pensando != null ? <><LoaderCircle className="h-4 w-4 animate-spin" /><span className="hidden sm:inline">{pensando === -1 ? 'Entendiendo…' : 'Comparando…'}</span></> : <>Comprobar<ArrowRight className="hidden h-4 w-4 sm:block" /></>}</button>
          </div>
        </div>

        {pensando != null && <div aria-live="polite" className="absolute inset-x-4 -bottom-px h-[3px] overflow-hidden rounded-full"><div className="h-full w-1/3 animate-[barrido_.75s_ease-in-out_infinite] rounded-full bg-[linear-gradient(90deg,transparent,#F0A979,transparent)]" /><span className="sr-only">{pensando === -1 ? 'Entendiendo tu búsqueda' : `Comparando con ${pensando} precios`}</span></div>}
        {abierto && lista.length > 0 && (
          <ul id={`${id}l`} role="listbox" className={cn('absolute inset-x-0 z-30 overflow-hidden rounded-[18px] bg-white py-1.5 shadow-[0_24px_60px_-24px_rgba(31,42,72,.45)] ring-1 ring-[#e4d9c7]', 'top-[calc(100%+8px)]')}>
            {lista.map((o, i) => { const I = ICONOS_SECTOR[o.sector]; return (
              <li key={o.sector + o.k} role="option" aria-selected={i === activo}>
                <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => elegir(o)} onMouseEnter={() => setActivo(i)} className={cn('flex w-full items-center gap-3 px-4 py-2.5 text-left', i === activo && 'bg-suave')}>
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#f6f0e6]"><I className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1 truncate text-[15.5px] font-medium">{o.nombre}</span>
                  {!sector && <span className="hidden shrink-0 text-[13px] text-[#8a7f6e] sm:inline">{nombreSector(o.sector)}</span>}
                </button>
              </li>) })}
          </ul>
        )}
      </form>
      {error && <p role="alert" className="mt-2 text-[14px] font-medium text-[#b9542b]">{error}{q.trim() && error.startsWith('Aún no tenemos') && <> Si tienes la factura, <button type="button" onClick={() => ir('subir')} className="underline underline-offset-4">súbela</button> y contará para abrirlo.</>}</p>}
      {ejemplos && <div className={cn('mt-3 flex-wrap items-center gap-2', ejemplosMovil ? 'flex' : 'hidden sm:flex')}>
        <span className="text-[13px] text-[#8a7f6e]">Prueba:</span>
        {ej.map(([s, k, p], i) => { const o = OPCIONES.find(x => x.sector === s && x.k === k)!; return (
          <button key={s + k} type="button" onClick={() => { setPtxt(p ? fmt(p) : ''); comprobar(o, p || null) }} className={cn('h-8 rounded-full bg-white/80 px-3 text-[13px] font-medium ring-1 ring-[#e4d9c7] hover:ring-azul/40', i >= 3 && 'hidden sm:inline-block', i >= 4 && 'sm:hidden')}>{o.nombre}{p ? `, ${eur(p)}` : ''}</button>
        ) })}
      </div>}
      {res && <Resultado a={res.a} precio={res.precio} setPrecio={p => setRes(r => r && { ...r, precio: p })} cerrar={cerrarResultado} />}
    </div>
  )
}
