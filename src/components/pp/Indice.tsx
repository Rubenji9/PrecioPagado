// Índice Precio Pagado: resumen mensual de lo que paga la gente (/indice y /indice/2026-12) y suscripción al boletín.
import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowRight, CalendarDays, Equal, Mail, Check, Share2, Sparkles, Search, Receipt, TrendingUp, LoaderCircle } from 'lucide-react'
import { leerIndices, suscribirBoletin, gestionarBoletin, type Indice as TIndice } from '@/lib/firebase'
import { ICONOS_SECTOR, Logo } from '@/components/pp/comun'
import { LED_FUENTE } from '@/components/pp/Led'
import { eur } from '@/lib/datos'
import { ir, url } from '@/lib/ruta'
import { medir } from '@/lib/medir'
import { cn } from '@/lib/utils'

const irASuscribirse = () => document.getElementById('suscribirse')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
const local = typeof location !== 'undefined' && /^(localhost|127\.)/.test(location.hostname)
// Datos de ejemplo para ver el diseño en local (en la web real se leen de Firestore)
const EJEMPLO: TIndice = {
  id: '2026-12', anio: 2026, mes: 12, etiqueta: 'diciembre de 2026', titulo: 'Abrir una puerta en Navidad: de 35 € a 400 € por lo mismo',
  entradilla: 'Este mes se han publicado 14 facturas nuevas y la gente ha hecho 1.240 comprobaciones. El embrague vuelve a ser lo más buscado.',
  destacados: [
    { titulo: 'Abrir una puerta: hasta 11,4 veces más', texto: 'Por el mismo trabajo hay quien paga 35 € y quien paga 400 €. Lo normal son 85 €. Pregunta siempre el precio antes de que empiecen.' },
    { titulo: 'Lo más buscado: el embrague', texto: 'Ha sido lo que más se ha comprobado. Lo normal es pagar entre 970 € y 1.300 €.' },
    { titulo: 'El precio del mes', texto: 'Alguien publicó su factura de abrir una puerta en Barcelona: 250 €. Lo normal son 85 €.' },
  ],
  totales: { precios: 758, trabajos: 97, facturas: 14, nuevos: 31, consultas: 1240 },
  cesta: [
    { c: 'talleres/embrague', nombre: 'Embrague', sector: 'Talleres', med: 1200, p25: 970, p75: 1300, n: 20, variacion: 2.5 },
    { c: 'dentistas/endodoncia', nombre: 'Endodoncia', sector: 'Dentistas', med: 140, p25: 110, p75: 180, n: 14, variacion: -3.1 },
    { c: 'veterinarios/esterilizacion_perra', nombre: 'Esterilización de perra', sector: 'Veterinarios', med: 250, p25: 210, p75: 320, n: 11, variacion: 0 },
    { c: 'cerrajeros/apertura', nombre: 'Abrir una puerta', sector: 'Cerrajeros', med: 85, p25: 75, p75: 150, n: 15, variacion: null },
    { c: 'climatizacion/revision_caldera', nombre: 'Revisión de la caldera', sector: 'Calderas y aire', med: 70, p25: 70, p75: 86, n: 8, variacion: 1.2 },
    { c: 'reformas/pintar_piso', nombre: 'Pintar un piso', sector: 'Reformas y pintura', med: 750, p25: 600, p75: 1100, n: 17, variacion: null },
  ],
  buscados: [
    { c: 'talleres/embrague', nombre: 'Embrague', sector: 'Talleres', consultas: 312, med: 1200, p25: 970, p75: 1300 },
    { c: 'dentistas/empaste', nombre: 'Empaste', sector: 'Dentistas', consultas: 201, med: 56, p25: 40, p75: 64 },
    { c: 'cerrajeros/apertura', nombre: 'Abrir una puerta', sector: 'Cerrajeros', consultas: 148, med: 85, p25: 75, p75: 150 },
    { c: 'veterinarios/consulta', nombre: 'Consulta', sector: 'Veterinarios', consultas: 97, med: 40, p25: 30, p75: 45 },
  ],
  extremo: { c: 'cerrajeros/apertura', nombre: 'Abrir una puerta', sector: 'Cerrajeros', min: 35, max: 400, med: 85, n: 15, veces: 11.4 },
  precioMes: { c: 'cerrajeros/apertura', nombre: 'Abrir una puerta', sector: 'Cerrajeros', precio: 250, med: 85, p25: 75, p75: 150, provincia: 'Barcelona', tono: 'caro' },
}

