// "¿Qué seguros necesitas?": la persona cuenta cómo vive (con sus palabras o tocando opciones) y le decimos
// qué seguros son obligatorios, cuáles le convienen y cuáles no, con lo que cuesta cada uno y en qué fijarse.
// Información general: no vendemos seguros ni cobramos comisiones, así que no empujamos ninguna aseguradora.
import { useEffect, useMemo, useState } from 'react'
import { CalculadoraRenovacion } from './Renovacion'
import { ArrowRight, Sparkles, Loader2, ShieldCheck, Info, FileUp, RotateCcw } from 'lucide-react'
import { ASESOR_ACTIVO, recomendar, leerTexto, pendienteSeguros, NIVELES, PERFIL_VACIO, type Perfil, type Vivienda, type Recomendacion } from '@/lib/asesorSeguros'
import { fichas, numero } from '@/lib/catalogo'
import { entenderPerfil } from '@/lib/firebase'
import { medir } from '@/lib/medir'
import { ir, url } from '@/lib/ruta'
import { cn } from '@/lib/utils'

const EJEMPLO = 'Tengo 38 años, vivo con mi pareja y un hijo en un piso con hipoteca. Tenemos un coche de 2017 y un perro. Viajamos a Europa en verano.'

// Precio orientativo de cada tipo de seguro, de nuestros datos (lo habitual o, si no hay, el rango)
function precioDe(k: string, fs: ReturnType<typeof fichas>) {
  const f = fs.find(x => x.k === k); if (!f) return ''
  if (f.habitual) return `unos ${numero(f.habitual.med)} €`
  if (f.orientativo) return f.orientativo.lo === f.orientativo.hi ? `unos ${numero(f.orientativo.lo)} €` : `de ${numero(f.orientativo.lo)} a ${numero(f.orientativo.hi)} €`
  return ''
}

