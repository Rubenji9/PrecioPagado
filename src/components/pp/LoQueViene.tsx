// «Lo que viene»: ideas que aún no están en la web. La gente vota cuáles quiere y las construimos en ese orden.
// Sin cuenta: un voto por persona e idea (el servidor lo controla por IP con huella; aquí se recuerda en el navegador).
import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Bell, Send, ShieldCheck, Landmark, Lightbulb, Smartphone, Building2, FileWarning, BadgeCheck, Sparkles, Glasses, Dumbbell, GraduationCap, Scissors, Baby, HeartPulse } from 'lucide-react'
import { cn } from '@/lib/utils'
import { conRutas, ir, url } from '@/lib/ruta'
import { firebaseActivo, leerVotos, votarIdea, sugerirIdea, guardarAviso } from '@/lib/firebase'
import { SEGUROS_ACTIVO } from '@/lib/datos'

type Idea = { id: string; titulo: string; texto: string; ejemplo: string; estado?: string; icono: typeof Check }
const TODAS: Idea[] = [
  { id: 'seguros', icono: ShieldCheck, titulo: 'Tus seguros, según tu vida', texto: 'Nos cuentas cómo vives (casa, hijos, coche, trabajo, mascotas) y qué tienes contratado. Te decimos qué seguros necesitas, cuáles te sobran o se repiten y dónde podrías pagar menos.', ejemplo: 'Pareja con hipoteca y un hijo: el de vida del banco y el de la tarjeta cubren lo mismo, y el de hogar está por encima de lo que suele pagarse.', estado: 'En marcha' },
  { id: 'banco', icono: Landmark, titulo: 'Lo que te cobra tu banco', texto: 'Subes el documento de comisiones que manda el banco cada enero. Te decimos cuáles se pueden quitar, cuáles reclamar y cómo hacerlo en tu banco.', ejemplo: 'Mantenimiento 240 € y tarjeta 36 €: las dos se pueden quitar.', estado: 'Casi listo' },
  { id: 'luz', icono: Lightbulb, titulo: 'Tu factura de la luz y el gas', texto: 'Con tu consumo y tu potencia, cuánto pagan otras casas parecidas y si tu tarifa tiene sentido.', ejemplo: 'Piso de 3 personas en Sevilla: la mitad paga menos de 68 € al mes.' },
  { id: 'movil', icono: Smartphone, titulo: 'Móvil y fibra', texto: 'Qué paga la gente por lo mismo que tienes tú, y cuánto te bajan si llamas para darte de baja.', ejemplo: 'Fibra 600 Mb + 2 líneas: de 38 € a 55 € al mes.' },
  { id: 'comunidad', icono: Building2, titulo: 'Comunidad de vecinos', texto: 'Cuotas, derramas y lo que cobra el administrador de fincas en edificios como el tuyo.', ejemplo: 'Administrador para 24 viviendas: entre 90 € y 160 € al mes.' },
  { id: 'reclamar', icono: FileWarning, titulo: 'Reclamar un cobro', texto: 'Si te han cobrado de más, te preparamos la reclamación con los precios de otros como prueba, lista para presentar.', ejemplo: 'Hoja de reclamaciones y escrito, rellenos en dos minutos.' },
  { id: 'sello', icono: BadgeCheck, titulo: 'Negocios que dan la cara', texto: 'Los negocios que quieran podrán salir con su nombre junto a sus precios en el mapa, y llevar el sello Precio justo si cobran lo normal. Solo si lo piden ellos.', ejemplo: 'Un taller que se apunta, con sus facturas en la media de su zona.' },
  { id: 'presupuesto', icono: Send, titulo: 'Pide presupuesto en tu zona', texto: 'Cuentas qué necesitas y se lo mandamos a negocios de tu zona que se han apuntado. Comparas lo que te contestan con lo que se paga de verdad.', ejemplo: 'Cambiar el embrague: te contestan tres talleres de tu zona y ves cuál está en lo normal.' },
  { id: 'sectores', icono: Sparkles, titulo: 'Más sectores', texto: 'Ópticas, academias, peluquerías, guarderías, gimnasios, logopedas… Los precios que nadie publica.', ejemplo: 'Gafas graduadas, una hora de academia o la cuota del gimnasio, comparadas con lo que paga la gente.' },
]
// Las ideas ya construidas no se votan
const IDEAS = TODAS.filter(i => !(SEGUROS_ACTIVO && i.id === 'seguros') && !['luz', 'movil'].includes(i.id)) // luz, gas, fibra y móvil ya tienen sus páginas
const DEMO: Record<string, number> = { seguros: 412, banco: 287, luz: 534, movil: 198, comunidad: 156, reclamar: 341, sello: 122, presupuesto: 230, sectores: 263 }
const previa = !conRutas

