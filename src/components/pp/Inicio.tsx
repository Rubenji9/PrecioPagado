// Portada: lo primero es subir la factura o el presupuesto. Lo leemos, comparamos cada línea con lo que
// paga la gente y, si quiere, sus precios alimentan la base. Buscar un precio sin papel queda en segundo plano.
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, ArrowLeft, Check, FileUp, Search, ShieldCheck, Mail, Camera } from 'lucide-react'
import { AvanceIndice } from './Indice'
import { DemoFactura } from './DemoFactura'
import { pendienteSeguros, ASESOR_ACTIVO } from '@/lib/asesorSeguros'
import { BANCO_ACTIVO } from '@/lib/banco'
import { AvanceLoQueViene } from './LoQueViene'
import { TIPOS_RENOVACION } from '@/lib/renovacion'
import { SECTORES, eur } from '@/lib/datos'
import { IndiceSectores } from './TarjetasSectores'
import { SeccionApp } from './InstalarApp'
import { totales, nombreSector } from '@/lib/todo'
import { OPCIONES, analizar, abrirResultado, facturaPendiente, type Opcion } from '@/lib/comprobar'
import { validarFichero } from '@/lib/firebase'
import { Comprobador } from './Comprobador'
import { CurvaLed } from './Curva'
import { Ultimos } from './Ultimos'
import { numero } from '@/lib/catalogo'
import { EjemploFactura, fechaActualizado } from './Confianza'
import { url } from '@/lib/ruta'
import { LED_FUENTE } from './Led'
import { ICONOS_SECTOR, ir } from './comun'
import { SeccionComoFunciona, SeccionPreguntas } from './ComoFunciona'
import { cn } from '@/lib/utils'

type Modo = 'comprobar' | 'subir' | 'seguros'

// Trabajos con suficientes precios para enseñar "lo habitual": los más consultados de cada sector
function populares(): { op: Opcion; med: number; p25: number; p75: number; n: number; valores: { v: number; fuerte: boolean }[] }[] {
  // Primero el más consultado de cada sector y luego se rellena con los siguientes, hasta 8
  const por = SECTORES.map(sec => OPCIONES.filter(o => o.sector === sec.k && o.k !== 'hora')
    .map(op => { const a = analizar(op); return { op, s: a.s, valores: a.valores } })
    .filter(x => x.s && !x.s.pocos)
    .sort((a, b) => b.s!.n - a.s!.n))
  const orden = [...por.map(l => l[0]), ...por.flatMap(l => l.slice(1))].filter(Boolean)
  return orden.slice(0, 8).map(x => ({ op: x.op, med: x.s!.med, p25: x.s!.p25, p75: x.s!.p75, n: x.s!.n, valores: x.valores }))
}