export function Seguros() {
  const fs = useMemo(() => fichas('seguros'), [])
  const [texto, setTexto] = useState('')
  const [p, setP] = useState<Perfil>(PERFIL_VACIO)
  const [visto, setVisto] = useState(false)
  const [pensando, setPensando] = useState(false)
  const recs = useMemo(() => recomendar(p), [p])
  const pon = (x: Partial<Perfil>) => { setP(v => ({ ...v, ...x })); setVisto(true) }

  // Lee lo que ha escrito: primero con palabras clave (al momento) y luego con IA si está disponible
  const entender = async (t = texto) => {
    if (t.trim().length < 8) return
    const local = leerTexto(t)
    setP({ ...PERFIL_VACIO, ...local }); setVisto(true); setPensando(true)
    medir('asesor_seguros')
    const ia = await entenderPerfil(t)
    setPensando(false)
    if (ia) setP({ ...PERFIL_VACIO, ...local, ...ia, edad: ia.edad ?? local.edad ?? null })
    setTimeout(() => document.getElementById('resultado-seguros')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  // Viene de la portada con el texto ya escrito: se lee al momento
  useEffect(() => { const t = pendienteSeguros.texto; if (t && ASESOR_ACTIVO) { pendienteSeguros.texto = ''; setTexto(t); void entender(t) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // Viene del comprobador con una subida ("me suben el seguro del coche de 480 a 530") o del enlace #renovacion
  const [renov] = useState(() => { const r = pendienteSeguros.renovacion; pendienteSeguros.renovacion = null; return r })
  useEffect(() => { if (renov || location.hash === '#renovacion') setTimeout(() => document.getElementById('renovacion')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80) }, [renov])

  const chip = (activo: boolean) => cn('inline-flex h-10 items-center rounded-full px-4 text-[14px] font-medium transition-colors', activo ? 'bg-azul text-white' : 'bg-white text-azul ring-1 ring-[#e3d6c0] hover:ring-azul/40')
  const sino = (k: keyof Perfil, t: string) => <button type="button" aria-pressed={!!p[k]} onClick={() => pon({ [k]: !p[k] } as Partial<Perfil>)} className={chip(!!p[k])}>{t}</button>
  const grupos = (['obligatorio', 'recomendable', 'valorar', 'no'] as const).map(n => ({ n, xs: recs.filter(r => r.nivel === n) })).filter(g => g.xs.length)

  return (
    <main className="bg-suave text-azul">
      <div className="mx-auto max-w-[1100px] px-4 pb-20 pt-10 sm:px-8 sm:pt-14">
        <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[13px] font-medium ring-1 ring-[#e3d6c0]"><ShieldCheck className="h-4 w-4 text-[#b85d24]" />Seguros</p>
        <h1 className="display mt-4 max-w-3xl text-[38px] leading-[1.02] sm:text-[58px]">{ASESOR_ACTIVO ? '¿Qué seguros necesitas de verdad?' : '¿Te han subido el seguro?'}</h1>
        <p className="mt-4 max-w-2xl text-[16.5px] leading-relaxed text-[#5f594d]">{ASESOR_ACTIVO ? 'Cuéntanos cómo vives y te decimos cuáles son obligatorios, cuáles te convienen y cuáles te puedes ahorrar, con lo que cuesta cada uno.' : 'Mira si la subida de tu renovación es normal y lo que cuesta cada seguro, con su fuente.'} No vendemos seguros ni cobramos de ninguna aseguradora.</p>

        {/* Paso 1: contar la situación */}
        {ASESOR_ACTIVO && <>
        <section aria-label="Tu situación" className="mt-8 rounded-[24px] bg-white p-4 ring-1 ring-[#e8dcc8] sm:p-6">
          <label htmlFor="situacion" className="text-[17px] font-semibold">Cuéntanos tu situación</label>
          <p className="mt-1 text-[14px] text-[#6b6455]">Con tus palabras: edad, dónde vives, si tienes coche, hijos, mascotas, si viajas… No pongas nombres ni datos personales.</p>
          <textarea id="situacion" value={texto} onChange={e => setTexto(e.target.value.slice(0, 600))} rows={3} placeholder={EJEMPLO} className="mt-3 w-full resize-none rounded-[16px] bg-suave p-4 text-[16px] leading-relaxed outline-none focus:ring-2 focus:ring-azul" />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button onClick={() => void entender()} disabled={texto.trim().length < 8 || pensando} className="pildora h-12 gap-2 bg-azul px-6 text-[15px] text-white hover:bg-noche disabled:opacity-40">{pensando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{pensando ? 'Leyendo…' : 'Ver mis seguros'}</button>
            {!texto && <button onClick={() => setTexto(EJEMPLO)} className="text-[14px] text-azul/70 underline underline-offset-4 hover:text-azul">Usar un ejemplo</button>}
          </div>

          <div className="mt-6 border-t border-[#efe6d8] pt-5">
            <p className="text-[14px] font-medium text-[#6b6455]">{visto ? 'Esto es lo que hemos entendido. Corrige lo que no esté bien:' : 'O márcalo tú directamente:'}</p>
            <div className="mt-3 space-y-4">
              <fieldset><legend className="mb-2 text-[13.5px] text-[#8a7f6e]">Vivienda</legend><div className="flex flex-wrap gap-2">
                {([['hipoteca', 'Propia con hipoteca'], ['propia', 'Propia, ya pagada'], ['alquiler', 'De alquiler'], ['familia', 'Con mi familia']] as [Vivienda, string][]).map(([k, t]) => <button key={k} type="button" aria-pressed={p.vivienda === k} onClick={() => pon({ vivienda: p.vivienda === k ? '' : k })} className={chip(p.vivienda === k)}>{t}</button>)}
                {sino('alquilaPiso', 'Alquilo un piso a otros')}
              </div></fieldset>
              <fieldset><legend className="mb-2 text-[13.5px] text-[#8a7f6e]">Vehículos</legend><div className="flex flex-wrap gap-2">
                {([['nuevo', 'Coche de menos de 5 años'], ['viejo', 'Coche más antiguo']] as const).map(([k, t]) => <button key={k} type="button" aria-pressed={p.coche === k} onClick={() => pon({ coche: p.coche === k ? '' : k })} className={chip(p.coche === k)}>{t}</button>)}
                {sino('moto', 'Moto')}{sino('patinete', 'Patinete eléctrico')}
              </div></fieldset>
              <fieldset><legend className="mb-2 text-[13.5px] text-[#8a7f6e]">Familia</legend><div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[14px] ring-1 ring-[#e3d6c0]">Edad<input type="number" inputMode="numeric" min={18} max={99} value={p.edad ?? ''} onChange={e => pon({ edad: e.target.value ? Math.max(0, Math.min(99, +e.target.value)) : null })} className="w-12 bg-transparent font-semibold outline-none" /></label>
                {sino('hijos', 'Hijos')}{sino('dependen', 'Alguien depende de mis ingresos')}{sino('padresMayores', 'Padres mayores')}
              </div></fieldset>
              <fieldset><legend className="mb-2 text-[13.5px] text-[#8a7f6e]">Más cosas</legend><div className="flex flex-wrap gap-2">
                {sino('perro', 'Perro')}{sino('gato', 'Gato')}{sino('autonomo', 'Soy autónomo')}{sino('saludEmpresa', 'Seguro médico por la empresa')}{sino('dentista', 'Necesito tratamientos de dentista')}{sino('viaja', 'Viajo por Europa')}{sino('viajaFuera', 'Viajo fuera de Europa')}
              </div></fieldset>
            </div>
          </div>
        </section>

        {/* Paso 2: el resultado */}
        </>}
        {ASESOR_ACTIVO && visto && <section id="resultado-seguros" aria-label="Tus seguros" className="mt-10 scroll-mt-24">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-[26px] font-semibold sm:text-[32px]">Tus seguros</h2>
            <button onClick={() => { setP(PERFIL_VACIO); setTexto(''); setVisto(false) }} className="inline-flex items-center gap-1.5 text-[14px] text-azul/60 hover:text-azul"><RotateCcw className="h-4 w-4" />Empezar de nuevo</button>
          </div>
          {pensando && <p className="mt-2 inline-flex items-center gap-2 text-[14px] text-[#6b6455]"><Loader2 className="h-4 w-4 animate-spin" />Afinando con lo que has escrito…</p>}
          <div className="mt-5 space-y-8">
            {grupos.map(g => (
              <div key={g.n}>
                <p className="flex items-center gap-2 text-[14px] font-semibold"><span className={cn('rounded-full px-2.5 py-1 text-[12.5px]', NIVELES[g.n].c)}>{NIVELES[g.n].t}</span><span className="text-[#8a7f6e]">{g.xs.length}</span></p>
                <ul className={cn('mt-3 grid gap-3', g.n === 'no' ? 'sm:grid-cols-2' : 'md:grid-cols-2')}>
                  {g.xs.map(r => <Tarjeta key={r.k} r={r} precio={precioDe(r.k, fs)} />)}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-8 flex gap-2 rounded-[18px] bg-white p-4 text-[13.5px] leading-relaxed text-[#6b6455] ring-1 ring-[#e8dcc8]"><Info className="mt-0.5 h-4 w-4 shrink-0" />Es información general para orientarte, no asesoramiento personalizado ni una oferta. Los precios son medias de estudios del sector y tarifas publicadas: el tuyo depende de tu perfil. Antes de contratar, lee las condiciones y compara al menos tres presupuestos.</p>
        </section>}

        {/* Todos los seguros con su precio */}
        <section id="renovacion" aria-label="Renovación del seguro" className={cn(ASESOR_ACTIVO ? 'mt-14' : 'mt-8', 'scroll-mt-24')}>
          <h2 className="text-[24px] font-semibold sm:text-[28px]">¿Te ha llegado la renovación?</h2>
          <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-[#6b6455]">Pon lo que pagabas y lo que te piden ahora y te decimos si la subida es normal y qué puedes hacer. Si tienes la carta, <a href={url('subir')} onClick={e => { e.preventDefault(); ir('subir') }} className="font-medium text-azul underline decoration-azul/30 underline-offset-4">súbela</a> y la leemos por ti.</p>
          <div className="mt-5"><CalculadoraRenovacion key={JSON.stringify(renov)} inicial={renov ?? undefined} /></div>
        </section>

        <section aria-label="Precios de seguros" className="mt-14">
          <h2 className="text-[24px] font-semibold sm:text-[28px]">Lo que cuesta cada seguro</h2>
          <p className="mt-1.5 text-[15px] text-[#6b6455]">Al año, con su fuente. Toca uno para ver cada precio y en qué fijarte.</p>
          <ul className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {fs.map(f => (
              <li key={f.k}><a href={url(`seguros/${f.k}`)} onClick={e => { e.preventDefault(); ir(`seguros/${f.k}`) }} className="group flex h-full items-center justify-between gap-3 rounded-[18px] bg-white px-4 py-3.5 ring-1 ring-[#e8dcc8] hover:ring-azul/30">
                <span className="min-w-0"><span className="block text-[15.5px] font-semibold">{f.nombre}</span><span className="text-[13px] text-[#8a7f6e]">{precioDe(f.k, fs) || 'Sin datos aún'} · {f.total} {f.total === 1 ? 'precio' : 'precios'}</span></span>
                <ArrowRight className="h-4 w-4 shrink-0 text-azul/30 group-hover:text-azul" />
              </a></li>
            ))}
          </ul>
          <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-[20px] bg-azul p-5 text-white sm:flex-row sm:items-center sm:p-6">
            <p className="text-[15.5px] leading-snug"><b className="font-semibold">¿Te ha llegado el recibo del seguro?</b> <span className="text-white/75">Súbelo y compáralo con lo que paga la gente con un perfil parecido. Sin tu nombre.</span></p>
            <button onClick={() => ir('subir')} className="pildora h-11 shrink-0 gap-2 bg-melocoton px-5 text-[14.5px] text-azul hover:brightness-105"><FileUp className="h-4 w-4" />Subir mi recibo</button>
          </div>
        </section>
      </div>
    </main>
  )
}

function Tarjeta({ r, precio }: { r: Recomendacion; precio: string }) {
  const no = r.nivel === 'no'
  return (
    <li className={cn('flex flex-col rounded-[20px] p-5 ring-1', no ? 'bg-white/60 ring-[#e8dcc8]' : 'bg-white ring-[#e3d6c0]')}>
      <div className="flex items-start justify-between gap-3">
        <h3 className={cn('text-[17px] font-semibold', no && 'text-azul/70')}>{r.nombre}</h3>
        {precio && !no && <span className="shrink-0 rounded-full bg-suave px-2.5 py-1 text-[12.5px] font-medium tabular-nums">{precio}</span>}
      </div>
      <p className="mt-2 text-[14.5px] leading-relaxed text-[#4f4a40]">{r.por}</p>
      {!no && <p className="mt-2 text-[14px] leading-relaxed text-[#6b6455]"><b className="font-semibold text-azul">Consejo:</b> {r.consejo}</p>}
      {(r.ficha || r.enlace) && !no && <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-3 text-[14px] font-medium">
        {r.ficha && <a href={url(r.ficha)} onClick={e => { e.preventDefault(); ir(r.ficha!) }} className="inline-flex items-center gap-1 underline decoration-azul/25 underline-offset-4 hover:decoration-azul">Ver precios<ArrowRight className="h-3.5 w-3.5" /></a>}
        {r.enlace && <a href={url(r.enlace.h)} onClick={e => { e.preventDefault(); ir(r.enlace!.h) }} className="inline-flex items-center gap-1 underline decoration-azul/25 underline-offset-4 hover:decoration-azul">{r.enlace.texto}<ArrowRight className="h-3.5 w-3.5" /></a>}
      </div>}
    </li>
  )
}
