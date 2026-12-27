// "Mi factura": en qué punto está lo que subiste y, cuando se publica, cuánta gente ha comprobado esos trabajos.
// No hay cuentas: se vuelve por el enlace (que se puede mandar al email) y este navegador recuerda las que subiste.
import { useEffect, useState } from 'react'
import { ArrowLeft, Check, Clock, Share2, FileUp, Search, X, Info } from 'lucide-react'
import { verImpacto, misEnvios, type Impacto } from '@/lib/firebase'
import { nombreSector } from '@/lib/todo'
import { nombreProvincia } from '@/lib/geo'
import { eur, redondo } from '@/lib/datos'
import { ir, url, enlaceCompleto } from '@/lib/ruta'
import { LED_FUENTE } from './Led'
import { SeguirFactura, PedirMisFacturas } from './Seguimiento'
import { correoCorreccion } from './Confianza'
import { cn } from '@/lib/utils'

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const prueba = () => location.protocol !== 'https:' || /claude|usercontent/.test(location.hostname)
// En la vista previa: ?estado=revision para ver cómo queda una factura pendiente
const DEMO = (): Impacto => {
  const estado = new URLSearchParams(location.search).get('estado') || 'publicado', pub = estado === 'publicado'
  return { estado, sector: 'talleres', provincia: '28', mes: 11, anio: 2026, subida: new Date(Date.now() - 9 * 864e5).toISOString(), consultas: pub ? 47 : 0,
    trabajos: [{ nombre: 'Cambio de aceite y filtro', clave: 'aceite', precio: 96.38, publicado: pub, consultas: pub ? 31 : 0 }, { nombre: 'Reparar y pintar paragolpes', clave: 'chapa', precio: 269.12, publicado: pub, consultas: pub ? 9 : 0 }, { nombre: 'Montar 2 neumáticos', clave: 'neumaticos', precio: 43.5, publicado: pub, consultas: pub ? 7 : 0 }] }
}
const fechaCorta = (iso: string) => { const d = new Date(iso); return `${d.getDate()} de ${MESES[d.getMonth()]}` }