function SubirAqui() {
  const [arr, setArr] = useState(false), [error, setError] = useState('')
  const elegir = (f: File | null | undefined) => {
    if (!f) return
    const malo = validarFichero(f)
    if (malo) { setError(malo); return }
    facturaPendiente.f = f; ir('subir')
  }
  return (
    <div>
      <div
        onDragOver={e => { e.preventDefault(); setArr(true) }} onDragLeave={() => setArr(false)}
        onDrop={e => { e.preventDefault(); setArr(false); elegir(e.dataTransfer.files[0]) }}
        className={cn('flex flex-col items-center rounded-[22px] border-2 border-dashed px-5 py-10 text-center transition-colors sm:py-12', arr ? 'border-[#141A2E] bg-[#EEF1F6]' : 'border-[#D3D8E1] bg-[#F8F9FB]')}>
        <span className={cn('grid h-16 w-16 place-items-center rounded-[20px] bg-white text-[#141A2E] shadow-[0_8px_20px_-10px_rgba(20,26,46,.35)] ring-1 ring-[#E6E8EE] transition-transform', arr && 'scale-110')}><FileUp className="h-7 w-7" /></span>
        <p className="mt-5 text-[21px] font-semibold tracking-tight text-[#141A2E] sm:text-[24px]"><span className="sm:hidden">Sube tu factura o presupuesto</span><span className="hidden sm:inline">Arrastra aquí tu factura o presupuesto</span></p>
        <p className="mt-1.5 text-[15px] text-[#5B6172]">PDF o foto. En unos segundos te decimos línea a línea si es caro.</p>
        <div className="mt-6 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
          <label className="inline-flex h-[52px] cursor-pointer items-center justify-center gap-2 rounded-[14px] bg-[#141A2E] px-6 text-[16px] font-medium text-white transition-colors hover:bg-black focus-within:ring-2 focus-within:ring-[#141A2E] focus-within:ring-offset-2">
            <FileUp className="h-5 w-5" />Elegir archivo
            <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" onChange={e => elegir(e.target.files?.[0])} />
          </label>
          <label className="inline-flex h-[52px] cursor-pointer items-center justify-center gap-2 rounded-[14px] bg-white px-6 text-[16px] font-medium text-[#141A2E] ring-1 ring-[#D3D8E1] transition-colors hover:ring-[#141A2E] focus-within:ring-2 focus-within:ring-[#141A2E] sm:hidden">
            <Camera className="h-5 w-5" />Hacer una foto
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={e => elegir(e.target.files?.[0])} />
          </label>
        </div>
      </div>
      {error && <p role="alert" className="mt-3 text-[14px] font-medium text-[#b9542b]">{error}</p>}
      <div className="mt-4 flex flex-col gap-2 px-1 text-[14px] text-[#5B6172] sm:flex-row sm:items-center sm:justify-between">
        <a href="mailto:hola@preciopagado.es?subject=Mi%20factura&body=Adjunto%20mi%20factura." className="inline-flex items-center gap-2 hover:text-[#141A2E]"><Mail className="h-4 w-4 shrink-0" /><span>¿En el correo? Reenvíala a <b className="font-medium text-[#141A2E]">hola@preciopagado.es</b></span></a>
        <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-[#2E8B64]" />Tu documento nunca se publica</span>
      </div>
    </div>
  )
}

// Pestaña de seguros: las dos preguntas que trae la gente. Lleva a /seguros con todo ya respondido.
const EJEMPLOS_SEGUROS: [string, string][] = [
  ['Hipoteca, hijo y coche', 'Tengo 38 años, piso con hipoteca, un hijo y un coche de 2017.'],
  ['Alquiler y perro', 'Tengo 27 años, vivo de alquiler y tengo un perro.'],
  ['Autónomo con moto', 'Soy autónomo, tengo 45 años, una moto y mis padres son mayores.'],
]
function SegurosAqui() {
  const [que, setQue] = useState<'necesito' | 'subida'>('necesito')
  const [t, setT] = useState('')
  const [tipo, setTipo] = useState('coche'), [antes, setAntes] = useState(''), [ahora, setAhora] = useState('')
  const n = (s: string) => { const x = parseFloat(s.replace(/\./g, '').replace(',', '.')); return isFinite(x) && x > 0 ? x : 0 }
  const verSeguros = (x = t) => { if (x.trim().length < 8) return; pendienteSeguros.texto = x.trim(); ir('seguros') }
  const verSubida = () => { if (!n(antes) || !n(ahora)) return; pendienteSeguros.renovacion = { tipo, antes: n(antes), ahora: n(ahora) }; ir('seguros') }
  const sub = (k: typeof que, txt: React.ReactNode) => <button type="button" role="radio" aria-checked={que === k} onClick={() => setQue(k)} className={cn('h-9 flex-1 whitespace-nowrap rounded-full px-3 text-[14px] font-semibold transition-colors sm:flex-none sm:px-4', que === k ? 'bg-azul text-white' : 'text-azul/70 hover:text-azul')}>{txt}</button>
  const caja = 'flex h-12 items-center rounded-[14px] bg-white px-3 ring-1 ring-[#e4d9c7] focus-within:ring-2 focus-within:ring-azul'
  return (
    <div>
      <div role="radiogroup" aria-label="Qué quieres saber" className="mb-3 flex gap-1 rounded-full bg-white p-1 ring-1 ring-[#e4d9c7] sm:inline-flex">
        {sub('necesito', <><span className="sm:hidden">Qué necesito</span><span className="hidden sm:inline">¿Qué seguros necesito?</span></>)}{sub('subida', <><span className="sm:hidden">Me lo han subido</span><span className="hidden sm:inline">¿Me han subido mucho?</span></>)}
      </div>
      {que === 'necesito' ? <>
        <form onSubmit={e => { e.preventDefault(); verSeguros() }} className="flex flex-col gap-2 rounded-[22px] bg-white p-2 ring-1 ring-[#e4d9c7] focus-within:ring-2 focus-within:ring-azul sm:flex-row sm:items-center">
          <label htmlFor="seguros-portada" className="flex min-w-0 flex-1 flex-col px-3 py-1.5 sm:py-2">
            <span className="text-[12px] font-semibold text-[#8a7f6e]">Cuéntanos cómo vives</span>
            <textarea id="seguros-portada" rows={2} value={t} onChange={e => setT(e.target.value.slice(0, 600))} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); verSeguros() } }} placeholder="Edad, vivienda, coche, hijos, mascotas…" className="mt-0.5 block w-full resize-none bg-transparent text-[17px] leading-snug outline-none placeholder:text-[#a89c87] sm:text-[18px]" />
          </label>
          <button disabled={t.trim().length < 8} className="pildora h-12 shrink-0 gap-2 bg-azul px-5 text-[15px] text-white hover:bg-noche disabled:opacity-40 sm:h-14 sm:px-7 sm:text-[16px]">Ver mis seguros<ArrowRight className="h-4 w-4" /></button>
        </form>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[13px] text-[#8a7f6e]">Prueba:</span>
          {EJEMPLOS_SEGUROS.map(([k, x]) => <button key={k} type="button" onClick={() => verSeguros(x)} className="h-8 rounded-full bg-white/80 px-3 text-[13px] font-medium ring-1 ring-[#e4d9c7] hover:ring-azul/40">{k}</button>)}
        </div>
      </> : <form onSubmit={e => { e.preventDefault(); verSubida() }} className="rounded-[22px] bg-white p-3 ring-1 ring-[#e4d9c7] sm:p-4">
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
          <label className="block text-[12px] font-semibold text-[#8a7f6e]">Seguro de<select value={tipo} onChange={e => setTipo(e.target.value)} className={cn(caja, 'mt-1 w-full text-[16px] font-medium text-azul outline-none')}>{TIPOS_RENOVACION.map(x => <option key={x.k} value={x.k}>{x.t}</option>)}</select></label>
          <label className="block text-[12px] font-semibold text-[#8a7f6e]">Pagabas al año<span className={cn(caja, 'mt-1')}><input inputMode="decimal" value={antes} onChange={e => setAntes(e.target.value.replace(/[^\d.,]/g, '').slice(0, 9))} placeholder="480" className="w-full bg-transparent text-[17px] text-azul outline-none placeholder:text-[#a89c87]" />€</span></label>
          <label className="block text-[12px] font-semibold text-[#8a7f6e]">Te piden ahora<span className={cn(caja, 'mt-1')}><input inputMode="decimal" value={ahora} onChange={e => setAhora(e.target.value.replace(/[^\d.,]/g, '').slice(0, 9))} placeholder="560" className="w-full bg-transparent text-[17px] text-azul outline-none placeholder:text-[#a89c87]" />€</span></label>
          <button disabled={!n(antes) || !n(ahora)} className="pildora h-12 gap-2 bg-azul px-6 text-[15px] text-white hover:bg-noche disabled:opacity-40">Comprobar<ArrowRight className="h-4 w-4" /></button>
        </div>
        <p className="mt-3 px-1 text-[13.5px] text-[#6b6455]">¿Tienes la carta de renovación? <button type="button" onClick={() => ir('subir')} className="font-medium text-azul underline decoration-azul/30 underline-offset-4">Súbela</button> y la leemos por ti.</p>
      </form>}
      <div className="mt-3 flex flex-col gap-2 rounded-[16px] border border-dashed border-[#d9cbb4] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[14px] text-[#5f594d]"><b className="font-semibold text-azul">Lo que cuesta cada seguro</b><span className="hidden sm:inline">, con su fuente</span></p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[14px] font-medium">
          {[['coche', 'Coche'], ['hogar', 'Hogar'], ['salud', 'Salud'], ['vida', 'Vida'], ['decesos', 'Decesos'], ['perro_rc', 'Perro']].map(([k, x]) => <a key={k} href={url(`seguros/${k}`)} onClick={e => { e.preventDefault(); ir(`seguros/${k}`) }} className="underline decoration-azul/25 underline-offset-4 hover:decoration-azul">{x}</a>)}
        </div>
      </div>
      <p className="mt-3 text-[13px] text-[#8a7f6e]">No vendemos seguros ni cobramos de ninguna aseguradora.</p>
    </div>
  )
}

