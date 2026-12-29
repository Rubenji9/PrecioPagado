// Portada: lo primero es subir la factura o el presupuesto. Lo leemos, comparamos cada línea con lo que
// paga la gente y, si quiere, sus precios alimentan la base. Buscar un precio sin papel queda en segundo plano.
import { SeccionCalculadoras } from './Calculadoras'
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { medir } from '@/lib/medir'
import { ArrowRight, FileUp, ShieldCheck, Mail, Camera, EyeOff, Sparkles, Check, Grid2X2, Box, Scale } from 'lucide-react'
import { SkylinePrecios, type Vista } from '@/components/ui/skyline-precios'
import { AvanceIndice } from './Indice'
import { DemoFactura } from './DemoFactura'
import { PanelAcciones } from './PanelAcciones'
import { pendienteSeguros } from '@/lib/asesorSeguros'
import { plan as planSeguros, NIVELES as NIVELES_SEG, TIPOS as TIPOS_SEG, PERFIL_VACIO as PERFIL_SEG } from '@/lib/planSeguros'
import { BANCO_ACTIVO } from '@/lib/banco'
import { AvanceComparar } from './CompararPresupuestos'
import { SECTORES, eur, redondo } from '@/lib/datos'
import { IndiceSectores } from './TarjetasSectores'
import { SeccionApp } from './InstalarApp'
import { totales, nombreSector, brechas } from '@/lib/todo'
import { OPCIONES, analizar, abrirResultado, facturaPendiente, MAX_LOTE, type Opcion } from '@/lib/comprobar'
import { validarFichero } from '@/lib/firebase'
import { Comprobador } from './Comprobador'
import { Ultimos } from './Ultimos'
import { numero } from '@/lib/catalogo'
import { EjemploFactura } from './Confianza'
import { LED_FUENTE } from './Led'
import { ICONOS_SECTOR, ir } from './comun'
import { url } from '@/lib/ruta'
import { SeccionComoFunciona, SeccionPreguntas } from './ComoFunciona'
import { cn } from '@/lib/utils'
import { MapaPortada } from './MapaPrecios'
import { MINIMO } from '@/lib/zonasPrecios'

type Modo = 'comprobar' | 'subir' | 'seguros'
const SUBTITULO: Record<Modo, string> = {
  subir: 'Antes o después de pagar: sube tu factura o tu presupuesto y lo comparamos, línea a línea, con lo que ha pagado la gente.',
  comprobar: 'Busca cualquier trabajo y mira cuánto vale de verdad, con lo que ha pagado la gente y cada precio con su fuente.',
  seguros: 'Cuéntanos cómo vives y te decimos qué seguros necesitas, cuáles te sobran y si estás pagando de más.',
}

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

