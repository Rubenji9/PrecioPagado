// "Mis aportaciones": todo lo que has subido desde este navegador (o recuperado por email), a cuánta gente
// ha ayudado y en qué punto está cada factura. Sin cuentas: la lista vive en el navegador.
import { PildoraAcceso } from './Desbloquear'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Clock, FileUp, X, Users, Receipt, Layers, Trophy, Sparkles, BadgeCheck, Trash2 } from 'lucide-react'
import { verImpacto, misEnvios, recordarEnvio, type Impacto, type MiEnvio } from '@/lib/firebase'
import { nombreSector } from '@/lib/todo'
import { nombreProvincia } from '@/lib/geo'
import { eur, redondo } from '@/lib/datos'
import { ir, url } from '@/lib/ruta'
import { LED_FUENTE } from './Led'
import { ICONOS_SECTOR } from './comun'
import { PedirMisFacturas } from './Seguimiento'
import { cn } from '@/lib/utils'

type Fila = { id: string; d: Impacto }
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const miles = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
const quieto = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const prueba = () => location.protocol !== 'https:' || /claude|usercontent/.test(location.hostname)
const fecha = (iso: string) => { const d = new Date(iso); return `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}` }

// Vista previa: cuatro facturas de ejemplo en distintos estados
const dias = (n: number) => new Date(Date.now() - n * 864e5).toISOString()
const DEMO: Fila[] = [
  { id: 'demo0000000000000001', d: { estado: 'publicado', sector: 'talleres', provincia: '28', mes: 10, anio: 2026, subida: dias(62), consultas: 214, trabajos: [{ nombre: 'Cambio de embrague con bimasa', clave: 'embrague', precio: 1250, publicado: true, consultas: 161 }, { nombre: 'Líquido de embrague', clave: 'otro', precio: 18, publicado: true, consultas: 53 }] } },
  { id: 'demo0000000000000002', d: { estado: 'publicado', sector: 'dentistas', provincia: '46', mes: 11, anio: 2026, subida: dias(33), consultas: 88, trabajos: [{ nombre: 'Empaste de dos caras', clave: 'empaste', precio: 65, publicado: true, consultas: 61 }, { nombre: 'Limpieza dental', clave: 'limpieza', precio: 50, publicado: true, consultas: 27 }] } },
  { id: 'demo0000000000000003', d: { estado: 'publicado', sector: 'veterinarios', provincia: '41', mes: 12, anio: 2026, subida: dias(12), consultas: 19, trabajos: [{ nombre: 'Consulta general', clave: 'consulta', precio: 38, publicado: true, consultas: 12 }, { nombre: 'Microchip', clave: 'microchip', precio: 35, publicado: true, consultas: 7 }] } },
  { id: 'demo0000000000000004', d: { estado: 'revision', sector: 'hogar', provincia: '50', mes: 12, anio: 2026, subida: dias(1), consultas: 0, trabajos: [{ nombre: 'Cambio de grifo de cocina', clave: 'grifo_cisterna', precio: 199.41, publicado: false, consultas: 0 }] } },
]

// Número que sube hasta su valor cuando aparece en pantalla
function Cuenta({ v, retraso = 0, className, style }: { v: number; retraso?: number; className?: string; style?: React.CSSProperties }) {
  const [n, setN] = useState(quieto() ? v : 0), ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (quieto()) { setN(v); return }
    let raf = 0, t: number | undefined
    const ir_ = () => { const t0 = performance.now() + retraso, dur = 1100; const paso = (ahora: number) => { const k = Math.min(1, Math.max(0, (ahora - t0) / dur)); setN(Math.round(v * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(paso) }; raf = requestAnimationFrame(paso) }
    const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { o.disconnect(); ir_() } }, { threshold: 0.3 })
    if (ref.current) o.observe(ref.current)
    return () => { o.disconnect(); cancelAnimationFrame(raf); if (t) clearTimeout(t) }
  }, [v, retraso])
  return <span ref={ref} className={className} style={style}>{miles(n)}</span>
}