export function Inicio() {
  const [modo, setModo] = useState<Modo>('subir')
  useEffect(() => { const f = () => setModo('comprobar'); addEventListener('pp-comprobar', f); addEventListener('pp-abrir', f); return () => { removeEventListener('pp-comprobar', f); removeEventListener('pp-abrir', f) } }, [])
  const tot = totales()
  const pop = useMemo(populares, [])
  return (
    <main className="portada text-azul">
      {/* Arriba: lo que se viene a hacer. Subir la factura (por defecto) o buscar un precio, en un panel grande */}
      <section className="relative overflow-hidden bg-[#F3F4F6] px-4 pb-16 pt-12 sm:px-8 sm:pb-24 sm:pt-20">
        <div aria-hidden className="pointer-events-none absolute inset-0 [background-image:radial-gradient(#D5D9E1_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,#000,transparent)]" />
        <div className="relative mx-auto max-w-[880px] text-center">
          <p className="inline-flex animate-[entra_.8s_cubic-bezier(.16,1,.3,1)_both] items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[13px] text-[#5B6172] ring-1 ring-[#E1E4EA]"><span className="h-1.5 w-1.5 rounded-full bg-[#2E8B64]" />{numero(tot.precios)} precios reales · actualizado el {fechaActualizado()}</p>
          <h1 className="titular mx-auto mt-6 max-w-[14ch] animate-[entra_.8s_cubic-bezier(.16,1,.3,1)_.06s_both] text-[46px] text-[#141A2E] sm:text-[80px]">¿Te han cobrado de más?</h1>
          <p className="mx-auto mt-5 max-w-[34rem] animate-[entra_.8s_cubic-bezier(.16,1,.3,1)_.12s_both] text-[17.5px] leading-relaxed text-[#5B6172] sm:text-[19px]">Sube tu factura o tu presupuesto y lo comparamos con lo que ha pagado la gente de verdad. O busca cuánto cuesta un trabajo.</p>
        </div>

        <div className="relative mx-auto mt-10 max-w-[880px] animate-[entra_.9s_cubic-bezier(.16,1,.3,1)_.2s_both] sm:mt-12">
          <div role="tablist" aria-label="Qué quieres hacer" className="mx-auto mb-3 grid max-w-[580px] grid-cols-2 gap-1 rounded-[16px] bg-white p-1 ring-1 ring-[#E1E4EA]">
            {([['subir', FileUp, 'Subir factura', 'Subir mi factura o presupuesto'], ['comprobar', Search, 'Buscar precio', 'Buscar un precio']] as const).map(([m, I, corto, largo]) => (
              <button key={m} role="tab" type="button" aria-selected={modo === m} onClick={() => setModo(m)}
                className={cn('flex h-12 items-center justify-center gap-2 rounded-[12px] text-[15px] font-medium transition-colors', modo === m ? 'bg-[#141A2E] text-white shadow-[0_6px_14px_-8px_rgba(20,26,46,.6)]' : 'text-[#5B6172] hover:bg-[#F3F4F6] hover:text-[#141A2E]')}>
                <I className="h-[18px] w-[18px]" /><span className="sm:hidden">{corto}</span><span className="hidden sm:inline">{largo}</span>
              </button>))}
          </div>
          <div role="tabpanel" className="rounded-[30px] bg-white p-3 shadow-[0_1px_0_rgba(20,26,46,.04),0_40px_80px_-40px_rgba(20,26,46,.35)] ring-1 ring-[#E1E4EA] sm:p-5">
            {modo === 'subir' && <SubirAqui />}
            <div className={modo === 'comprobar' ? 'p-1 sm:p-2' : 'hidden'}><Comprobador grande /></div>
            {ASESOR_ACTIVO && modo === 'seguros' && <SegurosAqui />}
          </div>
          <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[13.5px] text-[#5B6172]">
            {['Gratis y sin registro', 'Sin tu nombre ni el del negocio', `${numero(tot.pagados)} facturas reales`].map(x => <li key={x} className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-[#2E8B64]" />{x}</li>)}
          </ul>
        </div>
      </section>

      {/* Lo que te devolvemos: una factura de ejemplo comparándose sola */}
      <section className="bloque bg-white px-4 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto grid max-w-[1120px] items-center gap-12 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] lg:gap-20">
          <div>
            <h2 className="titular text-[34px] text-[#141A2E] sm:text-[48px]">Te lo devolvemos línea a línea</h2>
            <p className="mt-4 max-w-md text-[17px] leading-relaxed text-[#5B6172]">Leemos cada trabajo de tu factura y lo ponemos frente a lo que ha pagado la gente por lo mismo.</p>
            <dl className="mt-8 space-y-5">
              {[['Un veredicto por línea', 'Buen precio, lo habitual, caro o muy caro.'], ['Cuánto te desvías', 'En euros, frente a lo que paga la mayoría.'], ['Qué hacer', 'Negociar, pedir otro presupuesto o reclamar.']].map(([t, d]) => (
                <div key={t} className="flex gap-3"><Check className="mt-1 h-5 w-5 shrink-0 text-[#2E8B64]" /><div><dt className="text-[16px] font-semibold text-[#141A2E]">{t}</dt><dd className="text-[15px] text-[#5B6172]">{d}</dd></div></div>))}
            </dl>
            <button type="button" onClick={() => { scrollTo({ top: 0, behavior: 'smooth' }); setModo('subir') }} className="mt-9 inline-flex h-12 items-center gap-2 rounded-[14px] bg-[#141A2E] px-6 text-[15px] font-medium text-white hover:bg-black"><FileUp className="h-[18px] w-[18px]" />Probar con mi factura</button>
          </div>
          <DemoFactura className="mx-auto w-full max-w-[480px]" />
        </div>
      </section>

      {/* Atajo por sector */}
      <section id="sectores" className="bloque scroll-mt-20 bg-[#F3F4F6] px-4 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-[1040px]">
          <IndiceSectores />
        </div>
      </section>


      {/* Lo habitual en los trabajos más buscados: un toque abre el resultado completo */}
      <section className="bloque bg-white px-4 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-[1040px]">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-[24px] font-semibold sm:text-[30px]">Lo que se suele pagar</h2>
            <p className="text-[14.5px] text-[#6b6455]">Precio habitual y lo que paga la mitad de la gente</p>
          </div>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {pop.map(x => { const I = ICONOS_SECTOR[x.op.sector]; return (
              <li key={x.op.sector + x.op.k}>
                <button onClick={() => { scrollTo({ top: 0, behavior: 'smooth' }); setModo('comprobar'); abrirResultado(x.op) }} className="group flex h-full w-full flex-col rounded-[22px] bg-[#131a2e] p-5 text-left text-suave transition-transform hover:-translate-y-0.5">
                  <span className="flex items-center gap-2 text-[12.5px] text-white/60"><I className="h-3.5 w-3.5" />{nombreSector(x.op.sector)}</span>
                  <span className="mt-2 text-[17px] font-semibold leading-snug">{x.op.nombre}</span>
                  <span className="mt-4 text-[34px] leading-none text-melocoton" style={{ ...LED_FUENTE, textShadow: '0 0 18px rgba(240,169,121,.45)' }}>{eur(Math.round(x.med))}</span>
                  <span className="pointer-events-none mt-3 block h-[46px]"><CurvaLed mini puntos={x.valores} lo={Math.min(...x.valores.map(p => p.v)) * 0.8} hi={Math.max(...x.valores.map(p => p.v)) * 1.1} p25={x.p25} p75={x.p75} alto={46} /></span>
                  <span className="mt-2 text-[13px] text-white/60">Entre {numero(Math.round(x.p25))} y {eur(Math.round(x.p75))} · {x.n} precios</span>
                  <span className="mt-auto inline-flex items-center gap-1 pt-4 text-[13.5px] font-medium text-white/80 group-hover:text-white">Comprobar el mío<ArrowRight className="h-3.5 w-3.5" /></span>
                </button>
              </li>) })}
          </ul>
        </div>
      </section>

      <div className="bloque gris"><Ultimos alSubir={() => { scrollTo({ top: 0, behavior: 'smooth' }); setModo('subir') }} /></div>
      <div className="bloque blanco pt-16 sm:pt-24"><SeccionComoFunciona /></div>
      {/* Dos atajos: qué hacemos con tu factura y lo que viene (o las comisiones del banco) */}
      <section className="bloque bg-[#F3F4F6] px-4 py-16 sm:px-8 sm:py-24 [contain-intrinsic-size:auto_900px] [content-visibility:auto]">
        <div className="mx-auto grid max-w-[1040px] gap-4 md:grid-cols-2">
          <div className="flex flex-col overflow-hidden rounded-[28px] bg-white p-6 ring-1 ring-[#e3d6c0] sm:p-8">
            <h2 className="display text-[30px] leading-[1.02] sm:text-[38px]">Tu factura, tapada</h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-[#5f594d]">Desliza para ver qué guardamos de una factura. Solo los trabajos, los importes, la provincia y el mes. Tu nombre, tu DNI, la matrícula y el negocio, no.</p>
            <EjemploFactura className="mt-5" />
            <p className="mt-3 text-[12.5px] text-[#8a7f6e]">Factura de ejemplo con datos inventados.</p>
          </div>
          {BANCO_ACTIVO ? <button type="button" onClick={() => { scrollTo({ top: 0, behavior: 'smooth' }); setModo('subir') }} className="group flex flex-col overflow-hidden rounded-[28px] bg-white p-6 text-left ring-1 ring-[#e3d6c0] transition-shadow hover:shadow-[0_24px_50px_-30px_rgba(31,42,72,.35)] sm:p-8">
            <h2 className="display text-[30px] leading-[1.02] sm:text-[38px]">¿Cuánto te cobra tu banco?</h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-[#5f594d]">Sube el documento de comisiones que te manda en enero, como si fuera una factura. Lo reconocemos y te decimos qué te puedes ahorrar y cómo.</p>
            <ul aria-hidden className="mt-5 grid w-full gap-2 text-[14px]">
              {[['Mantenimiento', '240 €', 'Se puede quitar', 'bg-[#e3f0e1] text-[#2f6b3a]'], ['Tarjeta de débito', '36 €', 'Se puede quitar', 'bg-[#e3f0e1] text-[#2f6b3a]'], ['Reclamación números rojos', '70 €', 'Revísala', 'bg-[#f8e1d6] text-[#B4552A]']].map(([t, v, n, c]) => <li key={t} className="flex items-center justify-between gap-3 rounded-[14px] bg-suave px-4 py-3"><span className="min-w-0"><span className="block font-medium">{t}</span><span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[12px] ${c}`}>{n}</span></span><b className="tabular-nums">{v}</b></li>)}
            </ul>
            <span className="pildora mt-6 h-12 w-fit gap-2 bg-azul px-6 text-[15px] text-white group-hover:bg-noche"><FileUp className="h-4 w-4" />Subir mi documento</span>
          </button> : <AvanceLoQueViene />}
        </div>
      </section>
      <div className="bloque blanco pb-16 pt-2 sm:pb-24"><AvanceIndice /></div>
      {/* La app del móvil: compartir presupuestos desde WhatsApp */}
      <div className="bloque gris pt-16 sm:pt-24"><SeccionApp /></div>
      <div className="bloque blanco"><SeccionPreguntas /></div>
    </main>
  )
}