const Variacion = ({ v, claro }: { v: number | null; claro?: boolean }) => v == null
  ? <span className={claro ? 'rounded-full bg-[#F1EBE1] px-2.5 py-1 text-[12px] font-medium text-[#6b6455]' : 'rounded-full bg-white/10 px-2.5 py-1 text-[12px] text-white/60'}>Nuevo</span>
  : v === 0 ? <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px]', claro ? 'bg-[#F1EBE1] text-[#6b6455]' : 'bg-white/10 text-white/70')}><Equal className="h-3 w-3" />Igual</span>
  : <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold', v > 0 ? (claro ? 'bg-[#FBE3D6] text-[#9b3b14]' : 'bg-[#E2774A]/20 text-[#ffb18c]') : (claro ? 'bg-[#E3F2EA] text-[#1F6B48]' : 'bg-[#4f9a72]/25 text-[#a8e3c1]'))}>{v > 0 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}{String(Math.abs(v)).replace('.', ',')} %</span>

export function Boletin({ oscuro = false, origen = 'indice' }: { oscuro?: boolean; origen?: string }) {
  const [email, setEmail] = useState(''), [estado, setEstado] = useState<'' | 'enviando' | 'ok' | 'ya' | 'error'>('')
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email.trim())) { setEstado('error'); return }
    setEstado('enviando')
    try { const r = await suscribirBoletin(email); setEstado(r.ya ? 'ya' : 'ok'); medir('boletin', { k: origen }) } catch { setEstado('error') }
  }
  return (
    <div className={cn('rounded-[28px] p-6 sm:p-8', oscuro ? 'bg-[#131a2e] text-suave' : 'bg-melocoton text-azul')}>
      <div className="flex items-start gap-4">
        <span className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-2xl', oscuro ? 'bg-melocoton/20 text-melocoton' : 'bg-azul text-melocoton')}><Mail className="h-6 w-6" /></span>
        <div>
          <h2 className="display text-[26px] sm:text-[30px]">El índice, cada mes en tu correo</h2>
          <p className={cn('mt-2 max-w-xl text-[15px]', oscuro ? 'text-white/70' : 'text-azul/75')}>Lo que de verdad cuesta lo que más se busca, qué sube, qué baja y el precio más llamativo del mes. Un email al mes. Te das de baja con un clic.</p>
        </div>
      </div>
      {estado === 'ok' || estado === 'ya'
        ? <p role="status" className={cn('mt-5 flex items-center gap-2 rounded-[16px] px-4 py-3.5 text-[15px] font-medium', oscuro ? 'bg-white/10' : 'bg-white/60')}><Check className="h-5 w-5" />{estado === 'ya' ? 'Ya estás suscrito. ¡Gracias!' : 'Te hemos mandado un email: pulsa el botón para confirmar.'}</p>
        : <form onSubmit={enviar} className="mt-5 flex flex-col gap-2 sm:flex-row" noValidate>
            <label className="sr-only" htmlFor={`boletin-${origen}`}>Tu email</label>
            <input id={`boletin-${origen}`} type="email" inputMode="email" autoComplete="email" required value={email} onChange={e => { setEmail(e.target.value); if (estado === 'error') setEstado('') }} placeholder="tu@email.com" className={cn('h-13 min-h-[52px] flex-1 rounded-full px-5 text-[16px] outline-none ring-1 focus:ring-2', oscuro ? 'bg-white/10 text-white ring-white/20 placeholder:text-white/40 focus:ring-melocoton' : 'bg-white text-azul ring-azul/10 focus:ring-azul')} />
            <button disabled={estado === 'enviando'} className={cn('pildora h-[52px] gap-2 px-6 text-[15.5px] font-semibold disabled:opacity-60', oscuro ? 'bg-melocoton text-azul hover:bg-[#f4b98f]' : 'bg-azul text-white hover:bg-noche')}>{estado === 'enviando' ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}Suscribirme</button>
          </form>}
      {estado === 'error' && <p role="alert" className="mt-2 text-[14px] font-medium">Revisa el email e inténtalo otra vez.</p>}
      <p className={cn('mt-3 text-[12.5px]', oscuro ? 'text-white/45' : 'text-azul/60')}>Solo usamos tu email para mandarte el índice. <a href={url('privacidad')} className="underline">Privacidad</a>.</p>
    </div>
  )
}