// Barra que se llena al aparecer
function Barra({ p, className, retraso = 0 }: { p: number; className?: string; retraso?: number }) {
  const [w, setW] = useState(quieto() ? p : 0)
  useEffect(() => { if (quieto()) { setW(p); return } const t = setTimeout(() => setW(p), 120 + retraso); return () => clearTimeout(t) }, [p, retraso])
  return <span className={cn('block h-full rounded-full transition-[width] duration-[1100ms] ease-[cubic-bezier(.16,1,.3,1)]', className)} style={{ width: `${Math.max(w > 0 ? 3 : 0, Math.min(100, w))}%` }} />
}

const ESTADOS: Record<string, { t: string; c: string; I: typeof Check; vivo?: boolean }> = {
  publicado: { t: 'Publicada', c: 'bg-[#7FB596]/18 text-[#2f6b4b]', I: Check },
  revision: { t: 'En revisión', c: 'bg-melocoton/30 text-[#8f4517]', I: Clock, vivo: true },
  pendiente: { t: 'Recibida', c: 'bg-[#efe5d4] text-[#6b6455]', I: Clock, vivo: true },
  rechazado: { t: 'No publicada', c: 'bg-[#E2774A]/12 text-[#b4552a]', I: X },
}

function useMisFacturas() {
  const [filas, setFilas] = useState<Fila[] | null>(null)
  useEffect(() => {
    // Enlace del email «Mándame mis facturas»: /mis-facturas?ids=a.b.c → se guardan en este navegador
    const q = new URLSearchParams(location.search), ids = (q.get('ids') || '').split('.').filter(x => /^[A-Za-z0-9]{15,40}$/.test(x)).slice(0, 50)
    if (ids.length) {
      const ya = new Set(misEnvios().map(x => x.id))
      ids.filter(id => !ya.has(id)).reverse().forEach(id => recordarEnvio({ id, t: Date.now(), n: 0, nombre: '' }))
      q.delete('ids'); history.replaceState(history.state, '', location.pathname + (q.toString() ? `?${q}` : '') + location.hash)
    }
    if (prueba()) { const t = setTimeout(() => setFilas([...DEMO].sort((a, b) => new Date(b.d.subida).getTime() - new Date(a.d.subida).getTime())), 500); return () => clearTimeout(t) }
    const lista = misEnvios()
    if (!lista.length) { setFilas([]); return }
    Promise.allSettled(lista.map(x => verImpacto(x.id))).then(rs => {
      const ok: Fila[] = []
      rs.forEach((r, i) => {
        if (r.status !== 'fulfilled') return
        const id = lista[i].id, d = r.value
        ok.push({ id, d })
        // Se refresca lo que recuerda el navegador (fecha real y nombre del primer trabajo)
        const t0 = new Date(d.subida).getTime()
        recordarEnvio({ id, t: isFinite(t0) ? t0 : lista[i].t, n: d.trabajos.length, nombre: d.trabajos[0]?.nombre ?? lista[i].nombre } as MiEnvio)
      })
      setFilas(ok.sort((a, b) => new Date(b.d.subida).getTime() - new Date(a.d.subida).getTime()))
    })
  }, [])
  return [filas, setFilas] as const
}