// «Lo que se suele pagar»: cada fila es un trabajo y cada columna un tramo de precio frente a lo habitual.
// Cuanto más alto y más naranja, más gente ha pagado ese precio. Plano o en 3D, sin scroll de tarjetas.
const COLS = 26, DESDE = -1, RANGO = 2.6 // de la mitad (2^-1) al triple (2^1,6) de lo habitual
const colDe = (x: number) => Math.max(0, Math.min(COLS - 1, Math.floor(((x - DESDE) / RANGO) * COLS)))
const PALETA_HABITUAL = { light: ['#F6DCC6', '#F0B48A', '#E3824F', '#B9562B'], dark: ['#4A2E22', '#8E4E2E', '#DF8150', '#FFC39B'] }
const COLUMNAS_HABITUAL = [{ x: -1, label: 'La mitad' }, { x: 0, label: 'Lo habitual' }, { x: Math.log2(1.5), label: '+50 %' }, { x: 1, label: 'El doble' }, { x: Math.log2(2.8), label: 'El triple' }].map(c => ({ col: colDe(c.x), label: c.label }))
type Pop = ReturnType<typeof populares>[number]
function SeccionHabitual({ pop, abrir }: { pop: Pop[]; abrir: (op: Opcion) => void }) {
  // elegida: la que se fija al tocar; vista previa: la que se ilumina al pasar por encima (no cambia lo de abajo)
  const [vista, setVista] = useState<Vista>('2d'), [elegida, setElegida] = useState(-1), [previa, setPrevia] = useState(-1)
  const fila = previa >= 0 ? previa : elegida
  const datos = useMemo(() => pop.map(x => {
    const ls = x.valores.map(p => Math.log2(p.v / x.med)).filter(Number.isFinite)
    const h = 0.17, dens = Array.from({ length: COLS }, (_, c) => { const xc = DESDE + ((c + 0.5) / COLS) * RANGO; return ls.reduce((a, l) => a + Math.exp(-((l - xc) ** 2) / (2 * h * h)), 0) })
    const max = Math.max(...dens, 1e-9)
    const cuenta = Array.from({ length: COLS }, (_, c) => ls.filter(l => colDe(l) === c).length)
    return { dens: dens.map(d => d / max), cuenta }
  }), [pop])
  const filas = useMemo(() => pop.map(x => x.op.nombre.length > 26 ? x.op.nombre.slice(0, 25).trimEnd() + '…' : x.op.nombre), [pop])
  const valores = useMemo(() => datos.map(d => d.dens), [datos])
  const tramo = (f: number, c: number) => { const x = pop[f]; return [x.med * 2 ** (DESDE + (c / COLS) * RANGO), x.med * 2 ** (DESDE + ((c + 1) / COLS) * RANGO)] }
  const tip = (f: number, c: number) => {
    const x = pop[f], [lo, hi] = tramo(f, c), k = datos[f].cuenta[c]
    return `${x.op.nombre} · ${numero(lo)}–${eur(redondo(hi))} · ${k ? `${k} de ${x.n} ${x.n === 1 ? 'precio' : 'precios'}` : 'nadie en este tramo'}`
  }
  const sel = elegida >= 0 ? pop[elegida] : null
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[24px] font-semibold sm:text-[30px]">Lo que se suele pagar</h2>
          <p className="mt-1 text-[14.5px] text-[#6b6455]">Cada fila es un trabajo. Cuanto más alto y más naranja, más gente ha pagado ese precio.</p>
        </div>
        <div role="group" aria-label="Cómo verlo" className="relative inline-grid grid-cols-2 rounded-full bg-white p-1 ring-1 ring-[#e3d6c0]">
          <span aria-hidden className="absolute bottom-1 left-1 top-1 w-[calc(50%-4px)] rounded-full bg-azul transition-transform duration-500 ease-[cubic-bezier(.65,0,.35,1)]" style={{ transform: vista === '3d' ? 'translateX(100%)' : 'none' }} />
          {([['2d', 'Plano', Grid2X2], ['3d', 'En 3D', Box]] as const).map(([k, t, I]) => (
            <button key={k} type="button" aria-pressed={vista === k} onClick={() => setVista(k)} className={cn('relative z-10 inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-[13.5px] font-medium transition-colors duration-500', vista === k ? 'text-white' : 'text-[#6b6455] hover:text-azul')}><I className="h-4 w-4" />{t}</button>))}
        </div>
      </div>
      <div className="mt-6 rounded-[26px] bg-white p-4 ring-1 ring-[#EADFCF] sm:p-6">
        <SkylinePrecios filas={filas} valores={valores} columnas={COLUMNAS_HABITUAL} tip={tip} paleta={PALETA_HABITUAL} vista={vista} fila={fila} alto3d={0.85}
          etiqueta="Lo que se suele pagar" onEncima={setPrevia} onCasilla={f => abrir(pop[f].op)} />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0E8DC] pt-4 text-[12.5px] text-[#8a7f6e]">
          <span>{vista === '3d' ? 'Arrastra para girarlo · toca una casilla para ver el tramo' : 'Pasa por una casilla para ver el tramo · toca para comprobar el tuyo'}</span>
          <span className="inline-flex items-center gap-1.5">Pocos precios{PALETA_HABITUAL.light.map(c => <i key={c} className="h-[11px] w-[11px] rounded-[3px]" style={{ background: c }} />)}Muchos</span>
        </div>
        <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
          {pop.map((x, i) => { const I = ICONOS_SECTOR[x.op.sector]; return (
            <button key={x.op.sector + x.op.k} type="button" aria-pressed={elegida === i} onMouseEnter={() => setPrevia(i)} onMouseLeave={() => setPrevia(-1)} onClick={() => { setPrevia(-1); setElegida(f => f === i ? -1 : i) }}
              className={cn('inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-[13.5px] font-medium ring-1 transition-colors', elegida === i ? 'bg-azul text-white ring-azul' : previa === i ? 'bg-[#F6F0E6] ring-[#c9b897]' : 'bg-[#FBF7F0] ring-[#EADFCF] hover:ring-[#d9c9ad]')}>
              {I && <I className="h-3.5 w-3.5 opacity-70" />}{x.op.nombre}</button>) })}
        </div>
        <div className="mt-4 grid min-h-[76px] items-center gap-3 rounded-[18px] bg-[#FBF7F0] px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:px-5">
          {sel ? <>
            <div className="min-w-0">
              <p className="text-[12.5px] text-[#8a7f6e]">{nombreSector(sel.op.sector)} · {sel.op.nombre}</p>
              <p className="mt-0.5 text-[15px]"><span className="text-[26px] leading-none text-[#B4552A] dark:text-melocoton" style={LED_FUENTE}>{eur(redondo(sel.med))}</span><span className="ml-2 text-[#5f594d]">lo habitual · {redondo(sel.p25) === redondo(sel.p75) ? `casi todos pagan ${eur(redondo(sel.med))}` : `la mitad paga entre ${numero(sel.p25)} y ${eur(redondo(sel.p75))}`} · {sel.n} precios</span></p>
            </div>
            <div className="flex items-center gap-2 justify-self-start">
              <button type="button" onClick={() => abrir(sel.op)} className="pildora h-11 gap-2 bg-azul px-5 text-[14.5px] text-white hover:bg-noche">Comprobar el mío<ArrowRight className="h-4 w-4" /></button>
              <button type="button" onClick={() => setElegida(-1)} className="h-11 rounded-full px-3 text-[13.5px] font-medium text-[#6b6455] hover:text-azul">Ver todos</button>
            </div>
          </> : <p className="text-[14px] text-[#6b6455]">Toca un trabajo para fijarlo: verás lo habitual, lo que paga la mitad de la gente y podrás comprobar tu precio.</p>}
        </div>
      </div>
    </>
  )
}