export function Indice({ id }: { id?: string }) {
  const [lista, setLista] = useState<TIndice[] | null>(null), [copiado, setCopiado] = useState(false)
  useEffect(() => { leerIndices().then(l => setLista(l.length || !local ? l : [EJEMPLO])).catch(() => setLista(local ? [EJEMPLO] : [])) }, [])
  const x = useMemo(() => lista ? (id ? lista.find(i => i.id === id) : lista[0]) ?? null : null, [lista, id])
  const maxBusq = Math.max(1, ...(x?.buscados ?? []).map(b => b.consultas))
  const compartir = async () => {
    if (!x) return
    const u = `https://preciopagado.es/indice/${x.id}`
    try { if (navigator.share) { await navigator.share({ title: x.titulo, text: `Índice Precio Pagado de ${x.etiqueta}: ${x.titulo}`, url: u }); return } await navigator.clipboard.writeText(u); setCopiado(true); setTimeout(() => setCopiado(false), 3000) } catch { /* cancelado */ }
  }
  if (!lista) return <main className="mx-auto max-w-6xl px-5 py-16"><div className="h-[420px] animate-pulse rounded-[32px] bg-white/70" /></main>
  if (!x) return (
    <main className="mx-auto max-w-3xl px-5 py-16 text-azul sm:py-24">
      <p className="text-[14px] font-semibold text-[#c0702f]">Índice Precio Pagado</p>
      <h1 className="display mt-3 text-[42px] sm:text-[56px]">{id ? 'No encontramos ese mes' : 'El primer índice sale el día 1'}</h1>
      <p className="mt-4 text-[17px] text-[#5f594d]">Cada mes publicamos lo que de verdad cuesta lo que más se busca, qué sube, qué baja y el precio más llamativo, con facturas reales. Suscríbete y te llega el primero.</p>
      <div className="mt-8"><Boletin /></div>
    </main>
  )
  return (
    <main className="text-azul">
      {/* Portada */}
      <section className="border-b border-[#EFE7DA] bg-white text-azul">
        <div className="relative mx-auto max-w-6xl overflow-hidden px-5 pb-12 pt-12 sm:pb-16 sm:pt-16">
          <div className="relative flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#FBF1E4] px-3.5 py-1.5 text-[13px] font-semibold text-[#9A4F1C]"><Sparkles className="h-4 w-4" />Índice Precio Pagado</span>
            {lista.length > 1 && <label className="ml-auto text-[13px] text-[#6b6455]">Mes <select value={x.id} onChange={e => ir(`indice/${e.target.value}`)} className="ml-1 h-9 rounded-full bg-white px-3 text-[13.5px] text-azul outline-none ring-1 ring-[#E8E2D8]">{lista.map(i => <option key={i.id} value={i.id} className="text-azul">{i.etiqueta}</option>)}</select></label>}
          </div>
          <p className="relative mt-6 text-[15px] text-[#6b6455]">{x.etiqueta.charAt(0).toUpperCase() + x.etiqueta.slice(1)}</p>
          <h1 className="titular relative mt-2 max-w-4xl text-[40px] sm:text-[68px]">{x.titulo}</h1>
          <p className="relative mt-5 max-w-2xl text-[17px] leading-relaxed text-[#5B6172] sm:text-[19px]">{x.entradilla}</p>
          <ul className="relative mt-9 grid grid-cols-2 gap-3 lg:grid-cols-4">{([
            ['Precios reales', x.totales.precios, 'en la web, con su fuente'],
            ['Facturas nuevas', x.totales.facturas, `${x.totales.nuevos} precios este mes`],
            ['Comprobaciones', x.totales.consultas, 'presupuestos comparados'],
            ['Trabajos', x.totales.trabajos, 'con precios para comparar'],
          ] as const).map(([t, v, d], i) => (
            <li key={t} className="animate-[aparece_.5s_ease-out_both] rounded-[22px] bg-[#FBF8F3] p-4 ring-1 ring-[#EFE7DA] sm:p-5" style={{ animationDelay: `${i * 80}ms` }}>
              <p className="text-[13px] text-[#6b6455]">{t}</p>
              <p className="mt-2 text-[38px] leading-none text-azul sm:text-[46px]" style={LED_FUENTE}>{v.toLocaleString('es-ES')}</p>
              <p className="mt-2 text-[12.5px] text-[#8a7f6e]">{d}</p>
            </li>))}</ul>
          <div className="relative mt-6 flex flex-wrap gap-2">
            <button onClick={compartir} className="pildora h-11 gap-2 rounded-[12px] bg-azul px-5 text-[14.5px] font-medium text-white hover:bg-noche">{copiado ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}{copiado ? 'Enlace copiado' : 'Compartir el índice'}</button>
            <button type="button" onClick={irASuscribirse} className="pildora h-11 gap-2 rounded-[12px] px-5 text-[14.5px] text-azul ring-1 ring-[#E1D7C7] hover:bg-[#FBF8F3]"><Mail className="h-4 w-4" />Recibirlo cada mes</button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
        {/* Destacados */}
        <section aria-labelledby="destacados" className="grid gap-4 md:grid-cols-3">
          <h2 id="destacados" className="sr-only">Lo más destacado del mes</h2>
          {x.destacados.map((d, i) => (
            <article key={i} className="rounded-[24px] bg-white p-6 ring-1 ring-[#eadfce]">
              <span className="text-[13px] font-semibold text-[#c0702f]" style={LED_FUENTE}>0{i + 1}</span>
              <h3 className="mt-2 text-[20px] font-semibold leading-snug">{d.titulo}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[#5f594d]">{d.texto}</p>
            </article>))}
        </section>

        {/* Cesta */}
        <section aria-labelledby="cesta" className="mt-12 rounded-[32px] bg-white p-5 ring-1 ring-[#EFE7DA] sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h2 id="cesta" className="titular text-[30px] sm:text-[40px]">La cesta</h2><p className="mt-2 max-w-xl text-[15px] text-[#5B6172]">Un trabajo de cada sector: lo normal que se paga (la mitad de la gente paga entre las dos cifras) y cómo ha cambiado desde el mes anterior.</p></div>
          </div>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{x.cesta.map((r, i) => {
            const I = ICONOS_SECTOR[r.c.split('/')[0]]
            return (
              <li key={r.c}><a href={url(r.c)} className="group block h-full animate-[aparece_.5s_ease-out_both] rounded-[22px] bg-[#FBF8F3] p-5 ring-1 ring-[#EFE7DA] transition hover:bg-white hover:shadow-[0_16px_32px_-24px_rgba(31,42,72,.35)]" style={{ animationDelay: `${i * 50}ms` }}>
                <div className="flex items-center justify-between gap-2"><span className="inline-flex min-w-0 items-center gap-1.5 text-[12.5px] text-[#8a7f6e]">{I && <I className="h-3.5 w-3.5 shrink-0" />}<span className="truncate">{r.sector}</span></span><Variacion v={r.variacion} claro /></div>
                <p className="mt-2 text-[17px] font-semibold leading-snug">{r.nombre}</p>
                <p className="mt-3 text-[40px] leading-none text-azul" style={LED_FUENTE}>{eur(r.med)}</p>
                <p className="mt-3 text-[13px] text-[#6b6455]">Entre {eur(r.p25)} y {eur(r.p75)} · {r.n} precios</p>
              </a></li>)
          })}</ul>
        </section>

        <div className="mt-12 grid gap-4 lg:grid-cols-2">
          {/* Lo más buscado */}
          {x.buscados.length > 0 && <section aria-labelledby="buscados" className="rounded-[28px] bg-white p-6 ring-1 ring-[#eadfce] sm:p-7">
            <h2 id="buscados" className="flex items-center gap-2 text-[22px] font-semibold"><Search className="h-5 w-5 text-[#c0702f]" />Lo más buscado</h2>
            <ol className="mt-5 space-y-4">{x.buscados.map((b, i) => (
              <li key={b.c}><a href={url(b.c)} className="block rounded-[14px] outline-none focus-visible:ring-2 focus-visible:ring-melocoton">
                <div className="flex items-baseline justify-between gap-3"><span className="min-w-0 text-[15.5px]"><b className="mr-2 text-[#c0702f]" style={LED_FUENTE}>{i + 1}</b><b>{b.nombre}</b> <span className="text-[13px] text-[#8a7f6e]">· {b.sector}</span></span><span className="shrink-0 text-[15px] font-semibold tabular-nums">{eur(b.med)}</span></div>
                <div className="mt-2 h-2.5 rounded-full bg-suave"><div className="h-full origin-left animate-[sube-x_.9s_cubic-bezier(.65,0,.35,1)_both] rounded-full bg-azul" style={{ width: `${Math.max(4, b.consultas / maxBusq * 100)}%` }} /></div>
                <p className="mt-1 text-[12.5px] text-[#8a7f6e]">{b.consultas.toLocaleString('es-ES')} comprobaciones · lo normal, entre {eur(b.p25)} y {eur(b.p75)}</p>
              </a></li>))}</ol>
          </section>}
          <div className="grid gap-4">
            {/* Precio del mes */}
            {x.precioMes && <section aria-labelledby="precio-mes" className="relative overflow-hidden rounded-[28px] bg-[#FBF7F0] p-6 ring-1 ring-[#eadfce] sm:p-7">
              <h2 id="precio-mes" className="flex items-center gap-2 text-[22px] font-semibold"><Receipt className="h-5 w-5 text-[#c0702f]" />El precio del mes</h2>
              <p className="mt-3 text-[15px] text-[#5f594d]">Una factura publicada este mes{x.precioMes.provincia ? ` en ${x.precioMes.provincia}` : ''}:</p>
              <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-2"><p className="text-[18px] font-semibold">{x.precioMes.nombre}</p><p className="text-[44px] leading-none text-azul" style={LED_FUENTE}>{eur(x.precioMes.precio)}</p></div>
              <p className="mt-3"><span className={cn('rounded-full px-3 py-1 text-[13px] font-semibold', x.precioMes.tono === 'caro' ? 'bg-[#E2774A]/15 text-[#9b3b14]' : x.precioMes.tono === 'barato' ? 'bg-[#e6f0e8] text-[#2f5d43]' : 'bg-[#efe5d4]')}>{x.precioMes.tono === 'caro' ? 'Caro' : x.precioMes.tono === 'barato' ? 'Barato' : 'Normal'}</span> <span className="text-[14px] text-[#5f594d]">Lo normal son {eur(x.precioMes.med)} (entre {eur(x.precioMes.p25)} y {eur(x.precioMes.p75)}).</span></p>
            </section>}
            {/* Mayor diferencia */}
            {x.extremo && <section aria-labelledby="extremo" className="rounded-[28px] bg-white p-6 ring-1 ring-[#eadfce] sm:p-7">
              <div className="flex items-start justify-between gap-3"><h2 id="extremo" className="flex items-center gap-2 text-[22px] font-semibold"><TrendingUp className="h-5 w-5 text-[#c0702f]" />Mismo trabajo, otro precio</h2><span className="shrink-0 rounded-full bg-azul px-3 py-1.5 text-[18px] text-melocoton" style={LED_FUENTE}>×{String(x.extremo.veces).replace('.', ',')}</span></div>
              <p className="mt-2 text-[15px] text-[#5f594d]">{x.extremo.nombre} · {x.extremo.sector}</p>
              {([['Lo más barato', x.extremo.min, 'bg-[#7fb08f]'], ['Lo normal', x.extremo.med, 'bg-[#E9D9B8]'], ['Lo más caro', x.extremo.max, 'bg-melocoton']] as const).map(([t, v, c]) => (
                <div key={t} className="mt-3"><div className="flex justify-between text-[14px]"><span>{t}</span><b className="tabular-nums">{eur(v)}</b></div>
                  <div className="mt-1 h-3 rounded-full bg-suave"><div className={cn('h-full origin-left animate-[sube-x_.9s_cubic-bezier(.65,0,.35,1)_both] rounded-full', c)} style={{ width: `${Math.max(3, v / x.extremo!.max * 100)}%` }} /></div></div>))}
            </section>}
          </div>
        </div>

        <section id="suscribirse" className="mt-12 scroll-mt-24"><Boletin /></section>
        <p className="mt-6 text-[13px] text-[#8a7f6e]">Cómo se calcula: con todos los precios de la web (facturas que sube la gente, presupuestos y tarifas publicadas) hasta final de mes. «Lo normal» es la mediana. La variación compara con el índice del mes anterior. Sin nombres de negocios. <a href={url('que-hacemos')} className="underline">Más sobre cómo calculamos</a>.</p>
      </div>
    </main>
  )
}

// Enlaces del email del boletín: confirmar la suscripción o darse de baja
export function BoletinEnlace({ accion, clave }: { accion: 'confirmar' | 'baja'; clave: string }) {
  const [estado, setEstado] = useState('')
  useEffect(() => { gestionarBoletin(clave, accion).then(setEstado).catch(() => setEstado('error')) }, [clave, accion])
  const t = estado === 'confirmado' ? ['¡Listo, ya estás suscrito!', 'El día 1 de cada mes te llegará el Índice Precio Pagado.']
    : estado === 'baja' ? ['Te hemos dado de baja', 'No te llegará ningún email más y hemos borrado tu dirección.']
    : estado === 'caducado' ? ['Este enlace ha caducado', 'Vuelve a suscribirte: tarda un segundo.']
    : estado === 'error' ? ['No hemos podido hacerlo', 'Vuelve a abrir el enlace del email o escríbenos a hola@preciopagado.es.'] : [accion === 'baja' ? 'Dándote de baja…' : 'Confirmando…', '']
  return (
    <main className="grid min-h-[60vh] place-items-center bg-suave px-5 py-20 text-center text-azul">
      <div className="max-w-md">
        {(estado === 'confirmado' || estado === 'baja') && <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#6E9E83]/15"><Check className="h-7 w-7 text-[#4f7d63]" /></span>}
        <h1 className="display mt-5 text-[34px]">{t[0]}</h1>
        {t[1] && <p className="mt-3 text-[16px] text-[#5f594d]">{t[1]}</p>}
        <button onClick={() => ir(estado === 'caducado' ? 'indice' : estado === 'confirmado' ? 'indice' : '')} className="pildora mt-8 h-12 bg-azul px-6 text-[15px] text-white hover:bg-noche">{estado === 'caducado' || estado === 'confirmado' ? 'Ver el índice' : 'Ir al inicio'}</button>
      </div>
    </main>
  )
}

// Avance del índice en la portada: el titular del último mes y la cesta como un ticket de compra
export function AvanceIndice() {
  const [x, setX] = useState<TIndice | null | undefined>(undefined)
  useEffect(() => { leerIndices().then(l => setX(l[0] ?? (local ? EJEMPLO : null))).catch(() => setX(local ? EJEMPLO : null)) }, [])
  if (x === undefined) return null
  const cesta = x?.cesta.slice(0, 4) ?? []
  const n = (v: number) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return (
    <section aria-labelledby="avance-indice" className="bg-suave px-4 pt-14 sm:px-8 sm:pt-20">
      <div className="mx-auto grid max-w-[1040px] grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] lg:items-center lg:gap-14">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#B9562B]"><CalendarDays className="h-4 w-4" />Índice Precio Pagado{x ? ` · ${x.etiqueta}` : ''}</p>
          <h2 id="avance-indice" className="display mt-3 text-[32px] leading-[1.03] text-azul [text-wrap:balance] sm:text-[44px]">{x ? x.titulo : 'Lo que pagamos, cada mes'}</h2>
          <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-[#5f594d]">{x ? x.entradilla : 'El día 1 de cada mes publicamos lo que de verdad cuesta lo que más se busca, qué sube, qué baja y el precio más llamativo, con facturas reales.'}</p>
          {x && <dl className="mt-6 grid max-w-md grid-cols-3 divide-x divide-[#EADFCE] rounded-[18px] bg-white ring-1 ring-[#EADFCE]">
            {([['precios', x.totales.precios], ['trabajos', x.totales.trabajos], ['consultas', x.totales.consultas]] as const).map(([t, v]) => (
              <div key={t} className="px-3 py-3 sm:px-4"><dt className="text-[12.5px] text-[#8a7f6e]">{t}</dt><dd className="mt-0.5 text-[22px] font-semibold leading-none text-azul tabular-nums">{n(v)}</dd></div>))}
          </dl>}
          <div className="mt-7 flex flex-wrap gap-2">
            <a href={url(x ? `indice/${x.id}` : 'indice')} className="pildora h-12 gap-2 bg-azul px-6 text-[15px] font-semibold text-white hover:bg-noche">{x ? 'Ver el índice completo' : 'Saber más'}<ArrowRight className="h-4 w-4" /></a>
            <button type="button" onClick={() => { ir('indice'); setTimeout(irASuscribirse, 700) }} className="pildora h-12 gap-2 bg-white px-6 text-[15px] font-semibold text-azul ring-1 ring-[#E3D8C6] hover:bg-[#F6F0E6]"><Mail className="h-4 w-4" />Recibirlo cada mes</button>
          </div>
        </div>
        {cesta.length > 0 && <TicketCesta filas={cesta} etiqueta={x!.etiqueta} id={x!.id} />}
      </div>
    </section>
  )
}

// La cesta del mes dibujada como un ticket: cada trabajo con lo normal, entre cuánto paga la mitad y si sube o baja
function TicketCesta({ filas, etiqueta, id }: { filas: TIndice['cesta']; etiqueta: string; id: string }) {
  const zigzag = 'conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 18px 100%'
  return (
    <div className="mx-auto w-full max-w-[440px] lg:rotate-[.8deg]" style={{ filter: 'drop-shadow(0 18px 28px rgba(31,42,72,.10)) drop-shadow(0 2px 4px rgba(31,42,72,.06))' }}>
      <div className="bg-white px-5 pb-9 pt-6 dark:bg-[#1F2535] sm:px-7" style={{ mask: zigzag, WebkitMask: zigzag, borderRadius: '20px 20px 0 0' }}>
        <div className="flex items-start justify-between gap-3 border-b border-dashed border-[#DCCFBA] pb-4">
          <div className="min-w-0"><p className="text-[17px] font-semibold text-azul">La cesta del mes</p><p className="text-[13px] text-[#8a7f6e] first-letter:uppercase">{etiqueta}</p></div>
          <span className="shrink-0 text-azul"><Logo claro={false} texto={0} className="!gap-0" /></span>
        </div>
        <ul className="divide-y divide-dashed divide-[#E6DCCB]">
          {filas.map(r => (
            <li key={r.c}><a href={url(r.c)} className="group flex items-center justify-between gap-3 py-3.5">
              <span className="min-w-0">
                <span className="block truncate text-[15.5px] font-semibold text-azul group-hover:underline">{r.nombre}</span>
                <span className="block text-[12.5px] leading-snug text-[#8a7f6e]">{r.sector} · <span className="whitespace-nowrap">la mitad paga {eur(r.p25)}–{eur(r.p75)}</span></span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1"><span className="text-[24px] leading-none text-azul" style={LED_FUENTE}>{eur(r.med)}</span><Variacion v={r.variacion} claro /></span>
            </a></li>))}
        </ul>
        <div className="flex items-center justify-between gap-3 border-t border-dashed border-[#DCCFBA] pt-4 text-[12.5px] text-[#8a7f6e]">
          <span>Lo normal = lo que paga la mitad de la gente</span>
          <a href={url(`indice/${id}`)} className="shrink-0 font-semibold text-azul hover:underline">Ver la cesta</a>
        </div>
      </div>
    </div>
  )
}