// Los pasos de una factura, de recibida a publicada
function Pasos({ d }: { d: Impacto }) {
  const rechazada = d.estado === 'rechazado', publicada = d.estado === 'publicado'
  const pasos: { t: string; x: string; hecho: boolean; actual: boolean; mal?: boolean }[] = [
    { t: 'Recibida', x: `El ${fechaCorta(d.subida)}. La IA ya ha leído los trabajos y los importes.`, hecho: true, actual: false },
    rechazada
      ? { t: 'No la hemos publicado', x: 'Al revisarla vimos que no se podía publicar: por ejemplo, no era una factura, faltaban importes o no se leía bien. Puedes subirla de nuevo o escribirnos.', hecho: false, actual: true, mal: true }
      : { t: publicada ? 'Comprobada' : 'Revisión a mano', x: publicada ? 'Los importes cuadran y no lleva datos personales.' : 'Algo no cuadraba del todo (un importe, un dato personal…) y la miramos a mano antes de publicarla. Suele tardar uno o dos días.', hecho: publicada, actual: !publicada },
    { t: 'Publicada', x: 'Tus precios aparecen cuando alguien compara ese trabajo. Sin tu nombre ni el del negocio.', hecho: publicada, actual: false },
    { t: 'Ayudando a otros', x: 'Aquí verás cuántas personas han comprobado esos trabajos desde que la subiste.', hecho: publicada, actual: publicada },
  ]
  return (
    <ol className="rounded-[24px] bg-white p-5 ring-1 ring-[#EADFCF] sm:p-7">
      {pasos.map((p, i) => (
        <li key={p.t} className="relative flex gap-4 pb-6 last:pb-0">
          {i < pasos.length - 1 && <span aria-hidden className={cn('absolute left-[13px] top-8 h-[calc(100%-28px)] w-0.5', p.hecho ? 'bg-[#7FB596]' : 'bg-[#eadfce]')} />}
          <span className={cn('relative grid h-7 w-7 shrink-0 place-items-center rounded-full', p.mal ? 'bg-[#E2774A]/15 text-[#b4552a]' : p.hecho ? 'bg-[#7FB596] text-white' : p.actual ? 'bg-melocoton/40 text-[#8f4517]' : 'bg-suave text-[#b3a893]')}>
            {p.mal ? <X className="h-4 w-4" /> : p.hecho ? <Check className="h-4 w-4" /> : p.actual ? <Clock className="h-4 w-4" /> : <span className="h-2 w-2 rounded-full bg-current" />}
          </span>
          <div className="min-w-0 pt-0.5">
            <p className={cn('text-[16px] font-semibold leading-tight', !p.hecho && !p.actual && 'text-azul/45')}>{p.t}{p.actual && !p.mal && !publicada && <span className="ml-2 rounded-full bg-melocoton/30 px-2 py-0.5 align-middle text-[12px] font-semibold text-[#8f4517]">Ahora</span>}</p>
            <p className={cn('mt-1 text-[14.5px] leading-snug', !p.hecho && !p.actual ? 'text-[#a99f8e]' : 'text-[#5f594d]')}>{p.x}{p.mal && <> <a href={correoCorreccion('factura no publicada')} className="font-medium text-azul underline underline-offset-4">Escríbenos</a>.</>}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function MiFactura({ id }: { id: string }) {
  const [d, setD] = useState<Impacto | null>(null), [error, setError] = useState('')
  useEffect(() => {
    if (prueba()) { setTimeout(() => setD(DEMO()), 400); return }
    verImpacto(id).then(setD).catch(e => setError((e as { code?: string })?.code === 'functions/not-found' ? 'No encontramos esta factura. Puede que el enlace esté incompleto o que se haya borrado.' : 'No se ha podido cargar. Inténtalo de nuevo en un momento.'))
  }, [id])
  const publicada = d?.estado === 'publicado'
  const dias = d ? Math.max(1, Math.round((Date.now() - new Date(d.subida).getTime()) / 864e5)) : 0
  const estado = publicada ? { t: 'Publicada', c: 'bg-[#7FB596]/20 text-[#2f6b4b]', I: Check } : d?.estado === 'rechazado' ? { t: 'No publicada', c: 'bg-[#E2774A]/15 text-[#b4552a]', I: X } : { t: 'En revisión', c: 'bg-melocoton/30 text-[#8f4517]', I: Clock }
  const otras = misEnvios().filter(x => x.id !== id)
  const compartir = async () => {
    const texto = `He subido mi factura a Precio Pagado y ya la han usado ${d?.consultas ?? 0} personas para saber si les cobraban de más. Compruébalo tú:`
    try { if (navigator.share) await navigator.share({ title: 'Precio Pagado', text: texto, url: enlaceCompleto('', 'ref=mi-factura') }); else await navigator.clipboard.writeText(`${texto} ${enlaceCompleto('', 'ref=mi-factura')}`) } catch { /* cancelado */ }
  }
  const total = d ? d.trabajos.reduce((a, t) => a + (t.precio || 0), 0) : 0
  return (
    <main className="bg-[#FCF9F4] text-azul">
      <div className="mx-auto max-w-[1080px] px-5 pb-20 pt-8 sm:px-8 lg:pt-12">
        <button onClick={() => ir('')} className="inline-flex items-center gap-1.5 text-[14px] text-azul/60 hover:text-azul"><ArrowLeft className="h-4 w-4" />Inicio</button>
        {error && <p role="alert" className="mt-6 rounded-[18px] bg-white p-5 text-[15.5px] ring-1 ring-[#EADFCF]">{error}</p>}
        {!d && !error && <div className="mt-6 h-64 animate-pulse rounded-[28px] bg-white/70" />}
        {d && <>
          {/* Cabecera: título, estado y de qué es */}
          <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div>
              <h1 className="titular text-[36px] sm:text-[48px]">Tu factura</h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[15px] text-[#5f594d]">
                <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] font-semibold', estado.c)}><estado.I className="h-3.5 w-3.5" />{estado.t}</span>
                <span>{nombreSector(d.sector)}{d.provincia ? ` · ${nombreProvincia(d.provincia)}` : ''}{d.mes && d.anio ? ` · ${MESES[d.mes - 1]} ${d.anio}` : ''}</span>
              </p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => ir('subir')} className="pildora h-11 gap-2 rounded-[12px] bg-azul px-4 text-[14.5px] text-white hover:bg-noche"><FileUp className="h-4 w-4" />Subir otra</button>
              <button onClick={() => ir('comprobar')} className="pildora h-11 gap-2 rounded-[12px] bg-white px-4 text-[14.5px] ring-1 ring-[#E1D7C7] hover:ring-azul/40"><Search className="h-4 w-4" /><span className="hidden sm:inline">Comprobar un presupuesto</span><span className="sm:hidden">Comprobar</span></button>
            </div>
          </div>

          <div className="mt-8 grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            {/* Izquierda: lo que ha pasado con tu factura y tus precios */}
            <div className="space-y-5">
              {publicada ? (
                <section className="rounded-[24px] bg-white p-6 ring-1 ring-[#EADFCF] sm:p-7">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p className="text-[14px] text-[#6b6455]">Personas que han comprobado lo que tú pagaste</p>
                      <p className="mt-2 text-[64px] leading-none sm:text-[76px]" style={LED_FUENTE}>{d.consultas.toLocaleString('es-ES')}</p>
                    </div>
                    <button onClick={compartir} className="pildora h-11 gap-2 rounded-[12px] bg-[#FBF1E4] px-4 text-[14.5px] font-medium text-[#9A4F1C] hover:bg-[#F7E6D2]"><Share2 className="h-4 w-4" />Cuéntalo</button>
                  </div>
                  <p className="mt-4 text-[14.5px] leading-relaxed text-[#5f594d]">{d.consultas > 0 ? `En ${dias === 1 ? 'el último día' : `estos ${dias} días`}, cada una ha visto una comparación con tu precio dentro.` : 'Ya está publicada. En cuanto alguien compare estos trabajos, lo verás aquí.'}</p>
                </section>
              ) : <Pasos d={d} />}

              <section className="overflow-hidden rounded-[24px] bg-white ring-1 ring-[#EADFCF]">
                <div className="flex items-baseline justify-between gap-3 px-6 pb-3 pt-5">
                  <h2 className="text-[17px] font-semibold">{d.trabajos.length === 1 ? 'El precio que aportaste' : `Los ${d.trabajos.length} precios que aportaste`}</h2>
                  <span className="text-[14px] text-[#8a7f6e]">{eur(redondo(total * 100) / 100)}</span>
                </div>
                <ul className="divide-y divide-[#F2EBE0] border-t border-[#F2EBE0]">
                  {d.trabajos.map((t, i) => (
                    <li key={i} className="flex items-center gap-4 px-6 py-3.5">
                      <span aria-hidden className={cn('h-2 w-2 shrink-0 rounded-full', publicada ? (t.publicado ? 'bg-[#7FB596]' : 'bg-[#E2774A]') : d.estado === 'rechazado' ? 'bg-[#E2774A]' : 'bg-melocoton')} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-medium">{t.nombre}</p>
                        <p className="text-[13px] text-[#8a7f6e]">{publicada ? (t.publicado ? 'Publicado' : 'No se ha publicado') : d.estado === 'rechazado' ? 'No publicado' : 'Pendiente de revisión'}{publicada && t.publicado ? ` · ${t.consultas} ${t.consultas === 1 ? 'consulta' : 'consultas'}` : ''}</p>
                      </div>
                      <span className="shrink-0 text-[15px] font-semibold tabular-nums">{t.precio ? eur(t.precio) : ''}</span>
                    </li>))}
                </ul>
              </section>
            </div>

            {/* Derecha: guardarla y las demás */}
            <aside className="space-y-5 lg:sticky lg:top-24">
              {d.estado !== 'rechazado' && <SeguirFactura id={id} publicada={publicada} className="rounded-[24px] p-5 sm:p-6" />}
              <section className="rounded-[24px] bg-white p-5 ring-1 ring-[#EADFCF] sm:p-6">
                <div className="flex items-center justify-between gap-2"><h2 className="text-[15.5px] font-semibold">Tus otras facturas</h2>{otras.length > 0 && <a href={url('mis-facturas')} onClick={e => { e.preventDefault(); ir('mis-facturas') }} className="text-[13.5px] font-medium text-azul underline decoration-azul/30 underline-offset-4">Ver todas</a>}</div>
                {otras.length > 0
                  ? <ul className="mt-2 divide-y divide-[#F2EBE0]">{otras.slice(0, 4).map(x => <li key={x.id}><a href={url(`mi-factura/${x.id}`)} className="flex justify-between gap-3 py-2.5 text-[14.5px] hover:text-azul"><span className="truncate">{x.nombre || 'Factura'}{x.n > 1 ? ` y ${x.n - 1} más` : ''}</span><span className="shrink-0 text-[#8a7f6e]">›</span></a></li>)}</ul>
                  : <p className="mt-1.5 text-[14px] leading-snug text-[#6b6455]">Este navegador recuerda las que subes desde él.</p>}
                <details className="group mt-3">
                  <summary className="cursor-pointer list-none text-[13.5px] font-medium text-azul underline decoration-azul/30 underline-offset-4 [&::-webkit-details-marker]:hidden">¿Las subiste desde otro móvil?</summary>
                  <PedirMisFacturas className="mt-3" />
                </details>
              </section>
              <p className="flex items-start gap-2 px-1 text-[12.5px] leading-snug text-[#8a7f6e]"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />Contamos las comprobaciones de estos trabajos desde el día que la subiste. La foto se borra a los 30 días; esta página sigue funcionando.</p>
            </aside>
          </div>
        </>}
      </div>
    </main>
  )
}