function SubirAqui() {
  const [arr, setArr] = useState(false), [error, setError] = useState('')
  // Una o varias (hasta MAX_LOTE): las que no valen se saltan y se avisa en la página de subir
  const elegir = (fs: FileList | File[] | null | undefined) => {
    const xs = [...(fs ?? [])]
    if (!xs.length) return
    const buenas = xs.filter(f => !validarFichero(f))
    if (!buenas.length) { setError(validarFichero(xs[0])); return }
    facturaPendiente.f = buenas[0]; facturaPendiente.resto = buenas.slice(1, MAX_LOTE); facturaPendiente.descartadas = xs.length - buenas.length; ir('subir')
  }
  return (
    <div className="esc">
      <div
        onDragOver={e => { e.preventDefault(); setArr(true) }} onDragLeave={() => setArr(false)}
        onDrop={e => { e.preventDefault(); setArr(false); elegir(e.dataTransfer.files) }}
        data-forma="" className={cn('pp-zona group relative flex flex-col items-center rounded-[22px] px-5 py-10 text-center transition-colors duration-300 sm:py-12', arr ? 'bg-[#F4E9D8]' : 'bg-[#FBF7F0] hover:bg-[#F8F1E6]')}>
        {/* Borde discontinuo que «camina» al pasar por encima o al arrastrar */}
        <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"><rect x="0" y="0" width="100%" height="100%" rx="22" fill="none" stroke={arr ? '#1F2A48' : '#D9C9AE'} strokeWidth="2" strokeDasharray="8 7" className={cn('transition-[stroke] duration-300 group-hover:stroke-[#C9B48F]', arr ? '[animation:pp-hormigas_.6s_linear_infinite]' : 'group-hover:[animation:pp-hormigas_1.4s_linear_infinite]')} /></svg>
        <span data-forma-icono="" className={cn('relative grid h-16 w-16 place-items-center rounded-[20px] bg-white text-azul shadow-[0_10px_24px_-12px_rgba(70,50,20,.45)] ring-1 ring-[#EADBC5] transition-transform duration-300 [animation:pp-flota_3.2s_ease-in-out_infinite] motion-reduce:animate-none', arr && 'scale-110')}>
          <FileUp className="h-7 w-7" /><span className="absolute -right-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-melocoton text-[12px] font-bold text-azul ring-2 ring-white">€</span>
        </span>
        <p className="relative mt-5 text-[21px] font-semibold tracking-tight text-azul sm:text-[24px]"><span className="sm:hidden">Sube tu factura o presupuesto</span><span className="hidden sm:inline">{arr ? 'Suéltala aquí' : 'Arrastra aquí tu factura o presupuesto'}</span></p>
        <p className="relative mt-1.5 text-[15px] text-[#6b6455]">PDF o foto, una o varias a la vez. En unos segundos te decimos línea a línea si es caro.</p>
        <div className="relative mt-6 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
          <label className="pildora h-[52px] cursor-pointer gap-2 rounded-[14px] bg-azul px-6 text-[16px] text-white hover:bg-noche focus-within:ring-2 focus-within:ring-azul focus-within:ring-offset-2">
            <FileUp className="h-5 w-5" />Elegir archivo
            <input type="file" multiple accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" onChange={e => elegir(e.target.files)} />
          </label>
          <label className="pildora h-[52px] cursor-pointer gap-2 rounded-[14px] bg-white px-6 text-[16px] text-azul ring-1 ring-[#D9C9AE] hover:ring-azul focus-within:ring-2 focus-within:ring-azul sm:hidden">
            <Camera className="h-5 w-5" />Hacer una foto
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={e => elegir(e.target.files)} />
          </label>
        </div>
      </div>
      {error && <p role="alert" className="mt-3 text-[14px] font-medium text-[#b9542b]">{error}</p>}
      <div className="mt-4 flex flex-col gap-2 px-1 text-[14px] text-[#6b6455] sm:flex-row sm:items-center sm:justify-between">
        <a href="mailto:hola@preciopagado.es?subject=Mi%20factura&body=Adjunto%20mi%20factura." className="inline-flex items-center gap-2 hover:text-azul"><Mail className="h-4 w-4 shrink-0" /><span>¿En el correo? Reenvíala a <b className="font-medium text-azul">hola@preciopagado.es</b></span></a>
        <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-[#2E8B64]" />Tu documento nunca se publica</span>
      </div>
    </div>
  )
}

// Pestaña de seguros: se cuenta con sus palabras cómo vive y lo que paga, y le lleva a /seguros con el plan ya hecho.
// Los ejemplos se escriben solos, letra a letra, para que se vea qué tipo de cosas contar.
const EJEMPLOS_SEG: [string, string][] = [
  ['Hipoteca y un hijo', 'Tengo 38 años, vivo con mi pareja y un hijo en un piso con hipoteca. Tenemos un coche de 2017 y un perro. Pago 480 € de hogar con el banco y 390 € de vida.'],
  ['De alquiler', 'Tengo 29 años, vivo de alquiler con mi pareja, sin coche. Viajamos fuera de Europa una vez al año y hacemos montaña.'],
  ['Autónomo', 'Soy autónomo, tengo 45 años, vivo solo en un piso pagado y tengo una moto. Pago 65 € al mes de seguro médico.'],
]
function SegurosAqui() {
  const [t, setT] = useState(''), [foco, setFoco] = useState(false), [escribiendo, setEscribiendo] = useState(false)
  const caja = useRef<HTMLTextAreaElement>(null), tic = useRef(0)
  useEffect(() => () => clearInterval(tic.current), [])
  const enviar = (x = t) => {
    if (x.trim().length < 8) { caja.current?.focus(); return }
    pendienteSeguros.texto = x.trim(); pendienteSeguros.directo = true; medir('seguros_texto'); ir('seguros')
  }
  // Escribe el ejemplo solo; si la persona toca la caja, para y le deja seguir
  const escribir = (x: string) => {
    clearInterval(tic.current)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setT(x); return }
    let n = 0; setEscribiendo(true); setT('')
    tic.current = window.setInterval(() => { n += 2; setT(x.slice(0, n)); if (n >= x.length) { clearInterval(tic.current); setEscribiendo(false) } }, 22)
  }
  return (
    <div className="esc p-1 sm:p-2">
      <form data-forma="" onSubmit={e => { e.preventDefault(); enviar() }} className={cn('relative rounded-[22px] bg-white ring-1 transition-shadow', foco ? 'ring-2 ring-azul shadow-[0_20px_50px_-28px_rgba(31,42,72,.55)]' : 'ring-[#e4d9c7]')}>
        <label className="flex items-start gap-3 rounded-[16px] px-3 pb-1 pt-3 sm:px-4">
          <ShieldCheck data-forma-icono="" className="mt-[22px] h-5 w-5 shrink-0 text-[#8a7f6e]" />
          <span className="min-w-0 flex-1 text-left">
            <span className="block text-[12px] font-semibold text-[#8a7f6e]">Cuéntanos cómo vives y lo que pagas</span>
            <textarea ref={caja} rows={3} value={t} onChange={e => { clearInterval(tic.current); setEscribiendo(false); setT(e.target.value.slice(0, 700)) }}
              onFocus={() => setFoco(true)} onBlur={() => setFoco(false)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar() } }}
              placeholder="Edad, casa, hijos, coche, trabajo… y lo que pagas de cada seguro" className="mt-1 w-full resize-none bg-transparent text-[17px] leading-relaxed outline-none placeholder:text-[#b3a893] sm:text-[18px]" />
          </span>
        </label>
        <div className="flex flex-col gap-2 border-t border-[#f0e8dc] p-1.5 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-2 px-3 text-[13px] text-[#8a7f6e]"><Check className="h-4 w-4 text-[#2E8B64]" />Sin nombre ni DNI. No vendemos seguros.</span>
          <button type="submit" className={cn('pildora h-[52px] gap-2 rounded-[16px] bg-azul px-6 text-[16px] text-white transition-transform hover:bg-noche', t.trim().length >= 8 && !escribiendo && 'animate-[latido-boton_2.4s_ease-in-out_infinite]')}>Ver mis seguros<ArrowRight className="h-4 w-4" /></button>
        </div>
      </form>
      <div className="mt-3 flex flex-wrap items-center gap-2 px-1 text-left">
        <span className="text-[13px] text-[#8a7f6e]">Prueba:</span>
        {EJEMPLOS_SEG.map(([k, x]) => <button key={k} type="button" onClick={() => escribir(x)} className="h-9 rounded-full bg-white px-3.5 text-[13.5px] font-medium ring-1 ring-[#E6DCCB] transition-colors hover:ring-azul/40">{k}</button>)}
      </div>
    </div>
  )
}