const leerMios = (): string[] => { try { return JSON.parse(localStorage.getItem('pp-votos') || '[]') } catch { return [] } }
const guardarMios = (v: string[]) => { try { localStorage.setItem('pp-votos', JSON.stringify(v)) } catch { /* sin almacenamiento */ } }
const miles = (n: number) => n.toLocaleString('es-ES')

export function LoQueViene({ destacar }: { destacar?: string }) {
  const [votos, setVotos] = useState<Record<string, number> | null>(null)
  const [mios, setMios] = useState<string[]>(leerMios)
  const [orden, setOrden] = useState<string[]>(IDEAS.map(i => i.id))
  const [error, setError] = useState('')

  useEffect(() => {
    let vivo = true
    const fijar = (v: Record<string, number>) => {
      if (!vivo) return
      setVotos(v)
      // Se ordena una vez al cargar (más votadas arriba); después no se mueve nada mientras votas
      setOrden(IDEAS.map(i => i.id).sort((a, b) => (v[b] ?? 0) - (v[a] ?? 0)))
    }
    if (previa || !firebaseActivo) fijar(Object.fromEntries(IDEAS.map(i => [i.id, (DEMO[i.id] ?? 0) + (leerMios().includes(i.id) ? 1 : 0)])))
    else leerVotos().then(fijar).catch(() => fijar({}))
    return () => { vivo = false }
  }, [])
  useEffect(() => { if (destacar) setTimeout(() => document.getElementById(`idea-${destacar}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 400) }, [destacar])

  const total = useMemo(() => Object.values(votos ?? {}).reduce((a, b) => a + b, 0), [votos])
  const max = useMemo(() => Math.max(1, ...Object.values(votos ?? {})), [votos])

  async function votar(id: string) {
    const quitar = mios.includes(id)
    const nuevos = quitar ? mios.filter(x => x !== id) : [...mios, id]
    setMios(nuevos); guardarMios(nuevos); setError('')
    setVotos(v => ({ ...(v ?? {}), [id]: Math.max(0, (v?.[id] ?? 0) + (quitar ? -1 : 1)) }))
    if (previa || !firebaseActivo) return
    try { const n = await votarIdea(id, quitar); setVotos(v => ({ ...(v ?? {}), [id]: n })) }
    catch { setError('No hemos podido guardar el voto. Prueba otra vez en un rato.') }
  }

  return (
    <main className="bg-suave text-azul">
      <style>{ESTILOS}</style>
      {/* Cabecera */}
      <section className="relative overflow-hidden bg-noche px-4 pb-16 pt-12 text-suave sm:px-8 sm:pb-24 sm:pt-20">
        <Constelacion />
        <div className="relative mx-auto max-w-[1040px]">
          <h1 className="display max-w-[14ch] text-[44px] leading-[.98] sm:text-[76px]">Lo que viene lo decides tú</h1>
          <p className="mt-5 max-w-[56ch] text-[16.5px] leading-relaxed text-white/70">Hoy comparamos lo que se paga a talleres, dentistas, veterinarios y otros servicios, también por zonas en el mapa de precios. Estas son las siguientes cosas que podemos hacer. Vota las que te ayudarían y las construimos en ese orden.</p>
          <div className="mt-8 flex flex-wrap items-end gap-x-10 gap-y-4">
            <p><span className="display block text-[44px] leading-none text-melocoton sm:text-[56px]">{votos ? <Cuenta n={total} /> : '·'}</span><span className="text-[14px] text-white/60">votos hasta ahora</span></p>
            <p><span className="display block text-[44px] leading-none sm:text-[56px]">{mios.length}<span className="text-white/35">/{IDEAS.length}</span></span><span className="text-[14px] text-white/60">ideas que has votado</span></p>
          </div>
        </div>
      </section>

      {/* Ideas */}
      <section className="px-4 py-12 sm:px-8 sm:py-16">
        <div className="mx-auto max-w-[1040px]">
          <p className="mb-6 text-[14px] text-[#6b6455]">Puedes votar todas las que quieras y quitar el voto cuando quieras. No hace falta cuenta.</p>
          {error && <p role="alert" className="mb-4 rounded-[14px] bg-[#f8e1d6] px-4 py-3 text-[14px] text-[#8a3a1c]">{error}</p>}
          <ol className="grid gap-4 md:grid-cols-2">
            {orden.map((id, pos) => {
              const idea = IDEAS.find(i => i.id === id)!
              return <Tarjeta key={id} idea={idea} pos={pos} n={votos?.[id] ?? 0} max={max} cargado={!!votos} votada={mios.includes(id)} destacada={destacar === id} alVotar={() => votar(id)} />
            })}
          </ol>
          <Sugerir />
        </div>
      </section>
    </main>
  )
}

function Tarjeta({ idea, pos, n, max, cargado, votada, destacada, alVotar }: { idea: Idea; pos: number; n: number; max: number; cargado: boolean; votada: boolean; destacada: boolean; alVotar: () => void }) {
  const [chispa, setChispa] = useState(0), [aviso, setAviso] = useState(false)
  const Icono = idea.icono
  return (
    <li id={`idea-${idea.id}`} className={cn('lqv-entra flex min-w-0 flex-col overflow-hidden rounded-[26px] bg-white ring-1 ring-[#e3d6c0] transition-shadow', destacada && 'ring-2 ring-melocoton shadow-[0_20px_50px_-30px_rgba(240,169,121,.9)]')} style={{ animationDelay: `${pos * 60}ms` }}>
      <div className="relative h-[168px] overflow-hidden bg-noche" aria-hidden><Escena id={idea.id} /></div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 className="flex min-w-0 items-center gap-2.5 text-[19px] font-semibold leading-tight sm:text-[21px]"><Icono className="h-5 w-5 shrink-0 text-melocoton" />{idea.titulo}</h2>
          {idea.estado && <span className="shrink-0 rounded-full bg-[#e3f0e1] px-2.5 py-1 text-[12px] font-medium text-[#2f6b3a]">{idea.estado}</span>}
        </div>
        <p className="mt-2.5 text-[15px] leading-relaxed text-[#5f594d]">{idea.texto}</p>
        <p className="mt-3 rounded-[12px] bg-suave px-3.5 py-2.5 text-[13.5px] text-[#4d4639]"><span className="text-[#8a7f6e]">Así sería: </span>{idea.ejemplo}</p>
        <div className="mt-auto pt-5">
          <div className="mb-3 flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#efe6d6]"><div className="h-full origin-left rounded-full bg-melocoton transition-[width] duration-700 ease-out" style={{ width: cargado ? `${Math.max(3, (n / max) * 100)}%` : '0%' }} /></div>
            <span className="w-[86px] text-right text-[13.5px] tabular-nums text-[#6b6455]"><b key={n} className="lqv-salta inline-block font-semibold text-azul">{miles(n)}</b> votos</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" aria-pressed={votada} onClick={() => { if (!votada) setChispa(c => c + 1); alVotar() }}
              className={cn('pildora relative h-11 gap-2 px-5 text-[15px] transition-colors', votada ? 'bg-[#e3f0e1] text-[#2f6b3a] hover:bg-[#d5e9d2]' : 'bg-azul text-white hover:bg-noche')}>
              {votada ? <><Check className="h-4 w-4" />Votada</> : 'Lo quiero'}
              {chispa > 0 && <Chispas key={chispa} />}
            </button>
            <button type="button" onClick={() => setAviso(a => !a)} aria-expanded={aviso} className="pildora h-11 gap-2 px-4 text-[14px] text-[#5f594d] hover:bg-suave"><Bell className="h-4 w-4" />Avísame cuando salga</button>
          </div>
          {aviso && <AvisoIdea idea={idea} />}
        </div>
      </div>
    </li>
  )
}

function AvisoIdea({ idea }: { idea: Idea }) {
  const [email, setEmail] = useState(''), [estado, setEstado] = useState<'' | 'enviando' | 'ok' | 'error'>('')
  const bueno = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,24}$/.test(email.trim())
  async function enviar(e: React.FormEvent) {
    e.preventDefault(); if (!bueno) return
    setEstado('enviando')
    try { if (!previa && firebaseActivo) await guardarAviso(email, 'proximamente', idea.id, idea.titulo); setEstado('ok') } catch { setEstado('error') }
  }
  if (estado === 'ok') return <p className="mt-3 flex items-center gap-2 text-[14px] text-[#2f6b3a]"><Check className="h-4 w-4" />Te escribimos solo cuando salga. Nada más.</p>
  return (
    <form onSubmit={enviar} className="mt-3 flex gap-2">
      <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="tu@email.com" aria-label="Tu email" className="h-11 min-w-0 flex-1 rounded-full border border-[#e4d9c7] bg-white px-4 text-[15px] outline-none focus:border-azul focus:ring-2 focus:ring-azul/15" />
      <button disabled={!bueno || estado === 'enviando'} className="pildora h-11 shrink-0 bg-azul px-4 text-[14px] text-white disabled:opacity-40">{estado === 'enviando' ? 'Guardando…' : 'Avisarme'}</button>
      {estado === 'error' && <span role="alert" className="sr-only">No se ha podido guardar</span>}
    </form>
  )
}

function Sugerir() {
  const [texto, setTexto] = useState(''), [estado, setEstado] = useState<'' | 'enviando' | 'ok' | 'error'>('')
  async function enviar(e: React.FormEvent) {
    e.preventDefault(); if (texto.trim().length < 4) return
    setEstado('enviando')
    try { if (!previa && firebaseActivo) await sugerirIdea(texto); setEstado('ok'); setTexto('') } catch { setEstado('error') }
  }
  return (
    <div className="mt-10 overflow-hidden rounded-[26px] bg-azul p-6 text-suave sm:p-8">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex -space-x-2" aria-hidden>{[Glasses, Dumbbell, GraduationCap, Scissors, Baby, HeartPulse].map((I, i) => <span key={i} className="lqv-flota grid h-10 w-10 place-items-center rounded-full bg-noche ring-2 ring-azul" style={{ animationDelay: `${i * 220}ms` }}><I className="h-4 w-4 text-melocoton" /></span>)}</div>
        <h2 className="display text-[26px] leading-tight sm:text-[32px]">¿Qué echas de menos?</h2>
      </div>
      <p className="mt-2 max-w-[60ch] text-[15px] text-white/65">Dinos qué precio te gustaría poder comparar. Leemos todas las ideas.</p>
      {estado === 'ok'
        ? <p className="mt-5 flex items-center gap-2 text-[15px] text-[#bfe3c6]"><Check className="h-4 w-4" />Apuntado. Gracias.</p>
        : <form onSubmit={enviar} className="mt-5 flex flex-col gap-2 sm:flex-row">
            <input value={texto} onChange={e => setTexto(e.target.value.slice(0, 140))} placeholder="Por ejemplo: lo que cobra un fisio a domicilio" aria-label="Tu idea" className="h-12 min-w-0 flex-1 rounded-full bg-white/10 px-5 text-[15px] text-white outline-none ring-1 ring-white/15 placeholder:text-white/40 focus:ring-melocoton" />
            <button disabled={texto.trim().length < 4 || estado === 'enviando'} className="pildora h-12 gap-2 bg-melocoton px-6 text-[15px] font-semibold text-azul disabled:opacity-40"><Send className="h-4 w-4" />{estado === 'enviando' ? 'Enviando…' : 'Enviar idea'}</button>
          </form>}
      {estado === 'error' && <p role="alert" className="mt-2 text-[14px] text-[#f3b9a3]">No se ha podido enviar. Prueba en un rato.</p>}
    </div>
  )
}

// Tarjeta de la portada que lleva a «Lo que viene»
export function AvanceLoQueViene() {
  const ver: [string, string, string][] = [
    ['banco', 'Tu banco', 'Qué comisiones quitar y cuáles reclamar'],
    ['comunidad', 'Comunidad de vecinos', 'Cuotas, derramas y el administrador'],
    ['presupuesto', 'Presupuesto en tu zona', 'Negocios cercanos te contestan y los comparas'],
    ['reclamar', 'Reclamar un cobro', 'La reclamación hecha, con pruebas'],
  ]
  return (
    <a href={url('lo-que-viene')} onClick={e => { e.preventDefault(); ir('lo-que-viene') }} className="group relative flex flex-col overflow-hidden rounded-[28px] bg-noche p-6 text-suave sm:p-8">
      <style>{ESTILOS}</style>
      <Constelacion />
      <h2 className="display relative text-[30px] leading-[1.02] sm:text-[38px]">Lo que viene lo decides tú</h2>
      <p className="relative mt-3 text-[15.5px] leading-relaxed text-white/70">Vota lo que quieres poder comparar y lo construimos en ese orden.</p>
      <ul aria-hidden className="relative mt-6 flex flex-1 flex-col justify-center gap-2.5">
        {ver.map(([id, corto, frase], i) => { const Ic = IDEAS.find(x => x.id === id)!.icono; return (
          <li key={id} className="lqv-entra flex items-center gap-3.5 rounded-[16px] bg-[#222c4a] px-4 py-3.5 ring-1 ring-white/10 transition-colors group-hover:bg-[#28335a]" style={{ animationDelay: `${i * 90}ms` }}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-melocoton/15"><Ic className="h-[18px] w-[18px] text-melocoton" /></span>
            <span className="min-w-0"><span className="block text-[15px] font-semibold leading-tight">{corto}</span><span className="block text-[13.5px] leading-snug text-white/55">{frase}</span></span>
          </li>) })}
      </ul>
      <span className="pildora relative mt-6 h-12 w-fit shrink-0 gap-2 bg-melocoton px-6 text-[15px] font-semibold text-azul transition-transform group-hover:-translate-y-0.5"><Sparkles className="h-4 w-4" />Votar ideas</span>
    </a>
  )
}

// Número que sube al cargar
function Cuenta({ n }: { n: number }) {
  const [v, setV] = useState(0), desde = useRef(0)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(n); return }
    const a = desde.current, t0 = performance.now(); let f = 0
    const paso = (t: number) => { const k = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - k, 3); setV(Math.round(a + (n - a) * e)); if (k < 1) f = requestAnimationFrame(paso); else desde.current = n }
    f = requestAnimationFrame(paso); return () => cancelAnimationFrame(f)
  }, [n])
  return <>{miles(v)}</>
}

// Chispas al votar
function Chispas() {
  return <span aria-hidden className="pointer-events-none absolute inset-0">{Array.from({ length: 10 }, (_, i) => <span key={i} className="lqv-chispa absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full" style={{ '--a': `${i * 36}deg`, background: i % 2 ? '#F0A979' : '#7fb596' } as React.CSSProperties} />)}</span>
}

// Puntos que titilan detrás de la cabecera
function Constelacion() {
  const puntos = useMemo(() => Array.from({ length: 46 }, (_, i) => ({ x: (i * 37.7) % 100, y: (i * 61.3) % 100, r: 1 + (i % 3) * .6, d: (i * 173) % 4000 })), [])
  return <svg aria-hidden className="absolute inset-0 h-full w-full opacity-60" preserveAspectRatio="none">{puntos.map((p, i) => <circle key={i} cx={`${p.x}%`} cy={`${p.y}%`} r={p.r} fill={i % 5 ? '#F6F0E6' : '#F0A979'} className="lqv-titila" style={{ animationDelay: `${p.d}ms` }} />)}</svg>
}

// Una escena animada por idea (SVG, 400×168)
function Escena({ id }: { id: string }) {
  const tx = { fontFamily: 'Geist, system-ui, sans-serif' }
  if (id === 'seguros') return (
    <svg viewBox="0 0 400 168" className="h-full w-full">
      {['Casa con hipoteca', 'Un hijo', 'Coche'].map((t, i) => (
        <g key={t} className="lqv-enciende" style={{ ...tx, animationDelay: `${i * 380}ms` }}><rect x="26" y={30 + i * 40} width="132" height="30" rx="15" fill="#F6F0E6" fillOpacity=".08" stroke="#F6F0E6" strokeOpacity=".35" /><text x="92" y={50 + i * 40} textAnchor="middle" fontSize="12.5" fill="#F6F0E6">{t}</text></g>))}
      <path d="M164 84 H 198" fill="none" stroke="#F0A979" strokeWidth="2.5" strokeDasharray="5 6" className="lqv-flecha" />
      {[['Hogar', 'Necesario', '#2E8B64'], ['Vida', 'Sobra uno', '#F0A979'], ['Accidentes', 'Te sobra', '#D2453A']].map(([c, v, col], i) => (
        <g key={c} className="lqv-pop" style={{ ...tx, animationDelay: `${1.2 + i * .45}s`, transformBox: 'fill-box', transformOrigin: 'center' }}><rect x="204" y={30 + i * 40} width="180" height="30" rx="8" fill="#F6F0E6" /><circle cx="219" cy={45 + i * 40} r="5" fill={col} /><text x="231" y={50 + i * 40} fontSize="12.5" fontWeight="700" fill="#1F2A48">{c}</text><text x="374" y={50 + i * 40} textAnchor="end" fontSize="11.5" fill="#5f594d">{v}</text></g>))}
    </svg>)
  if (id === 'presupuesto') return (
    <svg viewBox="0 0 400 168" className="h-full w-full">
      <g style={tx}><rect x="30" y="58" width="120" height="52" rx="12" fill="#F6F0E6" /><text x="90" y="80" textAnchor="middle" fontSize="12" fill="#5f594d">Necesito</text><text x="90" y="98" textAnchor="middle" fontSize="13.5" fontWeight="700" fill="#1F2A48">Embrague</text></g>
      {[34, 84, 134].map(y => <path key={y} d={`M150 84 C 190 84, 200 ${y}, 236 ${y}`} fill="none" stroke="#F0A979" strokeWidth="2" strokeDasharray="5 6" className="lqv-flecha" />)}
      {[['Taller 1', '540 €', '#2E8B64'], ['Taller 2', '610 €', '#F0A979'], ['Taller 3', '790 €', '#D2453A']].map(([c, v, col], i) => (
        <g key={c} className="lqv-pop" style={{ ...tx, animationDelay: `${.8 + i * .5}s`, transformBox: 'fill-box', transformOrigin: 'center' }}><rect x="238" y={18 + i * 50} width="132" height="32" rx="16" fill="#F6F0E6" fillOpacity=".1" stroke="#F6F0E6" strokeOpacity=".35" /><circle cx="256" cy={34 + i * 50} r="5" fill={col} /><text x="268" y={39 + i * 50} fontSize="12" fill="#F6F0E6">{c}</text><text x="358" y={39 + i * 50} textAnchor="end" fontSize="13" fontWeight="700" fill="#F6F0E6">{v}</text></g>))}
    </svg>)
  if (id === 'banco') return (
    <svg viewBox="0 0 400 168" className="h-full w-full">
      <rect x="110" y="18" width="180" height="150" rx="10" fill="#F6F0E6" />
      {[['Mantenimiento', '240 €'], ['Tarjeta', '36 €'], ['Transferencias', '12 €']].map(([c, v], i) => (
        <g key={i} style={tx}><text x="126" y={56 + i * 30} fontSize="13" fill="#1F2A48">{c}</text><text x="274" y={56 + i * 30} fontSize="13" textAnchor="end" fontWeight="700" fill="#1F2A48">{v}</text>
          <line x1="122" x2="280" y1={52 + i * 30} y2={52 + i * 30} stroke="#D2453A" strokeWidth="2.5" pathLength={1} strokeDasharray="1" className="lqv-tacha" style={{ animationDelay: `${.4 + i * .55}s` }} /></g>))}
      <g className="lqv-pop" style={{ ...tx, animationDelay: '2.2s' }}><rect x="268" y="120" width="104" height="34" rx="17" fill="#2E8B64" /><text x="320" y="142" textAnchor="middle" fontSize="14" fontWeight="700" fill="#fff">−288 €/año</text></g>
    </svg>)
  if (id === 'luz') return (
    <svg viewBox="0 0 400 168" className="h-full w-full">
      {Array.from({ length: 11 }, (_, i) => { const h = 30 + ((i * 47) % 70); const tu = i === 7; return <rect key={i} x={64 + i * 26} y={150 - h} width="16" height={h} rx="4" fill={tu ? '#F0A979' : '#F6F0E6'} fillOpacity={tu ? 1 : .22} className="lqv-barra" style={{ animationDelay: `${i * 90}ms`, transformOrigin: `0 150px` }} /> })}
      <text x="254" y="62" textAnchor="middle" fontSize="13" fill="#F0A979" fontWeight="700" style={tx}>tú</text>
      <line x1="64" x2="350" y1="95" y2="95" stroke="#F6F0E6" strokeOpacity=".5" strokeDasharray="3 5" /><text x="64" y="30" fontSize="12" fill="#F6F0E6" fillOpacity=".65" style={tx}>- - -  lo que paga la mitad</text>
    </svg>)
  if (id === 'movil') return (
    <svg viewBox="0 0 400 168" className="h-full w-full">
      <rect x="168" y="14" width="64" height="150" rx="14" fill="none" stroke="#F6F0E6" strokeWidth="2.5" />
      {[0, 1, 2, 3].map(i => <rect key={i} x={186 + i * 8} y={52 - i * 6} width="5" height={10 + i * 6} rx="1.5" fill="#F0A979" className="lqv-titila" style={{ animationDelay: `${i * 200}ms` }} />)}
      <text x="200" y="104" textAnchor="middle" fontSize="16" fontWeight="700" fill="#F6F0E6" style={tx}>38 €</text>
      {[[70, 50, '25 €'], [96, 120, '31 €'], [300, 44, '29 €'], [326, 116, '55 €']].map(([x, y, t], i) => (
        <g key={i} className="lqv-flota" style={{ animationDelay: `${i * 400}ms` }}><circle cx={x as number} cy={y as number} r="22" fill="#F6F0E6" fillOpacity=".1" stroke="#F6F0E6" strokeOpacity=".3" /><text x={x as number} y={(y as number) + 5} textAnchor="middle" fontSize="12" fill="#F6F0E6" style={tx}>{t}</text></g>))}
    </svg>)
  if (id === 'comunidad') return (
    <svg viewBox="0 0 400 168" className="h-full w-full">
      <rect x="140" y="22" width="120" height="146" fill="#F6F0E6" fillOpacity=".08" stroke="#F6F0E6" strokeOpacity=".35" />
      {Array.from({ length: 15 }, (_, i) => <rect key={i} x={154 + (i % 3) * 34} y={36 + Math.floor(i / 3) * 24} width="22" height="14" rx="2" fill="#F0A979" className="lqv-ventana" style={{ animationDelay: `${(i * 613) % 3000}ms` }} />)}
      {[0, 1, 2].map(i => <g key={i} className="lqv-moneda" style={{ animationDelay: `${i * 900}ms` }}><circle cx={300 + i * 22} cy="40" r="11" fill="#F0A979" /><text x={300 + i * 22} y="45" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1F2A48" style={tx}>€</text></g>)}
    </svg>)
  if (id === 'reclamar') return (
    <svg viewBox="0 0 400 168" className="h-full w-full">
      <rect x="130" y="16" width="140" height="160" rx="8" fill="#F6F0E6" />
      {[0, 1, 2, 3, 4].map(i => <rect key={i} x="148" y={36 + i * 16} width={i === 4 ? 60 : 104} height="6" rx="3" fill="#1F2A48" fillOpacity=".2" className="lqv-escribe" style={{ animationDelay: `${i * 220}ms` }} />)}
      <g className="lqv-golpe" style={{ ...tx, transformOrigin: '238px 130px' }}><rect x="180" y="112" width="116" height="38" rx="6" fill="none" stroke="#D2453A" strokeWidth="3" transform="rotate(-8 238 131)" /><text x="238" y="137" textAnchor="middle" fontSize="17" fontWeight="800" fill="#D2453A" transform="rotate(-8 238 131)">Reclamado</text></g>
    </svg>)
  if (id === 'sello') return (
    <svg viewBox="0 0 400 168" className="h-full w-full">
      <defs><path id="lqv-circ" d="M200 84 m-56 0 a56 56 0 1 1 112 0 a56 56 0 1 1 -112 0" /></defs>
      <g className="lqv-gira" style={{ transformOrigin: '200px 84px' }}><text fontSize="12.5" fontWeight="700" fill="#F0A979" style={tx}><textPath href="#lqv-circ" textLength="346" lengthAdjust="spacing">Precio justo · Precio justo · </textPath></text></g>
      <circle cx="200" cy="84" r="40" fill="#F0A979" /><path d="M182 85 l12 12 l24 -26" fill="none" stroke="#1F2A48" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1" className="lqv-check" />
    </svg>)
  return (
    <svg viewBox="0 0 400 168" className="h-full w-full">
      {['Óptica', 'Academia', 'Peluquería', 'Guardería', 'Gimnasio', 'Logopeda', 'Estética', 'Lavandería'].map((t, i) => { const x = 60 + (i % 4) * 94, y = 52 + Math.floor(i / 4) * 64; return (
        <g key={t} className="lqv-enciende" style={{ ...tx, animationDelay: `${i * 380}ms` }}><rect x={x - 42} y={y - 20} width="84" height="40" rx="20" fill="#F6F0E6" fillOpacity=".08" stroke="#F0A979" strokeOpacity=".6" /><text x={x} y={y + 5} textAnchor="middle" fontSize="13" fill="#F6F0E6">{t}</text></g>) })}
    </svg>)
}

const ESTILOS = `
@keyframes lqv-entra { from { opacity: 0; transform: translateY(16px) } to { opacity: 1; transform: none } }
@keyframes lqv-salta { 0% { transform: scale(1.5); color: #E0812B } 100% { transform: none } }
@keyframes lqv-titila { 0%,100% { opacity: .25 } 50% { opacity: 1 } }
@keyframes lqv-flota { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-6px) } }
@keyframes lqv-traza { from { stroke-dasharray: 400; stroke-dashoffset: 400 } to { stroke-dasharray: 400; stroke-dashoffset: 0 } }
@keyframes lqv-sube { 0%,15% { transform: translateY(30px); opacity: 0 } 35%,85% { transform: none; opacity: 1 } 100% { opacity: 0 } }
@keyframes lqv-flecha { to { stroke-dashoffset: -44 } }
@keyframes lqv-tacha { 0% { stroke-dashoffset: 1 } 12%,88% { stroke-dashoffset: 0 } 100% { stroke-dashoffset: 1 } }
@keyframes lqv-pop { 0%,8% { transform: scale(.6); opacity: 0 } 16%,80% { transform: none; opacity: 1 } 92%,100% { opacity: 0 } }
@keyframes lqv-barra { 0%,100% { transform: scaleY(.55) } 50% { transform: scaleY(1) } }
@keyframes lqv-ventana { 0%,100% { fill-opacity: .12 } 40%,60% { fill-opacity: .95 } }
@keyframes lqv-moneda { 0% { transform: translateY(-20px); opacity: 0 } 20% { opacity: 1 } 100% { transform: translateY(120px); opacity: 0 } }
@keyframes lqv-escribe { from { transform: scaleX(0) } to { transform: scaleX(1) } }
@keyframes lqv-golpe { 0%,30% { transform: scale(2.2); opacity: 0 } 40% { transform: scale(.94); opacity: 1 } 46%,88% { transform: none; opacity: 1 } 100% { opacity: 0 } }
@keyframes lqv-gira { to { transform: rotate(360deg) } }
@keyframes lqv-check { 0%,20% { stroke-dashoffset: 1 } 45%,90% { stroke-dashoffset: 0 } 100% { stroke-dashoffset: 1 } }
@keyframes lqv-enciende { 0%,100% { opacity: .35 } 30%,55% { opacity: 1 } }
@keyframes lqv-chispa { from { transform: rotate(var(--a)) translateX(0) scale(1); opacity: 1 } to { transform: rotate(var(--a)) translateX(46px) scale(.3); opacity: 0 } }
.lqv-entra { animation: lqv-entra .6s cubic-bezier(.16,1,.3,1) both }
.lqv-salta { animation: lqv-salta .5s ease-out }
.lqv-titila { animation: lqv-titila 3.2s ease-in-out infinite }
.lqv-flota { animation: lqv-flota 3.6s ease-in-out infinite }
.lqv-traza { animation: lqv-traza 1.6s ease-out both }
.lqv-sube { animation: lqv-sube 4.5s ease-in-out infinite }
.lqv-flecha { animation: lqv-flecha 1.2s linear infinite }
.lqv-tacha { animation: lqv-tacha 4.5s ease-in-out infinite }
.lqv-pop { animation: lqv-pop 4.5s ease-out infinite; transform-origin: 320px 137px }
.lqv-barra { animation: lqv-barra 2.8s ease-in-out infinite }
.lqv-ventana { animation: lqv-ventana 3s ease-in-out infinite }
.lqv-moneda { animation: lqv-moneda 2.7s ease-in infinite }
.lqv-escribe { animation: lqv-escribe .5s ease-out both; transform-origin: 148px 0; transform-box: view-box }
.lqv-golpe { animation: lqv-golpe 3.6s cubic-bezier(.2,.9,.3,1.2) infinite }
.lqv-gira { animation: lqv-gira 18s linear infinite }
.lqv-check { animation: lqv-check 3.4s ease-in-out infinite }
.lqv-enciende { animation: lqv-enciende 3s ease-in-out infinite }
.lqv-chispa { animation: lqv-chispa .7s ease-out forwards; margin: -3px }
@media (prefers-reduced-motion: reduce) { [class*="lqv-"] { animation: none !important } }
`
