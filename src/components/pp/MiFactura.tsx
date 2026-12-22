// "Mi factura": en qué punto está lo que subiste y, cuando se publica, cuánta gente ha comprobado esos trabajos.
// No hay cuentas: se vuelve por el enlace (que se puede mandar al email) y este navegador recuerda las que subiste.
import { useEffect, useState } from 'react'
import { ArrowLeft, Check, Clock, Share2, FileUp, Search, X, Info } from 'lucide-react'
import { verImpacto, misEnvios, type Impacto } from '@/lib/firebase'
import { nombreSector } from '@/lib/todo'
import { nombreProvincia } from '@/lib/geo'
import { eur } from '@/lib/datos'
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
    <ol className="mt-8 rounded-[24px] bg-white p-5 ring-1 ring-[#eadfce] sm:p-7">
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
  return (
    <main className="bg-[linear-gradient(180deg,#F4EBDD_0%,#EFE3D1_100%)] text-azul">
      <div className="mx-auto max-w-[760px] px-5 pb-24 pt-10 sm:px-8 lg:pt-14">
        <button onClick={() => ir('')} className="inline-flex items-center gap-1.5 text-[14px] text-azul/60 hover:text-azul"><ArrowLeft className="h-4 w-4" />Inicio</button>
        <h1 className="display mt-5 text-[34px] sm:text-[48px]">Tu factura</h1>
        {error && <p role="alert" className="mt-6 rounded-[18px] bg-white p-5 text-[15.5px]">{error}</p>}
        {!d && !error && <div className="mt-8 h-64 animate-pulse rounded-[28px] bg-white/60" />}
        {d && <>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-[15.5px] text-[#5f594d]">
            <span className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13.5px] font-semibold', estado.c)}><estado.I className="h-3.5 w-3.5" />{estado.t}</span>
            {nombreSector(d.sector)}{d.provincia ? ` · ${nombreProvincia(d.provincia)}` : ''}{d.mes && d.anio ? ` · ${MESES[d.mes - 1]} ${d.anio}` : ''}
          </p>

          {/* Publicada: la cifra que importa. Si no, en qué paso está */}
          {publicada ? (
            <section className="relative mt-8 overflow-hidden rounded-[28px] bg-[#131a2e] p-6 text-suave sm:p-9">
              <span aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-melocoton/25 blur-3xl" />
              <p className="text-[15px] text-white/70">{`En ${dias === 1 ? 'el último día' : `estos ${dias} días`}, personas que han comprobado precios de lo que tú pagaste`}</p>
              <p className="mt-3 text-[84px] leading-none text-melocoton sm:text-[110px]" style={{ ...LED_FUENTE, textShadow: '0 0 30px rgba(240,169,121,.5)' }}>{d.consultas.toLocaleString('es-ES')}</p>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/70">Cada una ha visto una comparación que incluye tu precio. Gracias a ti saben mejor si les cobran de más.</p>
              <button onClick={compartir} className="pildora mt-6 h-12 gap-2 bg-melocoton px-5 text-[15px] font-semibold text-azul hover:bg-[#f4b98f]"><Share2 className="h-4 w-4" />Cuéntalo</button>
            </section>
          ) : <Pasos d={d} />}

          {d.estado !== 'rechazado' && <SeguirFactura id={id} publicada={publicada} className="mt-6" />}

          {/* Cada trabajo */}
          <h2 className="mt-10 text-[20px] font-semibold">{d.trabajos.length === 1 ? 'El precio que aportaste' : `Los ${d.trabajos.length} precios que aportaste`}</h2>
          <ul className="mt-4 space-y-3">
            {d.trabajos.map((t, i) => (
              <li key={i} className="flex items-center gap-4 rounded-[20px] bg-white p-4 ring-1 ring-[#eadfce] sm:p-5">
                <div className="min-w-0 flex-1">
                  <p className="text-[16px] font-semibold leading-snug">{t.nombre}</p>
                  <p className="mt-1 text-[13.5px] text-[#8a7f6e]">{t.precio ? eur(t.precio) : ''}{publicada ? (t.publicado ? ' · publicado' : ' · no se ha publicado') : d.estado === 'rechazado' ? '' : ' · pendiente de revisión'}</p>
                </div>
                {publicada && t.publicado && <div className="shrink-0 text-right">
                  <p className="text-[28px] leading-none" style={LED_FUENTE}>{t.consultas}</p>
                  <p className="mt-1 text-[12px] text-[#8a7f6e]">{t.consultas === 1 ? 'consulta' : 'consultas'}</p>
                </div>}
              </li>))}
          </ul>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button onClick={() => ir('subir')} className="pildora h-12 sm:flex-1 gap-2 bg-azul px-5 text-[15px] text-white hover:bg-noche"><FileUp className="h-4 w-4" />Subir otra factura</button>
            <button onClick={() => ir('comprobar')} className="pildora h-12 sm:flex-1 gap-2 px-5 text-[15px] ring-1 ring-azul/20 hover:bg-white"><Search className="h-4 w-4" />Comprobar un presupuesto</button>
          </div>

          {/* Las demás: las recuerda este navegador; desde otro móvil, por email */}
          <div className="mt-12 border-t border-[#e6dac5] pt-8">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-[17px] font-semibold">Tus otras facturas</h2><a href={url('mis-facturas')} onClick={e => { e.preventDefault(); ir('mis-facturas') }} className="text-[14px] font-medium text-azul underline decoration-azul/30 underline-offset-4">Ver todas tus aportaciones</a></div>
            <p className="mt-1 flex items-start gap-2 text-[13.5px] leading-snug text-[#8a7f6e]"><Info className="mt-0.5 h-4 w-4 shrink-0" />No hay cuentas: este navegador recuerda las facturas que subiste desde él. Si cambias de móvil o borras los datos del navegador, se pierde la lista, pero puedes recuperarla por email.</p>
            {otras.length > 0 && <ul className="mt-3 divide-y divide-[#e6dac5]">{otras.map(x => <li key={x.id}><a href={url(`mi-factura/${x.id}`)} className="flex justify-between gap-3 py-3 text-[15px] hover:text-azul"><span>{x.nombre || 'Factura'}{x.n > 1 ? ` y ${x.n - 1} más` : ''}</span><span className="shrink-0 text-[#8a7f6e]">{new Date(x.t).toLocaleDateString('es-ES')}</span></a></li>)}</ul>}
            <PedirMisFacturas className="mt-4" />
          </div>
          <p className="mt-10 text-[13px] text-[#8a7f6e]">Contamos las comprobaciones de esos mismos trabajos desde el día que la subiste. La foto de la factura se borra a los 30 días; esta página sigue funcionando.</p>
        </>}
      </div>
    </main>
  )
}