export function Inicio() {
  const [modo, setModo] = useState<Modo>('subir')
  useEffect(() => { const f = () => setModo('comprobar'); addEventListener('pp-comprobar', f); addEventListener('pp-abrir', f); return () => { removeEventListener('pp-comprobar', f); removeEventListener('pp-abrir', f) } }, [])
  const tot = totales()
  const pop = useMemo(populares, [])
  const brecha = useMemo(() => brechas()[0], [])
  return (
    <main className="portada text-azul">
      {/* Arriba: lo que se viene a hacer. Fondo blanco liso: el protagonista es el panel */}
      <section className="relative z-20 bg-white px-4 pb-14 pt-10 sm:px-8 sm:pb-20 sm:pt-16">
        <div className="relative mx-auto max-w-[920px] text-center">
          <h1 className="titular mx-auto max-w-[13ch] text-[48px] text-azul sm:text-[88px]">
            ¿Cuánto cuesta de verdad?
          </h1>
          <p key={modo} className="mx-auto mt-6 min-h-[3.3em] max-w-[36rem] animate-[subtitulo_.7s_cubic-bezier(.22,1,.36,1)_both] text-[17.5px] [text-wrap:balance] leading-relaxed text-[#5B6172] sm:text-[20px]">{SUBTITULO[modo]}</p>
        </div>

        <div className="relative mx-auto mt-10 max-w-[880px] sm:mt-12">
          <PanelAcciones vista={modo} cambiar={setModo}
            subir={<SubirAqui />}
            buscar={<div className="esc p-1 sm:p-2"><Comprobador grande />
              <a href={url('comparar-presupuestos')} onClick={e => { e.preventDefault(); ir('comparar-presupuestos') }} className="group mt-4 flex items-center gap-3 rounded-[16px] bg-suave px-4 py-3 text-[14.5px] ring-1 ring-[#eadfce] transition-colors hover:bg-[#f3ebde]">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white ring-1 ring-[#eadfce]"><Scale className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1"><b className="font-semibold">¿Te han dado varios presupuestos?</b> <span className="text-[#6b6455]">Compáralos lado a lado.</span></span>
                <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </a></div>}
            seguros={<SegurosAqui />} />
        </div>

        {/* Con qué contrastamos: cinta lenta de fuentes, como los logos de clientes en las webs de producto */}
        <div className="relative mx-auto mt-14 max-w-[960px]">
          <p className="text-center text-[13px] text-[#8A90A0]">{numero(tot.precios)} precios contrastados con facturas reales y con</p>
          <div className="cinta-cont mt-4 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_15%,#000_85%,transparent)]">
            <div className="flex w-max animate-[cinta_70s_linear_infinite] gap-12 pr-12">
              {[0, 1].map(r => <Fragment key={r}>{['OCU', 'RACE', 'DGT', 'Tarifas oficiales de Apple', 'Bosch y Siemens', 'Colegios profesionales', 'Reclamaciones públicas', 'Universidades', 'Arancel notarial'].map(x => <span key={x + r} className="whitespace-nowrap text-[17px] font-semibold tracking-tight text-[#B7BCC7]">{x}</span>)}</Fragment>)}
            </div>
          </div>
        </div>
      </section>

      {/* Lo que te devolvemos, en tarjetas: la factura de ejemplo comparándose y tres razones para fiarse */}
      <section className="bloque crema px-4 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-[1120px]">
          <div className="max-w-2xl">
            <p className="text-[14px] font-medium text-[#B4552A]">Qué te devolvemos</p>
            <h2 className="titular mt-3 text-[36px] text-azul sm:text-[54px]">Cada línea de tu factura, frente a lo que paga la gente</h2>
          </div>
          <div className="mt-12 grid gap-4 lg:grid-cols-6 lg:grid-rows-[auto_auto]">
            <div className="overflow-hidden rounded-[28px] bg-white p-6 ring-1 ring-[#EADFCF] sm:p-8 lg:col-span-3 lg:row-span-2">
              <p className="text-[19px] font-semibold text-azul">Un veredicto por línea</p>
              <p className="mt-1.5 max-w-sm text-[15px] text-[#5B6172]">Buen precio, lo habitual o caro, cuánto te desvías en euros y qué hacer.</p>
              <DemoFactura className="mt-7" />
            </div>
            <div className="flex flex-col justify-between rounded-[28px] bg-azul p-6 text-white sm:p-8 lg:col-span-3">
              <p className="text-[15px] text-white/70">Por el mismo trabajo</p>
              <div className="mt-6">
                <p className="titular text-[64px] text-melocoton sm:text-[84px]">×{(brecha?.veces ?? 6).toFixed(1).replace('.', ',')}</p>
                <p className="mt-2 max-w-sm text-[16px] leading-snug text-white/85">Es lo que va de pagar poco a pagar mucho {brecha ? `por «${brecha.nombre.toLowerCase()}»` : 'por el mismo trabajo'}. Sin comparar, no sabes en qué lado estás.</p>
              </div>
            </div>
            <div className="flex flex-col justify-center rounded-[28px] bg-white p-6 ring-1 ring-[#EADFCF] sm:p-8 lg:col-span-3">
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <span className="grid h-11 w-11 place-items-center rounded-[14px] bg-[#FBF1E4] text-[#9A4F1C]"><EyeOff className="h-5 w-5" /></span>
                  <p className="mt-4 text-[17px] font-semibold text-azul">Tu factura, tapada</p>
                  <p className="mt-1 text-[14.5px] leading-relaxed text-[#5B6172]">Solo publicamos trabajos, importes, zona aproximada y mes. Nunca tu nombre ni el del negocio.</p>
                </div>
                <div>
                  <span className="grid h-11 w-11 place-items-center rounded-[14px] bg-[#E8F2EC] text-[#1F6B48]"><Mail className="h-5 w-5" /></span>
                  <p className="mt-4 text-[17px] font-semibold text-azul">También por email</p>
                  <p className="mt-1 text-[14.5px] leading-relaxed text-[#5B6172]">Reenvíala a hola@preciopagado.es y te contestamos con la comparación.</p>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-10 flex justify-center">
            <button type="button" onClick={() => { scrollTo({ top: 0, behavior: 'smooth' }); setModo('subir') }} className="pildora h-[52px] gap-2 rounded-[14px] bg-azul px-7 text-[16px] text-white hover:bg-noche"><Sparkles className="h-[18px] w-[18px]" />Probar con mi factura</button>
          </div>
        </div>
      </section>

      {/* Calculadoras: banda oscura, cada una como un tique con una cifra de verdad */}
      <SeccionCalculadoras />

      {/* Atajo por sector */}
      <section id="sectores" className="bloque blanco scroll-mt-20 px-4 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-[1040px]">
          <IndiceSectores />
        </div>
      </section>


      {/* Lo habitual en los trabajos más buscados, todos a la vez: mapa de calor que se levanta en 3D */}
      <section className="bloque crema px-4 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-[1040px]">
          <SeccionHabitual pop={pop} abrir={op => { scrollTo({ top: 0, behavior: 'smooth' }); setModo('comprobar'); abrirResultado(op) }} />
        </div>
      </section>

      {/* Mapa de precios por zonas */}
      <SeccionZonas />
      {/* Tercera función: tus seguros según tu vida */}
      <SeccionSeguros />

      <div className="bloque blanco"><Ultimos alSubir={() => { scrollTo({ top: 0, behavior: 'smooth' }); setModo('subir') }} /></div>
      <div className="bloque crema pt-16 sm:pt-24"><SeccionComoFunciona /></div>
      {/* Dos atajos: qué hacemos con tu factura y lo que viene (o las comisiones del banco) */}
      <section className="bloque blanco px-4 py-16 sm:px-8 sm:py-24 [contain-intrinsic-size:auto_900px] [content-visibility:auto]">
        <div className="mx-auto grid max-w-[1040px] gap-4 md:grid-cols-2">
          <div className="flex flex-col overflow-hidden rounded-[28px] bg-white p-6 ring-1 ring-[#e3d6c0] sm:p-8">
            <h2 className="display text-[30px] leading-[1.02] sm:text-[38px]">Tu factura, tapada</h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-[#5f594d]">Desliza para ver qué guardamos de una factura. Solo los trabajos, los importes, la zona aproximada y el mes. Tu nombre, tu DNI, la matrícula y el negocio, no.</p>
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
          </button> : <AvanceComparar />}
        </div>
      </section>
      <div className="bloque crema pb-16 pt-2 sm:pb-24"><AvanceIndice /></div>
      {/* La app del móvil: compartir presupuestos desde WhatsApp */}
      <div className="bloque blanco pt-16 sm:pt-24"><SeccionApp /></div>
      <div className="bloque crema"><SeccionPreguntas /></div>
    </main>
  )
}

// Precios cerca de ti: lleva al mapa con tu municipio ya buscado
function SeccionZonas() {
  const [q, setQ] = useState('')
  // El trabajo que enseña el mapa en ese momento (van pasando los que tienen más zonas con datos)
  const [t, setT] = useState<{ sector: string; k: string } | null>(null)
  const ver = (m: string) => { try { if (m.trim()) sessionStorage.setItem('pp-mapa-municipio', m.trim()) } catch { /* sin almacenamiento */ } ir(t ? `mapa/${t.sector}/${t.k}` : 'mapa') }
  return (
    <section className="bloque blanco px-4 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto grid max-w-[1120px] items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div>
          <h2 className="titular text-[36px] text-azul sm:text-[54px]">¿Cuánto se paga cerca de ti?</h2>
          <p className="mt-4 max-w-md text-[17px] leading-relaxed text-[#5f594d]">Mira lo normal en tu zona y compáralo con el resto de España. Cada zona junta precios de al menos {MINIMO} negocios: sabes dónde se paga menos sin que nadie quede señalado.</p>
          <form onSubmit={e => { e.preventDefault(); ver(q) }} className="mt-7 flex max-w-md items-center gap-2 rounded-[18px] bg-[#FBF7F0] p-2 ring-1 ring-[#EADFCF] focus-within:ring-azul/40">
            <label className="min-w-0 flex-1 px-3"><span className="sr-only">Tu municipio</span><input value={q} onChange={e => setQ(e.target.value)} placeholder="Tu municipio: Algete, Getafe…" className="h-11 w-full bg-transparent text-[16px] outline-none placeholder:text-[#a79c89]" /></label>
            <button className="pildora h-11 shrink-0 rounded-[12px] bg-azul px-5 text-[15px] text-white hover:bg-noche">Ver mi zona</button>
          </form>
          <button type="button" onClick={() => ver('')} className="mt-4 text-[14.5px] font-medium text-azul underline decoration-azul/30 underline-offset-4">Abrir el mapa de precios</button>
        </div>
        <div className="relative rounded-[28px] bg-[#FCF9F4] p-5 ring-1 ring-[#EADFCF] sm:p-6">
          <MapaPortada alElegir={setT} />
        </div>
      </div>
    </section>
  )
}

// Tus seguros, según tu vida: el plan de un ejemplo calculado con los mismos datos que la página
const EJEMPLO_SEG = planSeguros({ ...PERFIL_SEG, edad: 38, convive: 'familia', hijos: 1, vivienda: 'hipoteca', deuda: 140000, ingresos: 2000, coche: 'medio', perro: 'si', privada: 'aveces', viajes: 'europa' },
  [{ id: 'a', k: 'hogar', prima: 480, donde: 'banco' }, { id: 'b', k: 'vida', prima: 390, donde: 'banco' }, { id: 'c', k: 'perro_rc', prima: 45, donde: 'aseguradora' }])
function SeccionSeguros() {
  const [t, setT] = useState('')
  const ver = (x: string) => { if (x.trim().length >= 8) pendienteSeguros.texto = x.trim(); ir('seguros') }
  const filas = EJEMPLO_SEG.items.filter(i => i.nivel !== 'no').slice(0, 5)
  return (
    <section className="bloque crema px-4 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto grid max-w-[1120px] items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div>
          <h2 className="titular text-[36px] text-azul sm:text-[54px]">Tus seguros, según tu vida</h2>
          <p className="mt-4 max-w-md text-[17px] leading-relaxed text-[#5f594d]">Cuéntanos cómo vives y lo que pagas. Te decimos qué seguros te exige la ley, cuáles te protegen de verdad, cuáles te sobran y dónde estás pagando de más.</p>
          <form onSubmit={e => { e.preventDefault(); ver(t) }} className="mt-7 max-w-md rounded-[18px] bg-white p-2 ring-1 ring-[#EADFCF] focus-within:ring-azul/40">
            <label className="block px-3 pt-2"><span className="sr-only">Cómo vives</span><textarea rows={2} value={t} onChange={e => setT(e.target.value.slice(0, 600))} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ver(t) } }} placeholder="Tengo 38 años, hipoteca, un hijo y un coche de 2017…" className="w-full resize-none bg-transparent text-[16px] leading-relaxed outline-none placeholder:text-[#a79c89]" /></label>
            <div className="flex items-center justify-between gap-2 px-1 pb-1"><button type="button" onClick={() => ir('seguros')} className="px-2 text-[14px] font-medium text-azul underline decoration-azul/30 underline-offset-4">Prefiero responder paso a paso</button><button className="pildora h-11 shrink-0 rounded-[12px] bg-azul px-5 text-[15px] text-white hover:bg-noche">Ver mis seguros</button></div>
          </form>
          <p className="mt-4 text-[13px] text-[#8a7f6e]">No vendemos seguros ni cobramos de ninguna compañía.</p>
        </div>
        <button type="button" onClick={() => ir('seguros')} aria-label="Ver cómo funciona Tus seguros" className="group rounded-[28px] bg-white p-5 text-left ring-1 ring-[#EADFCF] transition-shadow hover:shadow-[0_30px_70px_-40px_rgba(31,42,72,.5)] sm:p-6">
          <div className="flex items-center justify-between gap-3"><span className="text-[14px] font-medium text-azul">Ejemplo: pareja con un hijo, hipoteca, coche y perro</span><span className="text-[13px] text-[#8a7f6e] group-hover:text-azul">Hacer el mío →</span></div>
          <ul className="mt-4 divide-y divide-[#F0E8DC]">
            {filas.map(i => <li key={i.k} className="flex items-center justify-between gap-3 py-3">
              <span className="min-w-0"><span className="block text-[15px] font-medium text-azul">{TIPOS_SEG[i.k].nombre}</span><span className={cn('mt-1 inline-block rounded-full px-2 py-0.5 text-[11.5px] font-semibold', NIVELES_SEG[i.nivel].c)}>{NIVELES_SEG[i.nivel].t}</span></span>
              <span className="shrink-0 text-right text-[13px] text-[#6b6455]">{i.tuyo?.prima ? <><b className="block text-[15px] text-azul">{eur(i.tuyo.prima)}</b>{i.veredicto === 'caro' ? <span className="text-[#B4552A]">caro para su perfil</span> : i.nivel === 'sobra' ? <span className="text-[#B4552A]">se repite</span> : 'en lo normal'}</> : i.rango ? <><span className="block">lo normal</span><b className="text-[14px] text-azul">{i.rango.lo}–{i.rango.hi} €</b></> : null}</span>
            </li>)}
          </ul>
          {EJEMPLO_SEG.ahorro[1] > 0 && <p className="mt-3 rounded-[14px] bg-[#EEF5EF] px-4 py-3 text-[14px] text-[#1F4F36]">Podría pagar entre <b>{eur(EJEMPLO_SEG.ahorro[0])}</b> y <b>{eur(EJEMPLO_SEG.ahorro[1])}</b> menos al año.</p>}
        </button>
      </div>
    </section>
  )
}