export function MisFacturas() {
  const [filas, setFilas] = useMisFacturas()
  const [olvidar, setOlvidar] = useState(false)
  const r = useMemo(() => {
    const fs = filas ?? []
    const publicadas = fs.filter(f => f.d.estado === 'publicado')
    const ayudadas = publicadas.reduce((a, f) => a + f.d.consultas, 0)
    const precios = fs.reduce((a, f) => a + f.d.trabajos.length, 0)
    const pubPrecios = publicadas.reduce((a, f) => a + f.d.trabajos.filter(t => t.publicado).length, 0)
    const importe = fs.reduce((a, f) => a + f.d.trabajos.reduce((b, t) => b + (t.precio ?? 0), 0), 0)
    const sectores = new Map<string, number>()
    for (const f of publicadas) sectores.set(f.d.sector, (sectores.get(f.d.sector) ?? 0) + f.d.consultas)
    const max = Math.max(1, ...fs.map(f => f.d.consultas))
    const desde = fs.length ? fs.reduce((a, f) => (new Date(f.d.subida) < new Date(a) ? f.d.subida : a), fs[0].d.subida) : ''
    return { fs, publicadas: publicadas.length, ayudadas, precios, pubPrecios, importe, sectores: [...sectores.entries()].sort((a, b) => b[1] - a[1]), nSectores: new Set(fs.map(f => f.d.sector)).size, max, desde }
  }, [filas])

  const hitos = [
    { I: Receipt, t: 'Primera factura', x: 'Subiste tu primera factura', v: r.fs.length, meta: 1 },
    { I: BadgeCheck, t: 'Primer precio publicado', x: 'Ya hay precios tuyos a la vista', v: r.pubPrecios, meta: 1 },
    { I: Users, t: '10 personas ayudadas', x: 'Diez comparaciones con tus precios', v: r.ayudadas, meta: 10 },
    { I: Layers, t: 'Tres facturas', x: 'Constancia: tres facturas subidas', v: r.fs.length, meta: 3 },
    { I: Sparkles, t: 'Tres sectores', x: 'Has aportado en tres sectores', v: r.nSectores, meta: 3 },
    { I: Trophy, t: '100 personas ayudadas', x: 'Cien comparaciones con tus precios', v: r.ayudadas, meta: 100 },
  ]
  const logrados = hitos.filter(h => h.v >= h.meta).length
  const borrarDeAqui = () => { try { localStorage.removeItem('pp-mis') } catch { /* sin almacenamiento */ } setFilas([]); setOlvidar(false) }

  return (
    <main className="bg-[linear-gradient(180deg,#F4EBDD_0%,#EFE3D1_100%)] text-azul">
      {/* Cabecera oscura con las cifras */}
      <section className="relative overflow-hidden bg-[#131a2e] text-suave">
        <span aria-hidden className="pointer-events-none absolute -left-24 top-10 h-[420px] w-[420px] rounded-full bg-[radial-gradient(closest-side,rgba(240,169,121,.22),transparent)] motion-safe:animate-[deriva_14s_ease-in-out_infinite_alternate]" />
        <span aria-hidden className="pointer-events-none absolute -right-32 -top-24 h-[520px] w-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(127,181,150,.14),transparent)] motion-safe:animate-[deriva_18s_ease-in-out_infinite_alternate-reverse]" />
        <div className="relative mx-auto max-w-[1040px] px-5 pb-12 pt-10 sm:px-8 sm:pb-16 lg:pt-14">
          <button onClick={() => ir('')} className="inline-flex items-center gap-1.5 text-[14px] text-white/55 hover:text-white"><ArrowLeft className="h-4 w-4" />Inicio</button>
          <h1 className="display mt-5 animate-[entra_.7s_cubic-bezier(.16,1,.3,1)_both] text-[38px] leading-[1.02] text-[#F6F0E6] sm:text-[60px]">Tus aportaciones</h1>
          <p className="mt-3 max-w-xl animate-[entra_.7s_cubic-bezier(.16,1,.3,1)_.08s_both] text-[16px] leading-relaxed text-white/65 sm:text-[17px]">{r.fs.length ? `Todo lo que has subido${r.desde ? ` desde el ${fecha(r.desde)}` : ''} y a cuánta gente ha ayudado a no pagar de más.` : 'Aquí verás todo lo que subas y a cuánta gente ayuda.'}</p>
          <div className="mt-4 animate-[entra_.7s_cubic-bezier(.16,1,.3,1)_.14s_both]"><PildoraAcceso /></div>

          {filas === null ? (
            <div className="mt-10 grid gap-4 lg:grid-cols-[1.25fr_1fr]">
              <div className="h-56 animate-pulse rounded-[28px] bg-white/[.06]" /><div className="grid grid-cols-2 gap-4">{[0, 1, 2, 3].map(i => <div key={i} className="h-[104px] animate-pulse rounded-[22px] bg-white/[.06]" />)}</div>
            </div>
          ) : r.fs.length > 0 && (
            <div className="mt-10 grid gap-4 lg:grid-cols-[1.25fr_1fr]">
              <div className="relative overflow-hidden rounded-[28px] bg-white/[.04] p-6 ring-1 ring-white/10 animate-[entra_.8s_cubic-bezier(.16,1,.3,1)_.12s_both] sm:p-8">
                <p className="flex items-center gap-2 text-[15px] text-white/70"><Users className="h-4 w-4 text-melocoton" />Personas a las que has ayudado</p>
                <Cuenta v={r.ayudadas} retraso={250} className="mt-3 block text-[88px] leading-none text-melocoton sm:text-[118px]" style={{ ...LED_FUENTE, textShadow: '0 0 34px rgba(240,169,121,.45)' }} />
                <p className="mt-3 max-w-sm text-[14.5px] leading-relaxed text-white/60">{r.ayudadas ? 'Cada una comprobó un precio de algo que tú pagaste y vio tu factura en la comparación.' : r.publicadas ? 'Tus precios ya están publicados: en cuanto alguien compare esos trabajos, lo verás aquí.' : 'En cuanto revisemos y publiquemos tu factura, empezarás a ver a quién ayuda.'}</p>
              </div>
              <ul className="grid grid-cols-2 gap-4">
                {[[Receipt, 'Facturas', r.fs.length, `${r.publicadas} publicada${r.publicadas === 1 ? '' : 's'}`], [BadgeCheck, 'Precios aportados', r.precios, `${r.pubPrecios} ya visibles`], [Layers, 'Sectores', r.nSectores, r.nSectores === 1 ? 'de 12 posibles' : 'distintos, de 12'], [Sparkles, 'En precios reales', Math.round(r.importe), 'euros documentados']].map(([I, t, v, x], i) => {
                  const Ico = I as typeof Receipt
                  return (
                    <li key={t as string} className="rounded-[22px] bg-white/[.04] p-4 ring-1 ring-white/10 animate-[entra_.7s_cubic-bezier(.16,1,.3,1)_both] sm:p-5" style={{ animationDelay: `${200 + i * 80}ms` }}>
                      <p className="flex items-center gap-1.5 text-[13px] text-white/60"><Ico className="h-3.5 w-3.5" />{t as string}</p>
                      <p className="mt-2 whitespace-nowrap text-[30px] leading-none text-[#F6F0E6] sm:text-[40px]" style={LED_FUENTE}><Cuenta v={v as number} retraso={350 + i * 90} />{t === 'En precios reales' ? <span className="ml-1 text-[0.6em] text-white/60">€</span> : ''}</p>
                      <p className="mt-1.5 text-[12.5px] text-white/45">{x as string}</p>
                    </li>)
                })}
              </ul>
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-[1040px] px-5 pb-24 sm:px-8">
        {filas !== null && r.fs.length === 0 ? (
          // Sin facturas en este navegador
          <section className="mt-10 grid gap-6 rounded-[28px] bg-white p-6 ring-1 ring-[#eadfce] animate-[entra_.6s_cubic-bezier(.16,1,.3,1)_both] sm:p-10 md:grid-cols-[1.1fr_1fr] md:items-center">
            <div>
              <h2 className="display text-[30px] leading-[1.05] sm:text-[38px]">Aún no hay facturas aquí</h2>
              <p className="mt-3 text-[16px] leading-relaxed text-[#5f594d]">Cuando subas una, aparecerá en esta página con su estado y con cuánta gente ha usado tus precios. Cada factura real hace la web más fiable para todos.</p>
              <button onClick={() => ir('subir')} className="pildora mt-6 h-12 gap-2 bg-azul px-6 text-[15px] text-white hover:bg-noche"><FileUp className="h-4 w-4" />Subir mi primera factura</button>
            </div>
            <div className="rounded-[20px] bg-suave p-5"><PedirMisFacturas /></div>
          </section>
        ) : filas !== null && <>
          {/* Hitos */}
          <section className="mt-12" aria-labelledby="t-hitos">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 id="t-hitos" className="display text-[28px] leading-none sm:text-[36px]">Hitos</h2>
              <p className="text-[14px] text-[#8a7f6e]">{logrados} de {hitos.length} conseguidos</p>
            </div>
            <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {hitos.map((h, i) => {
                const ok = h.v >= h.meta, p = Math.min(100, (h.v / h.meta) * 100)
                return (
                  <li key={h.t} className={cn('relative flex flex-col rounded-[22px] p-4 animate-[entra_.6s_cubic-bezier(.16,1,.3,1)_both]', ok ? 'bg-white ring-1 ring-[#eadfce] shadow-[0_18px_40px_-30px_rgba(31,42,72,.45)]' : 'border border-dashed border-[#d6c6ab] bg-white/50')} style={{ animationDelay: `${i * 70}ms` }}>
                    <span className={cn('grid h-11 w-11 place-items-center rounded-full', ok ? 'bg-azul text-melocoton motion-safe:animate-[sello_.7s_cubic-bezier(.2,1.6,.4,1)_both]' : 'bg-[#efe5d4] text-[#b3a893]')} style={ok ? { animationDelay: `${300 + i * 90}ms` } : undefined}><h.I className="h-5 w-5" /></span>
                    <p className={cn('mt-3 text-[14.5px] font-semibold leading-tight', !ok && 'text-azul/55')}>{h.t}</p>
                    <p className="mt-1 flex-1 text-[12.5px] leading-snug text-[#8a7f6e]">{ok ? h.x : `Llevas ${h.v.toLocaleString('es-ES')} de ${h.meta}`}</p>
                    {!ok && <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-[#efe5d4]"><Barra p={p} className="bg-melocoton" retraso={i * 70} /></span>}
                  </li>)
              })}
            </ul>
          </section>

          {/* Cada factura */}
          <section className="mt-14" aria-labelledby="t-facturas">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 id="t-facturas" className="display text-[28px] leading-none sm:text-[36px]">{r.fs.length === 1 ? 'Tu factura' : `Tus ${r.fs.length} facturas`}</h2>
              <button onClick={() => ir('subir')} className="pildora h-10 gap-2 bg-azul px-4 text-[14px] text-white hover:bg-noche"><FileUp className="h-4 w-4" />Subir otra</button>
            </div>
            <ul className="mt-5 grid gap-3 md:grid-cols-2">
              {r.fs.map((f, i) => {
                const e = ESTADOS[f.d.estado] ?? ESTADOS.pendiente, I = ICONOS_SECTOR[f.d.sector] ?? Receipt
                const t = f.d.trabajos, pub = f.d.estado === 'publicado'
                return (
                  <li key={f.id} className="min-w-0 animate-[entra_.6s_cubic-bezier(.16,1,.3,1)_both]" style={{ animationDelay: `${i * 70}ms` }}>
                    <a href={url(`mi-factura/${f.id}`)} onClick={ev => { if (!prueba()) return; ev.preventDefault(); ir(`mi-factura/${f.id}`) }} className="group flex h-full flex-col rounded-[24px] bg-white p-5 ring-1 ring-[#eadfce] transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_50px_-30px_rgba(31,42,72,.4)] sm:p-6">
                      <div className="flex items-start gap-3">
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-suave"><I className="h-5 w-5" /></span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[16.5px] font-semibold leading-snug">{t[0]?.nombre || 'Factura'}{t.length > 1 ? <span className="font-normal text-[#8a7f6e]"> y {t.length - 1} más</span> : null}</p>
                          <p className="mt-0.5 text-[13.5px] text-[#8a7f6e]">{nombreSector(f.d.sector)}{f.d.provincia ? ` · ${nombreProvincia(f.d.provincia)}` : ''} · {fecha(f.d.subida)}</p>
                          <span className={cn('-ml-0.5 mt-2 flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-semibold sm:hidden', e.c)}>{e.vivo ? <span className="h-1.5 w-1.5 rounded-full bg-current motion-safe:animate-[respira_1.6s_ease-in-out_infinite]" /> : <e.I className="h-3.5 w-3.5" />}{e.t}</span>
                        </div>
                        <span className={cn('hidden shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-semibold sm:inline-flex', e.c)}>
                          {e.vivo ? <span className="h-1.5 w-1.5 rounded-full bg-current motion-safe:animate-[respira_1.6s_ease-in-out_infinite]" /> : <e.I className="h-3.5 w-3.5" />}{e.t}
                        </span>
                      </div>
                      <div className="mt-5 flex items-end justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <p className="text-[12.5px] text-[#8a7f6e]">{pub ? 'Personas ayudadas' : f.d.estado === 'rechazado' ? 'No se publicó' : 'Se publicará tras revisarla'}</p>
                          <span className="mt-2 block h-2 overflow-hidden rounded-full bg-[#f1e8da]">{pub && <Barra p={(f.d.consultas / r.max) * 100} className="bg-[linear-gradient(90deg,#E8894F,#F0A979)]" retraso={200 + i * 80} />}</span>
                        </div>
                        <p className={cn('text-[34px] leading-none', pub ? 'text-azul' : 'text-azul/25')} style={LED_FUENTE}>{pub ? <Cuenta v={f.d.consultas} retraso={200 + i * 80} /> : '—'}</p>
                      </div>
                      <p className="mt-4 flex items-center justify-between border-t border-[#f1e8da] pt-3 text-[13.5px] text-[#6b6455]">
                        <span>{t.length} {t.length === 1 ? 'precio' : 'precios'} · {eur(redondo(t.reduce((a, x) => a + (x.precio ?? 0), 0)))}</span>
                        <span className="inline-flex items-center gap-1 font-medium text-azul">Ver detalle<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></span>
                      </p>
                    </a>
                  </li>)
              })}
            </ul>
          </section>

          {/* Por sector */}
          {r.sectores.length > 1 && <section className="mt-14" aria-labelledby="t-sectores">
            <h2 id="t-sectores" className="display text-[28px] leading-none sm:text-[36px]">Dónde ayudas más</h2>
            <ul className="mt-5 space-y-3 rounded-[24px] bg-white p-5 ring-1 ring-[#eadfce] sm:p-7">
              {r.sectores.map(([s, n], i) => { const I = ICONOS_SECTOR[s] ?? Receipt; return (
                <li key={s} className="grid grid-cols-[minmax(0,150px)_1fr_auto] items-center gap-3 sm:grid-cols-[200px_1fr_auto]">
                  <span className="flex min-w-0 items-center gap-2 text-[14.5px] font-medium"><I className="h-4 w-4 shrink-0" /><span className="truncate">{nombreSector(s)}</span></span>
                  <span className="h-3 overflow-hidden rounded-full bg-[#f1e8da]"><Barra p={(n / Math.max(1, r.sectores[0][1])) * 100} className="bg-azul" retraso={i * 90} /></span>
                  <span className="w-12 text-right text-[18px] tabular-nums" style={LED_FUENTE}>{n.toLocaleString('es-ES')}</span>
                </li>) })}
            </ul>
          </section>}

          {/* Desde otro móvil y privacidad */}
          <section className="mt-14 grid gap-4 md:grid-cols-[1.3fr_1fr]">
            <div className="rounded-[24px] bg-white p-5 ring-1 ring-[#eadfce] sm:p-6">
              <h2 className="text-[17px] font-semibold">¿Tienes facturas en otro móvil?</h2>
              <PedirMisFacturas className="mt-2" />
              <p className="mt-3 text-[12.5px] leading-snug text-[#8a7f6e]">Solo encontramos las facturas en las que dejaste tu email para seguirlas. El email que te llega trae un enlace que las añade todas a este navegador.</p>
            </div>
            <div className="rounded-[24px] bg-suave/80 p-5 ring-1 ring-[#e6dac5] sm:p-6">
              <h2 className="text-[17px] font-semibold">Sin cuenta, sin contraseñas</h2>
              <p className="mt-2 text-[14px] leading-relaxed text-[#5f594d]">Esta lista vive solo en este navegador. Si lo compartes con alguien, puedes quitarla de aquí: tus precios publicados no se borran.</p>
              {olvidar ? <div className="mt-3 flex flex-wrap items-center gap-2 text-[14px]"><span>¿Quitar la lista de este navegador?</span><button onClick={borrarDeAqui} className="pildora h-9 bg-azul px-4 text-[13.5px] text-white">Sí, quitarla</button><button onClick={() => setOlvidar(false)} className="pildora h-9 px-4 text-[13.5px] ring-1 ring-azul/20">No</button></div>
                : <button onClick={() => setOlvidar(true)} className="mt-3 inline-flex items-center gap-1.5 text-[14px] text-[#8a7f6e] underline decoration-[#cbbfa9] underline-offset-4 hover:text-azul"><Trash2 className="h-4 w-4" />Quitar de este navegador</button>}
            </div>
          </section>
        </>}
      </div>
    </main>
  )
}
