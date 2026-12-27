// «Tus seguros, según tu vida»: la persona cuenta cómo vive y lo que ya paga, y le decimos qué seguros le exige la ley,
// cuáles le protegen de verdad, cuáles le sobran o se repiten y dónde está pagando de más. Cada dato con su fuente.
// Información general: no vendemos seguros, no cobramos comisiones y nunca recomendamos una compañía concreta.
import { useColor } from '@/lib/tema'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Car, Bike, Zap, Home, KeyRound, Sun, Building2, FileWarning, HeartHandshake, Bandage, Stethoscope, Smile, Flower2, Dog, PawPrint, Plane, Briefcase, Scale, Smartphone, CreditCard, Upload, Trash2, Plus, ChevronDown, ShieldCheck, Printer, RotateCcw, MessageCircleQuestion, ArrowRight, ArrowLeft, Check, ExternalLink, CircleAlert, PiggyBank, Sparkles, Info, ChevronRight, FileText } from 'lucide-react'
import { plan as calcular, preguntasPara, leerTexto, TIPOS, FUENTES_SEG, NIVELES, ORDEN_NIVEL, DONDE, MODALIDADES, PERFIL_VACIO, ACTUALIZADO, ofertasDe, NOTA_OFERTAS, COMPANIAS, normCompania, type Perfil, type Contratado, type Tipo, type Item, type Nivel, type Donde, type Plan } from '@/lib/planSeguros'
import { pendienteSeguros } from '@/lib/asesorSeguros'
import { entenderPerfil, leerRecibo, consejoSeguros, aportarSeguros, leerEstadSeguros, type Consejo, type EstadSeguros } from '@/lib/firebase'
import { PROVINCIAS } from '@/lib/geo'
import { CalculadoraRenovacion } from './Renovacion'
import { medir } from '@/lib/medir'
import { ir, url } from '@/lib/ruta'
import { cn } from '@/lib/utils'
import { Cuenta, Pensando, Esqueleto, Aparece, Panel } from './Animados'
import { darAcceso } from '@/lib/acceso'

const ICONO: Record<Tipo, typeof Car> = { coche: Car, moto: Bike, patinete: Zap, hogar: Home, inquilino: KeyRound, segunda_vivienda: Sun, hogar_alquilado: Building2, impago_alquiler: FileWarning, vida: HeartHandshake, accidentes: Bandage, salud: Stethoscope, dental: Smile, decesos: Flower2, perro_rc: Dog, mascota_salud: PawPrint, viaje: Plane, baja_autonomo: Briefcase, rc_profesional: Scale, movil: Smartphone, proteccion_pagos: CreditCard }
const n0 = (x: number) => Math.round(x).toLocaleString('es-ES')
const eur = (x: number) => `${n0(x)} €`
const rangoTxt = (a: number, b: number) => a === b ? eur(a) : `${n0(a)}–${eur(b)}`
const nuevoId = () => Math.random().toString(36).slice(2, 9)
const GUARDADO = 'pp-seguros-v2'
const EJEMPLOS: [string, string][] = [
  ['Hipoteca, hijo y coche', 'Tengo 38 años, vivo con mi pareja y un hijo en un piso con hipoteca (nos quedan 140.000 €). Tenemos un coche de 2017 y un perro. Pagamos 480 € de hogar con el banco y el seguro de vida de la hipoteca, 390 € al año.'],
  ['Alquiler y viajes', 'Tengo 29 años, vivo de alquiler en Madrid con mi pareja, sin coche. Viajamos fuera de Europa una vez al año y vamos a la montaña.'],
  ['Autónomo con moto', 'Soy autónomo, tengo 45 años, vivo solo en un piso pagado, tengo una moto y mis padres son mayores. Pago 65 € al mes de seguro médico.'],
]

type Estado = { perfil: Perfil; contratados: Contratado[]; paso: number; visto: boolean; aportar?: boolean; aportado?: string }
const leer = (): Estado | null => { try { const x = JSON.parse(localStorage.getItem(GUARDADO) || 'null'); return x && x.perfil ? { ...x, perfil: { ...PERFIL_VACIO, ...x.perfil } } : null } catch { return null } }

export function TusSeguros() {
  const previo = useMemo(leer, [])
  const [perfil, setPerfil] = useState<Perfil>(previo?.perfil ?? PERFIL_VACIO)
  const [contratados, setContratados] = useState<Contratado[]>(previo?.contratados ?? [])
  const [paso, setPaso] = useState(previo?.paso ?? 0)
  const [visto, setVisto] = useState(previo?.visto ?? false)
  const [modo, setModo] = useState<'pasos' | 'texto'>('pasos')
  const [editando, setEditando] = useState(false)
  const [aportar, setAportar] = useState(previo?.aportar ?? false)
  const [aportado, setAportado] = useState(previo?.aportado ?? '') // huella de lo último aportado, para no mandarlo dos veces
  const [est, setEst] = useState<EstadSeguros | null>(null)
  useEffect(() => { void leerEstadSeguros().then(setEst) }, [])
  const [aviso, setAviso] = useState('')
  const [consejo, setConsejo] = useState<Consejo | null>(null)
  const [pensando, setPensando] = useState(false)
  const resultado = useRef<HTMLDivElement>(null), formulario = useRef<HTMLElement>(null)
  const pon = (x: Partial<Perfil>) => setPerfil(p => ({ ...p, ...x }))
  const pl = useMemo(() => calcular(perfil, contratados), [perfil, contratados])

  useEffect(() => { try { localStorage.setItem(GUARDADO, JSON.stringify({ perfil, contratados, paso, visto, aportar, aportado })) } catch { /* sin almacenamiento */ } }, [perfil, contratados, paso, visto, aportar, aportado])
  // Viene del enlace «¿Te han subido el seguro?» o del buscador con una subida
  useEffect(() => { if (pendienteSeguros.renovacion || location.hash === '#renovacion') setTimeout(() => document.getElementById('renovacion')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120) }, [])
  // Viene de la portada o del buscador con un texto ya escrito
  // Desde la portada va directo al plan: se ve cómo leemos lo que ha escrito y aparece su plan
  const [lectura, setLectura] = useState<{ texto: string; piezas: string[] | null } | null>(null)
  useEffect(() => {
    const t = pendienteSeguros.texto, directo = pendienteSeguros.directo; if (!t) return
    pendienteSeguros.texto = ''; pendienteSeguros.directo = false
    if (!directo) { setModo('texto'); void entender(t); return }
    setLectura({ texto: t, piezas: null })
    const t0 = performance.now()
    void entender(t).then(async r => {
      const piezas = describir(r.perfil, r.contratados)
      setLectura({ texto: t, piezas })
      await new Promise(ok => setTimeout(ok, Math.max(0, 1700 - (performance.now() - t0)) + piezas.length * 170 + 1100))
      setLectura(null); setAviso('Lo hemos rellenado con lo que nos has contado. Si algo no está bien, cámbialo en «Cambiar respuestas».')
      void verPlan(r.perfil, r.contratados)
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Devuelve el perfil y lo que paga ya entendidos (primero sin IA, al momento; luego la IA lo afina)
  async function entender(t: string): Promise<{ perfil: Perfil; contratados: Contratado[] }> {
    const local = leerTexto(t)
    let p: Perfil = { ...PERFIL_VACIO, ...local.perfil }, ct: Contratado[] = local.contratados.map(c => ({ ...c, id: nuevoId() }))
    setPerfil(p); setAviso('Leyendo lo que nos cuentas…'); setModo('pasos'); setPaso(0); setVisto(false)
    if (ct.length) setContratados(ct)
    medir('seguros_texto')
    const ia = await entenderPerfil(t)
    if (ia) {
      p = { ...PERFIL_VACIO, ...local.perfil, ...Object.fromEntries(Object.entries(ia.perfil).filter(([, v]) => v !== '' && v !== null && v !== undefined)) }
      setPerfil(p)
      if (ia.contratados.length) { ct = ia.contratados.map(c => ({ id: nuevoId(), k: (c.k in TIPOS ? c.k : 'otro') as Contratado['k'], prima: c.prima, donde: (c.donde in DONDE ? c.donde : 'nose') as Donde })); setContratados(ct) }
    }
    setAviso('Lo hemos rellenado con lo que nos has contado. Revisa cada paso y corrige lo que no esté bien.')
    return { perfil: p, contratados: ct }
  }
  async function verPlan(p: Perfil = perfil, ct: Contratado[] = contratados) {
    setVisto(true); setEditando(false); setConsejo(null); medir('seguros_plan')
    setTimeout(() => resultado.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120)
    if (aportar) void enviarAporte()
    setPensando(true)
    const c = await consejoSeguros(datosIA(p, calcular(p, ct)))
    setConsejo(c); setPensando(false)
  }
  const huella = JSON.stringify(contratados.filter(c => c.prima).map(c => [c.k, c.prima, c.compania ?? '', c.modalidad ?? '']))
  async function enviarAporte(): Promise<string> {
    const items = contratados.filter(c => c.prima && c.k !== 'otro')
    if (!items.length) return 'Añade al menos un seguro con lo que pagas.'
    if (aportado === huella) return 'Ya los habías sumado. ¡Gracias!'
    try {
      const r = await aportarSeguros({ perfil, provincia: perfil.provincia, items: items.map(c => ({ k: c.k, prima: c.prima, donde: c.donde, modalidad: c.modalidad, capital: c.capital, personas: c.personas ?? (c.k === 'salud' || c.k === 'dental' ? calcular(perfil, []).personas : null), compania: c.compania, renovacion: c.renovacion, firma: c.firma })) })
      setAportado(huella); medir('seguros_aporte', { n: r.guardados }); if (r.guardados) darAcceso('seguros')
      return r.guardados ? `Gracias: has sumado ${r.guardados === 1 ? 'un precio' : `${r.guardados} precios`}${r.publicados ? ` y ${r.publicados === 1 ? 'uno sale' : `${r.publicados} salen`} ya como precio pagado, porque viene de un recibo` : ''}.` : 'No hemos podido sumar estos importes: revisa que sean el precio de un año.'
    } catch (e) { return (e as Error).message }
  }
  const empezar = () => { setPerfil(PERFIL_VACIO); setContratados([]); setPaso(0); setVisto(false); setEditando(false); setConsejo(null); setAviso(''); scrollTo({ top: 0, behavior: 'smooth' }) }

  return (
    <main className="bg-white text-azul">
      <section className={cn('border-b border-[#EFE7DA] bg-[#FBF7F0] px-4 sm:px-8', (visto && !editando) || lectura ? 'pb-6 pt-6 sm:pb-8 sm:pt-8' : 'pb-12 pt-10 sm:pb-16 sm:pt-14')}>
        <div className="mx-auto max-w-[1080px]">
          <h1 className={cn('titular max-w-[16ch] transition-[font-size] duration-500', (visto && !editando) || lectura ? 'text-[30px] sm:text-[38px]' : 'text-[40px] sm:text-[60px]')}>Tus seguros, según tu vida</h1>
          <p className={cn('mt-4 max-w-[60ch] text-[17px] leading-relaxed text-[#5f594d] sm:text-[18px]', ((visto && !editando) || lectura) && 'hidden')}>Cuéntanos cómo vives y lo que ya pagas. Te decimos qué seguros te exige la ley, cuáles te protegen de verdad, cuáles te sobran y dónde estás pagando de más.</p>
          <ul className={cn('flex flex-wrap gap-x-6 gap-y-2 text-[14.5px] text-[#4a4538]', (visto && !editando) || lectura ? 'mt-3 text-[13px]' : 'mt-6')}>
            {['No vendemos seguros ni cobramos comisiones', 'Lo que ofrece cada compañía, con su fuente', 'Tus datos, solo si quieres sumarlos y sin nombre'].map(t => <li key={t} className="flex items-center gap-2"><Check className="h-4 w-4 text-[#2E8B64]" />{t}</li>)}
          </ul>
        </div>
      </section>

      {(!visto || editando) && <section ref={formulario} className="scroll-mt-16 px-4 py-10 sm:px-8 sm:py-14">
        <div className="mx-auto max-w-[1080px]">
          {!lectura && <div role="tablist" aria-label="Cómo quieres contarlo" className="inline-flex gap-1 rounded-full bg-[#F6F0E6] p-1">
            {([['pasos', 'Paso a paso'], ['texto', 'Con mis palabras']] as const).map(([k, t]) => <button key={k} role="tab" type="button" aria-selected={modo === k} onClick={() => setModo(k)} className={cn('h-10 rounded-full px-5 text-[14.5px] font-medium transition-colors', modo === k ? 'bg-white text-azul shadow-sm' : 'text-[#6b6455] hover:text-azul')}>{t}</button>)}
          </div>}
          {lectura ? <Lectura {...lectura} /> : modo === 'texto' ? <Texto alEntender={t => void entender(t)} /> : <Pasos perfil={perfil} pon={pon} paso={paso} setPaso={setPaso} contratados={contratados} setContratados={setContratados} alTerminar={() => void verPlan()} aviso={aviso} aportar={aportar} setAportar={setAportar} />}
        </div>
      </section>}

      {visto && <div ref={resultado} className="scroll-mt-16"><Resultado pl={pl} perfil={perfil} contratados={contratados} consejo={consejo} pensando={pensando} est={est} aporte={{ hecho: aportado === huella && !!huella, enviar: enviarAporte, hay: contratados.some(c => c.prima && c.k !== 'otro') }} alEmpezar={empezar} alEditar={() => { setPaso(4); setModo('pasos'); setEditando(true); setTimeout(() => formulario.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60) }} /></div>}

      <section className="border-t border-[#EFE7DA] px-4 py-12 sm:px-8">
        <div className="mx-auto max-w-[1080px]">
          <h2 className="text-[20px] font-semibold">Lo que paga la gente por cada seguro</h2>
          <p className="mt-1 text-[14.5px] text-[#6b6455]">Precios publicados y estudios del sector, cada uno con su fuente.</p>
          <div className="mt-4 flex flex-wrap gap-2">{([['coche', 'Coche'], ['moto', 'Moto'], ['hogar', 'Hogar'], ['inquilino', 'Inquilino'], ['salud', 'Salud'], ['dental', 'Dental'], ['vida', 'Vida'], ['decesos', 'Decesos'], ['perro_rc', 'Perro'], ['viaje', 'Viaje'], ['patinete', 'Patinete'], ['impago_alquiler', 'Impago de alquiler']] as const).map(([k, t]) => <a key={k} href={url(`seguros/${k}`)} onClick={e => { e.preventDefault(); ir(`seguros/${k}`) }} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#F6F0E6] px-4 text-[14px] font-medium hover:bg-[#EFE5D4]">{t}<ArrowRight className="h-3.5 w-3.5" /></a>)}</div>
        </div>
      </section>

      <section id="renovacion" className="scroll-mt-20 border-t border-[#EFE7DA] bg-[#FCF9F4] px-4 py-14 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-[1080px]">
          <h2 className="titular text-[30px] sm:text-[40px]">¿Te han subido el seguro al renovar?</h2>
          <p className="mt-3 max-w-[60ch] text-[16px] leading-relaxed text-[#5f594d]">Pon lo que pagabas y lo que te piden ahora: te decimos si la subida es normal y hasta cuándo puedes avisar para no renovar.</p>
          <div className="mt-6"><CalculadoraRenovacion inicial={pendienteSeguros.renovacion ?? undefined} /></div>
        </div>
      </section>

      <Metodo />
    </main>
  )
}

// Lo que mandamos a la IA: solo valores cerrados y números, nada de texto libre ni nombres
function datosIA(p: Perfil, pl: Plan, pregunta?: string) {
  return {
    perfil: p, pagas: pl.pagas, razonable: pl.razonable, ahorro: pl.ahorro, pregunta,
    items: pl.items.map(i => ({ k: i.k, nivel: i.nivel, rango: i.rango ? [i.rango.lo, i.rango.hi] : null, unidad: i.rango?.unidad ?? '', prima: i.tuyo?.prima ?? null, donde: i.tuyo?.donde ?? '', veredicto: i.veredicto ?? '', ahorro: i.ahorro, capital: i.capital ?? null })),
  }
}

// Lo que hemos entendido, en piezas cortas
function describir(p: Perfil, ct: Contratado[]) {
  const x: string[] = []
  if (p.edad) x.push(`${p.edad} años`)
  const con: Record<string, string> = { solo: 'Vives solo', pareja: 'En pareja', familia: `En pareja con ${p.hijos === 1 ? 'un hijo' : `${p.hijos} hijos`}`, monoparental: `Con ${p.hijos === 1 ? 'tu hijo' : `tus ${p.hijos} hijos`}`, padres: 'Con tus padres', compartido: 'Piso compartido' }
  if (p.convive) x.push(con[p.convive])
  const viv: Record<string, string> = { hipoteca: 'Con hipoteca', propia: 'Casa pagada', alquiler: 'De alquiler', familia: 'En casa de la familia' }
  if (p.vivienda) x.push(viv[p.vivienda])
  const tr: Record<string, string> = { autonomo: 'Autónomo', funcionario: 'Funcionario', asalariado: 'Por cuenta ajena', jubilado: 'Jubilado', estudiante: 'Estudiante', paro: 'En paro' }
  if (p.trabajo) x.push(tr[p.trabajo])
  const co: Record<string, string> = { nuevo: 'Coche de menos de 5 años', medio: 'Coche de 5 a 10 años', viejo: 'Coche de más de 10 años' }
  if (p.coche && p.coche !== 'no') x.push(co[p.coche])
  if (p.moto) x.push('Moto'); if (p.patinete) x.push('Patinete')
  if (p.perro !== 'no') x.push(p.perro === 'ppp' ? 'Perro potencialmente peligroso' : 'Perro'); if (p.gato) x.push('Gato')
  if (p.viajes === 'fuera') x.push('Viajes fuera de Europa'); else if (p.viajes === 'europa') x.push('Viajes por Europa')
  if (p.riesgo) x.push('Deportes de riesgo'); if (p.padresMayores) x.push('Padres mayores'); if (p.casero) x.push('Alquilas un piso')
  for (const c of ct) if (c.k !== 'otro') x.push(`${TIPOS[c.k].corto}${c.prima ? `: ${eur(c.prima)}` : ''}${c.donde === 'banco' ? ' con el banco' : ''}`)
  return x.length ? x : ['Lo básico de tu vida']
}
// Lectura desde la portada: el texto se va leyendo palabra a palabra, salen las piezas entendidas y se calcula el plan
const PASOS_LECTURA = ['Leyendo tu texto', 'Entendiendo cómo vives', 'Calculando tu plan']
function Lectura({ texto, piezas }: { texto: string; piezas: string[] | null }) {
  const partes = useMemo(() => texto.split(/(\s+)/), [texto]), total = partes.filter(p => !/^\s+$/.test(p)).length
  const [n, setN] = useState(0)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(total); return }
    const t = setInterval(() => setN(x => { if (x >= total) { clearInterval(t); return x } return x + 1 }), Math.max(22, Math.min(55, 1300 / total)))
    return () => clearInterval(t)
  }, [total])
  const leido = n >= total, paso = !leido ? 0 : !piezas ? 1 : 2
  let w = -1
  return (
    <div aria-live="polite" className="mt-6 overflow-hidden rounded-[26px] bg-white ring-1 ring-[#EADFCF]">
      <ol className="grid grid-cols-3 border-b border-[#F0E8DC]">
        {PASOS_LECTURA.map((t, i) => (
          <li key={t} className={cn('flex items-center gap-2 px-3 py-3 text-[12.5px] transition-colors duration-500 sm:px-5 sm:text-[13.5px]', i === paso ? 'font-semibold text-azul' : i < paso ? 'text-[#2E8B64]' : 'text-[#b3a893]')}>
            <span className={cn('relative grid h-6 w-6 shrink-0 place-items-center rounded-full transition-colors duration-500', i < paso ? 'bg-[#E3F2EA]' : i === paso ? 'bg-azul' : 'bg-[#F3ECE0]')}>
              {i < paso ? <Check key="ok" className="pp-anim h-3.5 w-3.5 animate-[paso-ok_.45s_cubic-bezier(.22,1,.36,1)_both]" /> : i === paso ? <span className="pp-anim h-2 w-2 animate-[respira_1.2s_ease-in-out_infinite] rounded-full bg-white" /> : <span className="text-[11px] font-semibold">{i + 1}</span>}
              {i === paso && <span className="pp-anim absolute inset-[-3px] animate-[orbita_1.6s_linear_infinite] rounded-full border-2 border-transparent border-t-melocoton" aria-hidden />}
            </span>
            <span className="truncate">{t}</span>
          </li>))}
      </ol>
      <div className="p-6 sm:p-8">
        <blockquote className="max-w-[70ch] text-[18px] leading-relaxed sm:text-[20px]">
          «{partes.map((p, i) => { if (/^\s+$/.test(p)) return p; w++; const ya = w < n, aqui = w === n; return <span key={i} className={cn('rounded-[4px] transition-colors duration-300', ya ? 'text-[#2c3550]' : 'text-[#cfc5b3]', aqui && 'bg-[#FBE9DC] text-azul')}>{p}</span> })}»
        </blockquote>
        <ul className="mt-6 flex min-h-[44px] flex-wrap gap-2">
          {!piezas && leido && [0, 1, 2, 3].map(i => <li key={i} className="pp-anim h-9 animate-[brillo_1.4s_linear_infinite] rounded-full bg-[linear-gradient(90deg,#F3ECE0_0%,#F3ECE0_35%,#FBF7F0_50%,#F3ECE0_65%,#F3ECE0_100%)] bg-[length:300%_100%]" style={{ width: [92, 140, 118, 160][i], animationDelay: `${i * 0.1}s` }} />)}
          {(piezas ?? []).map((t, i) => <li key={t} className="flex animate-[pieza_.5s_cubic-bezier(.22,1,.36,1)_both] items-center gap-1.5 rounded-full bg-[#F6F0E6] px-3.5 py-2 text-[14.5px] font-medium" style={{ animationDelay: `${i * 170}ms` }}><Check className="h-4 w-4 text-[#2E8B64]" />{t}</li>)}
        </ul>
        <div className="mt-6 h-1 overflow-hidden rounded-full bg-[#F3ECE0]"><div className="h-full rounded-full bg-azul transition-[width] duration-700 ease-out" style={{ width: `${paso === 0 ? (n / total) * 40 : paso === 1 ? 62 : 100}%` }} /></div>
        <p className="mt-2 text-[13px] text-[#8a7f6e]">{paso === 2 ? 'Preparando tu plan de seguros…' : paso === 1 ? 'Sacando lo importante de lo que nos cuentas…' : 'Leyendo…'}</p>
      </div>
    </div>
  )
}

// Un recibo que se escanea
const Escaneo = () => <span className="relative inline-grid h-5 w-4 shrink-0 place-items-center" aria-hidden><FileText className="h-5 w-4" /><span className="pp-anim absolute inset-x-[-2px] top-0 h-[2px] animate-[escaneo_1.2s_ease-in-out_infinite] rounded-full bg-melocoton shadow-[0_0_6px_1px_rgba(235,140,90,.6)]" /></span>

function Texto({ alEntender }: { alEntender: (t: string) => void }) {
  const [t, setT] = useState('')
  return (
    <div className="mt-6 rounded-[26px] bg-white p-5 ring-1 ring-[#EADFCF] sm:p-7">
      <label htmlFor="seg-texto" className="text-[15px] font-medium">Cuéntanos cómo vives y qué seguros pagas</label>
      <p className="mt-1 text-[14px] text-[#6b6455]">Edad, con quién vives, si tienes hipoteca o alquiler, coche, hijos, mascotas, trabajo… y lo que pagas de cada seguro.</p>
      <textarea id="seg-texto" rows={5} value={t} onChange={e => setT(e.target.value.slice(0, 900))} placeholder="Tengo 40 años, vivo con mi pareja y dos hijos en un piso con hipoteca. Pago 420 € de hogar con el banco…" className="mt-4 w-full resize-y rounded-[16px] bg-[#FCF9F4] p-4 text-[16px] leading-relaxed outline-none ring-1 ring-[#EADFCF] focus:ring-2 focus:ring-azul" />
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2"><span className="text-[13px] text-[#8a7f6e]">Prueba:</span>{EJEMPLOS.map(([k, x]) => <button key={k} type="button" onClick={() => setT(x)} className="h-8 rounded-full bg-[#F6F0E6] px-3 text-[13px] font-medium hover:bg-[#EFE5D4]">{k}</button>)}</div>
        <button type="button" disabled={t.trim().length < 10} onClick={() => alEntender(t)} className="pildora h-12 shrink-0 gap-2 bg-azul px-6 text-[15px] text-white hover:bg-noche disabled:opacity-40">Rellenar mis respuestas<ArrowRight className="h-4 w-4" /></button>
      </div>
      <p className="mt-3 text-[12.5px] text-[#8a7f6e]">No guardamos lo que escribes. No pongas tu nombre, tu DNI ni números de póliza.</p>
    </div>
  )
}

// ---------- Paso a paso ----------
const PASOS = ['Tu casa', 'Trabajo y familia', 'Lo que tienes', 'Salud y viajes', 'Lo que ya pagas']
function Pasos({ perfil: p, pon, paso, setPaso, contratados, setContratados, alTerminar, aviso, aportar, setAportar }: { perfil: Perfil; pon: (x: Partial<Perfil>) => void; paso: number; setPaso: (n: number) => void; contratados: Contratado[]; setContratados: (c: Contratado[]) => void; alTerminar: () => void; aviso: string; aportar: boolean; setAportar: (v: boolean) => void }) {
  const caja = useRef<HTMLDivElement>(null)
  const ir2 = (n: number) => { setPaso(n); if (caja.current && caja.current.getBoundingClientRect().top < 0) caja.current.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
  const conHijos = p.convive === 'familia' || p.convive === 'monoparental'
  return (
    <div ref={caja} className="mt-6 scroll-mt-20 overflow-hidden rounded-[26px] bg-white ring-1 ring-[#EADFCF]">
      <ol className="grid grid-cols-5 border-b border-[#F0E8DC]">
        {PASOS.map((t, i) => <li key={t}><button type="button" onClick={() => ir2(i)} aria-current={paso === i ? 'step' : undefined} className={cn('flex w-full flex-col items-start gap-1.5 px-3 py-3 text-left transition-colors sm:px-5 sm:py-4', paso === i ? 'bg-[#FBF7F0]' : 'hover:bg-[#FCFAF6]')}>
          <span className={cn('h-1 w-full rounded-full transition-colors duration-500', i <= paso ? 'bg-azul' : 'bg-[#EADFCF]')} />
          <span className={cn('hidden text-[13px] sm:block', paso === i ? 'font-semibold text-azul' : 'text-[#8a7f6e]')}>{t}</span>
        </button></li>)}
      </ol>
      <div className="p-5 sm:p-8">
        {aviso && <p className="mb-5 flex items-start gap-2 rounded-[14px] bg-[#EEF3EC] px-4 py-3 text-[14px] text-[#2f5a3a]">{/Leyendo/.test(aviso) ? <Pensando frases={['Leyendo lo que nos cuentas…', 'Entendiendo tu situación…', 'Rellenando cada paso…']} /> : <><Sparkles className="mt-0.5 h-4 w-4 shrink-0" />{aviso}</>}</p>}
        <p className="text-[13px] font-medium text-[#8a7f6e]">Paso {paso + 1} de {PASOS.length}</p>
        <h2 className="titular mt-1 text-[26px] sm:text-[32px]">{PASOS[paso]}</h2>
        <div className="mt-6 space-y-7">
          {paso === 0 && <>
            <Campo t="¿Cuántos años tienes?"><Numero v={p.edad} set={v => pon({ edad: v })} max={99} sufijo="años" ancho="w-28" /></Campo>
            <Campo t="¿Con quién vives?"><Opciones v={p.convive} set={v => pon({ convive: v, ...(v === 'familia' || v === 'monoparental' ? { hijos: p.hijos || 1 } : { hijos: 0 }) })} op={[['solo', 'Solo'], ['pareja', 'En pareja'], ['familia', 'Pareja e hijos'], ['monoparental', 'Solo con mis hijos'], ['padres', 'Con mis padres'], ['compartido', 'Piso compartido']]} /></Campo>
            {conHijos && <Campo t="¿Cuántos hijos viven contigo?"><Opciones v={String(p.hijos)} set={v => pon({ hijos: +v })} op={[['1', '1'], ['2', '2'], ['3', '3'], ['4', '4 o más']]} /></Campo>}
            <Campo t="Tu vivienda"><Opciones v={p.vivienda} set={v => pon({ vivienda: v })} op={[['hipoteca', 'Propia, con hipoteca'], ['propia', 'Propia, ya pagada'], ['alquiler', 'De alquiler'], ['familia', 'De mi familia']]} /></Campo>
            {p.vivienda === 'hipoteca' && <Campo t="¿Cuánto te queda de hipoteca?" nota="Opcional. Sirve para calcular el capital del seguro de vida."><Numero v={p.deuda} set={v => pon({ deuda: v })} max={3e6} sufijo="€" ancho="w-40" /></Campo>}
            {p.vivienda && p.vivienda !== 'familia' && <Campo t="¿Piso o casa?"><Opciones v={p.piso ? 'piso' : 'casa'} set={v => pon({ piso: v === 'piso' })} op={[['piso', 'Piso, con comunidad de vecinos'], ['casa', 'Casa o chalet']]} /></Campo>}
            <Campo t="¿En qué provincia vives?" nota="Cambia lo que es obligatorio en algunas comunidades.">
              <select value={p.provincia} onChange={e => pon({ provincia: e.target.value })} className="h-12 w-full max-w-xs rounded-[14px] bg-white px-3 text-[16px] ring-1 ring-[#E1D7C7] focus:outline-none focus:ring-2 focus:ring-azul"><option value="">Elige tu provincia</option>{PROVINCIAS.map(x => <option key={x.c} value={x.c}>{x.n}</option>)}</select>
            </Campo>
          </>}
          {paso === 1 && <>
            <Campo t="¿A qué te dedicas?"><Opciones v={p.trabajo} set={v => pon({ trabajo: v })} op={[['asalariado', 'Trabajo por cuenta ajena'], ['autonomo', 'Soy autónomo'], ['funcionario', 'Funcionario'], ['paro', 'En paro'], ['jubilado', 'Jubilado'], ['estudiante', 'Estudiante']]} /></Campo>
            {p.trabajo === 'funcionario' && <Campo t="¿Tienes MUFACE, ISFAS o MUGEJU?"><SiNo v={p.mutualista} set={v => pon({ mutualista: v })} /></Campo>}
            <Campo t="¿Alguien depende de lo que tú ganas?" nota="Una pareja sin ingresos, hijos, un familiar al que ayudas cada mes."><SiNo v={p.dependen || (p.hijos > 0 && (p.convive === 'familia' || p.convive === 'monoparental'))} set={v => pon({ dependen: v })} /></Campo>
            <Campo t="¿Cuánto aportas a casa al mes?" nota="Opcional y aproximado. Sirve para calcular cuánto capital de vida necesitarías."><Opciones v={p.ingresos === null ? '' : String(p.ingresos)} set={v => pon({ ingresos: v ? +v : null })} op={[['1200', 'Menos de 1.500 €'], ['2000', '1.500–2.500 €'], ['3200', '2.500–4.000 €'], ['4500', 'Más de 4.000 €']]} permitirVacio /></Campo>
            <Campo t="¿Tus padres u otros familiares mayores dependen de ti o te preocupa su funeral?"><SiNo v={p.padresMayores} set={v => pon({ padresMayores: v })} /></Campo>
          </>}
          {paso === 2 && <>
            <Campo t="¿Tienes coche?"><Opciones v={p.coche} set={v => pon({ coche: v })} op={[['no', 'No'], ['nuevo', 'Sí, de menos de 5 años'], ['medio', 'Sí, de 5 a 10 años'], ['viejo', 'Sí, de más de 10 años']]} /></Campo>
            {p.coche && p.coche !== 'no' && <Campo t="¿Lo conduce alguien menor de 25 años o con el carné reciente?"><SiNo v={p.joven} set={v => pon({ joven: v })} /></Campo>}
            <Campo t="¿Tienes perro?"><Opciones v={p.perro} set={v => pon({ perro: v })} op={[['no', 'No'], ['si', 'Sí'], ['ppp', 'Sí, potencialmente peligroso']]} /></Campo>
            <Campo t="Marca lo que tengas">
              <Marcas op={[['moto', 'Moto'], ['patinete', 'Patinete eléctrico'], ['gato', 'Gato'], ['segunda', 'Segunda vivienda'], ['casero', 'Un piso que alquilo a otros']]} v={p} set={pon} />
            </Campo>
            {p.casero && <Campo t="¿Cuánto cobras de alquiler al mes?" nota="Para calcular el seguro de impago."><Numero v={p.renta} set={v => pon({ renta: v })} max={2e4} sufijo="€/mes" ancho="w-36" /></Campo>}
          </>}
          {paso === 3 && <>
            <Campo t="¿Tu empresa te paga un seguro médico?"><SiNo v={p.saludEmpresa} set={v => pon({ saludEmpresa: v })} /></Campo>
            {!p.saludEmpresa && !p.mutualista && <Campo t="¿Usas o quieres usar la sanidad privada?"><Opciones v={p.privada} set={v => pon({ privada: v })} op={[['no', 'No, me apaño con la pública'], ['aveces', 'Alguna vez'], ['mucho', 'Bastante']]} /></Campo>}
            <Campo t="¿Esperas tratamientos de dentista (empastes, ortodoncia, implantes)?"><SiNo v={p.dentista} set={v => pon({ dentista: v })} /></Campo>
            <Campo t="¿Viajas?"><Opciones v={p.viajes} set={v => pon({ viajes: v })} op={[['no', 'Casi nunca'], ['espana', 'Por España'], ['europa', 'Por Europa'], ['fuera', 'Fuera de Europa']]} /></Campo>
            <Campo t="¿Haces deportes de riesgo (montaña, esquí, buceo, escalada)?"><SiNo v={p.riesgo} set={v => pon({ riesgo: v })} /></Campo>
          </>}
          {paso === 4 && <>
            <Contratados lista={contratados} set={setContratados} />
            <label className="flex cursor-pointer items-start gap-3 rounded-[18px] bg-[#EEF5EF] p-4 ring-1 ring-[#CFE3D3]">
              <input type="checkbox" checked={aportar} onChange={e => setAportar(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[#2E8B64]" />
              <span><b className="block text-[15px] font-semibold text-[#1F4F36]">Sumar lo que pago a los precios de Precio Pagado</b><span className="mt-0.5 block text-[13.5px] leading-relaxed text-[#2f5a3a]">De forma anónima: el tipo de seguro, la compañía, lo que pagas al año y tu edad y provincia aproximadas. Así la siguiente persona sabe lo que paga la gente en cada compañía. Nunca tu nombre ni tu póliza.</span></span>
            </label>
          </>}
        </div>
        <div className="mt-9 flex items-center justify-between gap-3 border-t border-[#F0E8DC] pt-6">
          <button type="button" onClick={() => ir2(Math.max(0, paso - 1))} disabled={paso === 0} className="pildora h-12 gap-2 px-4 text-[15px] text-[#5f594d] hover:bg-[#F6F0E6] disabled:opacity-0"><ArrowLeft className="h-4 w-4" />Atrás</button>
          <div className="flex items-center gap-2">
            {paso < 4 && <button type="button" onClick={alTerminar} className="hidden h-12 px-4 text-[14.5px] font-medium text-azul underline decoration-azul/30 underline-offset-4 sm:block">Ver mi plan ya</button>}
            {paso < 4 ? <button type="button" onClick={() => ir2(paso + 1)} className="pildora h-12 gap-2 bg-azul px-6 text-[15px] text-white hover:bg-noche">Siguiente<ArrowRight className="h-4 w-4" /></button>
              : <button type="button" onClick={alTerminar} className="pildora h-12 gap-2 bg-azul px-6 text-[15px] text-white hover:bg-noche"><ShieldCheck className="h-4 w-4" />Ver mi plan de seguros</button>}
          </div>
        </div>
      </div>
    </div>
  )
}

function Campo({ t, nota, children }: { t: string; nota?: string; children: React.ReactNode }) {
  return <fieldset><legend className="text-[16px] font-medium">{t}</legend>{nota && <p className="mt-1 text-[13.5px] text-[#8a7f6e]">{nota}</p>}<div className="mt-3">{children}</div></fieldset>
}
function Opciones<T extends string>({ v, set, op, permitirVacio }: { v: T | string; set: (v: T) => void; op: [T, string][]; permitirVacio?: boolean }) {
  return <div className="flex flex-wrap gap-2">{op.map(([k, t]) => <button key={k} type="button" aria-pressed={v === k} onClick={() => set(permitirVacio && v === k ? '' as T : k)} className={cn('min-h-11 rounded-full px-4 py-2 text-left text-[14.5px] ring-1 transition-colors', v === k ? 'bg-azul text-white ring-azul' : 'bg-white ring-[#E1D7C7] hover:ring-azul/50')}>{t}</button>)}</div>
}
const SiNo = ({ v, set }: { v: boolean; set: (v: boolean) => void }) => <Opciones v={v ? 'si' : 'no'} set={x => set(x === 'si')} op={[['si', 'Sí'], ['no', 'No']]} />
function Marcas({ op, v, set }: { op: [keyof Perfil, string][]; v: Perfil; set: (x: Partial<Perfil>) => void }) {
  return <div className="flex flex-wrap gap-2">{op.map(([k, t]) => { const on = v[k] === true; return <button key={k} type="button" aria-pressed={on} onClick={() => set({ [k]: !on } as Partial<Perfil>)} className={cn('flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-[14.5px] ring-1 transition-colors', on ? 'bg-azul text-white ring-azul' : 'bg-white ring-[#E1D7C7] hover:ring-azul/50')}>{on && <Check className="h-4 w-4" />}{t}</button> })}</div>
}
function Numero({ v, set, max, sufijo, ancho }: { v: number | null; set: (v: number | null) => void; max: number; sufijo: string; ancho: string }) {
  return <span className="inline-flex h-12 items-center gap-2 rounded-[14px] bg-white px-3 ring-1 ring-[#E1D7C7] focus-within:ring-2 focus-within:ring-azul"><input inputMode="numeric" value={v ?? ''} onChange={e => { const x = parseInt(e.target.value.replace(/\D/g, ''), 10); set(isFinite(x) && x > 0 ? Math.min(x, max) : null) }} className={cn('bg-transparent text-[16px] outline-none', ancho)} /><span className="text-[14px] text-[#8a7f6e]">{sufijo}</span></span>
}

// Lo que ya paga: a mano o leyendo el recibo
const TIPOS_LISTA: (Tipo | 'otro')[] = ['hogar', 'coche', 'vida', 'salud', 'dental', 'decesos', 'inquilino', 'moto', 'patinete', 'perro_rc', 'mascota_salud', 'viaje', 'accidentes', 'baja_autonomo', 'segunda_vivienda', 'hogar_alquilado', 'impago_alquiler', 'rc_profesional', 'movil', 'proteccion_pagos', 'otro']
const nombreTipo = (k: Tipo | 'otro') => k === 'otro' ? 'Otro seguro' : TIPOS[k].nombre
function Contratados({ lista, set }: { lista: Contratado[]; set: (c: Contratado[]) => void }) {
  const [leyendo, setLeyendo] = useState(false), [error, setError] = useState('')
  const fichero = useRef<HTMLInputElement>(null)
  // Si cambia lo leído del recibo, deja de contar como verificado
  const cambia = (id: string, x: Partial<Contratado>) => set(lista.map(c => c.id === id ? { ...c, ...x, ...('k' in x || 'prima' in x || 'compania' in x ? { firma: undefined } : {}) } : c))
  async function subir(f: File) {
    setError(''); setLeyendo(true)
    try {
      const r = await leerRecibo(f)
      if (!r.es_seguro) throw new Error('No parece un recibo ni una póliza de seguro. Prueba con otro documento.')
      set([...lista, { id: nuevoId(), k: (r.k in TIPOS ? r.k : 'otro') as Contratado['k'], prima: r.prima, donde: (r.donde in DONDE ? r.donde : 'nose') as Donde, modalidad: r.modalidad || undefined, capital: r.capital, personas: r.personas, compania: r.compania, renovacion: r.renovacion ?? undefined, firma: r.firma || undefined }])
      medir('seguros_recibo')
    } catch (e) { setError((e as Error).message) } finally { setLeyendo(false); if (fichero.current) fichero.current.value = '' }
  }
  return (
    <div>
      <p className="max-w-[62ch] text-[15px] leading-relaxed text-[#5f594d]">Añade cada seguro que pagas y cuánto te cuesta al año. Si no lo sabes, déjalo en blanco: te diremos igualmente si te hace falta. También puedes subir el recibo y lo leemos.</p>
      <datalist id="seg-companias">{COMPANIAS.map(c => <option key={c} value={c} />)}</datalist>
      <ul className="mt-5 space-y-3">
        {lista.map(c => { const mods = c.k !== 'otro' ? MODALIDADES[c.k] : undefined; return (
          <li key={c.id} className="rounded-[18px] bg-[#FCFAF6] p-4 ring-1 ring-[#EFE7DA]">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.2fr)_auto] sm:items-end">
              <Etiqueta t="Seguro"><select value={c.k} onChange={e => cambia(c.id, { k: e.target.value as Contratado['k'], modalidad: undefined })} className={campo}>{TIPOS_LISTA.map(k => <option key={k} value={k}>{nombreTipo(k)}</option>)}</select></Etiqueta>
              <Etiqueta t="Pagas al año"><Euros v={c.prima} set={v => cambia(c.id, { prima: v })} /></Etiqueta>
              <Etiqueta t="Lo tienes"><select value={c.donde} onChange={e => cambia(c.id, { donde: e.target.value as Donde })} className={campo}>{(Object.keys(DONDE) as Donde[]).map(k => <option key={k} value={k}>{DONDE[k]}</option>)}</select></Etiqueta>
              <button type="button" onClick={() => set(lista.filter(x => x.id !== c.id))} aria-label={`Quitar ${nombreTipo(c.k)}`} className="grid h-12 w-12 place-items-center rounded-full text-[#8a7f6e] hover:bg-white hover:text-[#B4552A]"><Trash2 className="h-4 w-4" /></button>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <Etiqueta t="Compañía"><input list="seg-companias" value={c.compania ?? ''} onChange={e => cambia(c.id, { compania: e.target.value.slice(0, 40) })} onBlur={e => { const n = normCompania(e.target.value); if (n && n !== e.target.value) cambia(c.id, { compania: n }) }} placeholder="Mapfre, Línea Directa…" className={campo} /></Etiqueta>
              {mods && <Etiqueta t="Modalidad"><select value={c.modalidad ?? ''} onChange={e => cambia(c.id, { modalidad: e.target.value || undefined })} className={campo}><option value="">No lo sé</option>{mods.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Etiqueta>}
              {c.k === 'vida' && <Etiqueta t="Capital asegurado"><span className="flex h-12 items-center gap-2 rounded-[14px] bg-white px-3 ring-1 ring-[#E1D7C7] focus-within:ring-2 focus-within:ring-azul"><input inputMode="numeric" value={c.capital ? c.capital.toLocaleString('es-ES') : ''} onChange={e => { const x = parseInt(e.target.value.replace(/\D/g, ''), 10); cambia(c.id, { capital: isFinite(x) && x > 0 ? Math.min(x, 5e6) : null }) }} placeholder="100.000" className="min-w-0 flex-1 bg-transparent text-[16px] outline-none" /><span className="text-[14px] text-[#8a7f6e]">€</span></span></Etiqueta>}
              {(c.k === 'salud' || c.k === 'dental' || c.k === 'decesos') && <Etiqueta t="Personas aseguradas"><select value={c.personas ?? ''} onChange={e => cambia(c.id, { personas: e.target.value ? +e.target.value : null })} className={campo}><option value="">Las de casa</option>{[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{n}</option>)}</select></Etiqueta>}
            </div>
            {(c.firma || c.renovacion) && <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-[#2f6b3a]">{c.firma && <><Check className="h-3.5 w-3.5" />Leído del recibo</>}{c.renovacion ? ` · renueva en ${c.renovacion.split('-').reverse().join('/')}` : ''}</p>}
          </li>) })}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => set([...lista, { id: nuevoId(), k: (['hogar', 'coche', 'vida', 'salud'] as Tipo[]).find(k => !lista.some(c => c.k === k)) ?? 'otro', prima: null, donde: 'nose' }])} className="pildora h-12 gap-2 px-5 text-[15px] ring-1 ring-[#E1D7C7] hover:ring-azul/50"><Plus className="h-4 w-4" />Añadir un seguro</button>
        <button type="button" disabled={leyendo} onClick={() => fichero.current?.click()} className="pildora h-12 gap-2 px-5 text-[15px] ring-1 ring-[#E1D7C7] hover:ring-azul/50 disabled:opacity-60">{leyendo ? <Escaneo /> : <Upload className="h-4 w-4" />}{leyendo ? <Pensando className="[&>span:first-child]:hidden" frases={['Leyendo el recibo…', 'Buscando la prima anual…', 'Mirando la compañía…']} /> : 'Subir un recibo o póliza'}</button>
        <input ref={fichero} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) void subir(f) }} />
      </div>
      {error && <p role="alert" className="mt-3 text-[14px] text-[#8a3a1c]">{error}</p>}
      <p className="mt-3 text-[12.5px] text-[#8a7f6e]">El recibo se lee y se olvida: no lo guardamos. Nunca usamos tu nombre, tu DNI ni el número de póliza.</p>
    </div>
  )
}
const campo = 'h-12 w-full rounded-[14px] bg-white px-3 text-[15.5px] ring-1 ring-[#E1D7C7] focus:outline-none focus:ring-2 focus:ring-azul'
const Etiqueta = ({ t, children }: { t: string; children: React.ReactNode }) => <label className="block text-[12.5px] font-medium text-[#8a7f6e]">{t}<div className="mt-1">{children}</div></label>
function Euros({ v, set }: { v: number | null; set: (v: number | null) => void }) {
  const [mes, setMes] = useState(false)
  const mostrar = v === null ? '' : String(mes ? Math.round(v / 12 * 100) / 100 : v).replace('.', ',')
  return <span className="flex h-12 items-center gap-1 rounded-[14px] bg-white pl-3 pr-1 ring-1 ring-[#E1D7C7] focus-within:ring-2 focus-within:ring-azul">
    <input inputMode="decimal" value={mostrar} onChange={e => { const x = parseFloat(e.target.value.replace(/[^\d,.]/g, '').replace(',', '.')); set(isFinite(x) && x > 0 ? Math.round((mes ? x * 12 : x) * 100) / 100 : null) }} placeholder="—" className="min-w-0 flex-1 bg-transparent text-[16px] outline-none" />
    <button type="button" onClick={() => setMes(m => !m)} className="h-9 shrink-0 rounded-[10px] bg-[#F6F0E6] px-2 text-[12.5px] font-medium text-[#5f594d]" aria-label="Cambiar entre al año y al mes">{mes ? '€/mes' : '€/año'}</button>
  </span>
}

// ---------- El plan ----------
// De primeras, lo importante en una pantalla: el veredicto, lo que pagas frente a lo razonable y la lista de
// seguros en una línea cada uno. El detalle de cada seguro se abre en un panel, sin alargar la página.
function resumenBase(pl: Plan) {
  const nombres = (n: Nivel) => pl.items.filter(i => i.nivel === n).map(i => TIPOS[i.k].corto.toLowerCase())
  const lista = (l: string[]) => l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}` : l[0]
  const f: string[] = []
  const ob = nombres('obligatorio'), im = nombres('imprescindible'), so = nombres('sobra')
  if (ob.length) f.push(`Por ley te toca: ${lista(ob)}.`)
  if (im.length) f.push(`Lo que más te protege: ${lista(im)}.`)
  if (so.length) f.push(`Revisa ${lista(so)}: te sobra o se repite.`)
  if (pl.ahorro[1] > 0) f.push(`Con lo que nos has contado, podrías pagar entre ${n0(pl.ahorro[0])} y ${eur(pl.ahorro[1])} menos al año.`)
  else if (!pl.pagas) f.push('Añade lo que pagas de cada seguro y te diremos si estás pagando de más.')
  return f.join(' ')
}

type Aporte = { hecho: boolean; enviar: () => Promise<string>; hay: boolean }
const VEREDICTO = { caro: { t: 'Caro', c: 'text-[#B4552A]' }, normal: { t: 'En lo normal', c: 'text-[#6b6455]' }, barato: { t: 'Buen precio', c: 'text-[#1F6B48]' } }

function Resultado({ pl, perfil, contratados, consejo, pensando, est, aporte, alEmpezar, alEditar }: { pl: Plan; perfil: Perfil; contratados: Contratado[]; consejo: Consejo | null; pensando: boolean; est: EstadSeguros | null; aporte: Aporte; alEmpezar: () => void; alEditar: () => void }) {
  const col = useColor()
  const [abierto, setAbierto] = useState<Tipo | null>(null), [faq, setFaq] = useState(false)
  const notas = Object.fromEntries((consejo?.notas ?? []).map(n => [n.k, n.texto]))
  const visibles = pl.items.filter(i => i.nivel !== 'no'), noHace = pl.items.filter(i => i.nivel === 'no')
  const grupos = ORDEN_NIVEL.filter(n => n !== 'no').map(n => [n, visibles.filter(i => i.nivel === n)] as const).filter(([, l]) => l.length)
  const cuenta = (n: Nivel) => pl.items.filter(i => i.nivel === n).length
  const i = abierto ? pl.items.findIndex(x => x.k === abierto) : -1, it = i >= 0 ? pl.items[i] : null
  const piezas = useMemo(() => describir(perfil, contratados), [perfil, contratados])
  return (
    <section aria-label="Tu plan de seguros" className="bg-[#FCF9F4] px-4 py-8 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-[1180px]">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="titular text-[30px] sm:text-[40px]">Tu plan de seguros</h2>
          <div className="flex gap-2 print:hidden">
            <button type="button" onClick={alEditar} className="pildora h-10 gap-2 px-4 text-[14px] ring-1 ring-[#E1D7C7] hover:ring-azul/50">Cambiar respuestas</button>
            <button type="button" onClick={() => print()} aria-label="Imprimir" className="pildora h-10 w-10 px-0 ring-1 ring-[#E1D7C7] hover:ring-azul/50 sm:w-auto sm:gap-2 sm:px-4"><Printer className="h-4 w-4" /><span className="hidden sm:inline">Imprimir</span></button>
          </div>
        </div>
        {/* Lo que nos ha contado, en una línea */}
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Lo que nos has contado">
          {piezas.slice(0, 9).map((t, k) => <li key={t} className="animate-[pieza_.45s_cubic-bezier(.22,1,.36,1)_both] rounded-full bg-white px-3 py-1 text-[12.5px] text-[#5f594d] ring-1 ring-[#EADFCF]" style={{ animationDelay: `${k * 40}ms` }}>{t}</li>)}
          {piezas.length > 9 && <li className="rounded-full px-2 py-1 text-[12.5px] text-[#8a7f6e]">y {piezas.length - 9} más</li>}
        </ul>

        <div className="mt-5 space-y-4">
          {/* Veredicto */}
          <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-5 rounded-[24px] bg-white p-5 ring-1 ring-[#EADFCF] sm:p-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
           <div>
            {pl.ahorro[1] > 0 ? <>
              <p className="text-[13.5px] text-[#6b6455]">Podrías ahorrar al año</p>
              <p className="mt-0.5 text-[44px] font-semibold leading-none tracking-tight text-[#1F6B48] tabular-nums sm:text-[56px]"><Cuenta v={pl.ahorro[0]} />{pl.ahorro[1] !== pl.ahorro[0] && <>–<Cuenta v={pl.ahorro[1]} /></>} €</p>
            </> : pl.pagas > 0 ? <>
              <p className="text-[13.5px] text-[#6b6455]">Lo que pagas al año</p>
              <p className="mt-0.5 text-[44px] font-semibold leading-none tracking-tight tabular-nums sm:text-[52px]"><Cuenta v={pl.pagas} /> €</p>
              <p className="mt-1.5 text-[14px] font-medium text-[#1F6B48]">No vemos que estés pagando de más</p>
            </> : <>
              <p className="text-[13.5px] text-[#6b6455]">Lo razonable para ti, al año</p>
              <p className="mt-0.5 text-[44px] font-semibold leading-none tracking-tight tabular-nums sm:text-[52px]"><Cuenta v={pl.razonable[0]} />–<Cuenta v={pl.razonable[1]} /> €</p>
            </>}
            {pl.pagas > 0 && pl.razonable[1] > 0 && <Barra pagas={pl.pagas} razonable={pl.razonable} />}
           </div>
            <div className="border-t border-[#F0E8DC] pt-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <div className="mb-4 grid grid-cols-3 gap-2">
              {([['Por ley', cuenta('obligatorio'), '#B4552A'], ['Te protegen', cuenta('imprescindible') + cuenta('recomendable'), '#1F2A48'], ['Te sobran', cuenta('sobra'), '#8a3a1c']] as const).map(([t, v, c], k) => (
                <div key={t} className="animate-[pieza_.5s_cubic-bezier(.22,1,.36,1)_both] rounded-[14px] bg-[#FBF7F0] px-3 py-2.5" style={{ animationDelay: `${200 + k * 90}ms` }}><p className="text-[22px] font-semibold leading-none tabular-nums" style={{ color: col(v ? c : '#b3a893', 'texto') }}>{v}</p><p className="mt-1 text-[12px] text-[#6b6455]">{t}</p></div>))}
            </div>
              {pensando ? <>
                <Pensando className="text-[13px] font-medium text-[#8a7f6e]" frases={['Repasando tu plan…', 'Mirando la guía de seguros…', 'Comprobando cada cifra…', 'Escribiendo tu resumen…']} />
                <Esqueleto className="mt-3" lineas={3} />
              </> : <>
                <p className="flex items-center gap-2 text-[13px] font-medium text-[#8a7f6e]"><Sparkles className="h-4 w-4 text-melocoton" />En resumen</p>
                <p className="mt-1.5 text-[15.5px] leading-relaxed">{consejo?.resumen ? <Aparece key={consejo.resumen} texto={consejo.resumen} /> : resumenBase(pl)}</p>
              </>}
              {pl.avisos.length > 0 && <ul className="mt-3 space-y-1.5">{pl.avisos.slice(0, 2).map(a => <li key={a.t} className="flex items-start gap-2 text-[13.5px] leading-snug text-[#4a4538]"><Info className="mt-0.5 h-4 w-4 shrink-0 text-azul" /><span>{a.t} <Fuentes ids={a.f} /></span></li>)}</ul>}
              {pl.avisos.length > 2 && <details className="mt-1.5 text-[13.5px] text-[#4a4538]"><summary className="cursor-pointer list-none pl-6 font-medium text-azul">{pl.avisos.length - 2} {pl.avisos.length - 2 === 1 ? 'aviso más' : 'avisos más'}</summary><ul className="mt-1.5 space-y-1.5">{pl.avisos.slice(2).map(a => <li key={a.t} className="flex items-start gap-2 leading-snug"><Info className="mt-0.5 h-4 w-4 shrink-0 text-azul" /><span>{a.t} <Fuentes ids={a.f} /></span></li>)}</ul></details>}
            </div>
          </div>

          {/* De un vistazo: cada seguro en una línea */}
          <div className="rounded-[24px] bg-white p-2.5 ring-1 ring-[#EADFCF] sm:p-3">
            <div className="gap-x-3 lg:columns-2">
            {grupos.map(([n, l]) => (
              <div key={n} className="break-inside-avoid py-1">
                <p className="flex items-center gap-2 px-3 pb-1 pt-2 text-[12.5px] font-medium text-[#8a7f6e]"><span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', NIVELES[n].c)}>{NIVELES[n].t}</span>{NIVELES[n].grupo}</p>
                <ul>{l.map(x => <Fila key={x.k} it={x} orden={pl.items.indexOf(x)} nota={!!notas[x.k]} alAbrir={() => setAbierto(x.k)} />)}</ul>
              </div>))}
            </div>
            {noHace.length > 0 && <div className="mx-3 mt-1 border-t border-[#F0E8DC] pb-1 pt-3">
              <p className="text-[12.5px] font-medium text-[#8a7f6e]">No te hace falta ahora</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">{noHace.map(x => <button key={x.k} type="button" onClick={() => setAbierto(x.k)} className="rounded-full bg-[#F6F0E6] px-3 py-1 text-[12.5px] text-[#5f594d] hover:bg-[#EFE5D4]">{TIPOS[x.k].corto}</button>)}</div>
            </div>}
            <p className="px-3 pb-1.5 pt-2 text-[12px] text-[#a79c89]">Toca un seguro para ver por qué, qué ofrece cada compañía y cómo pagar menos.</p>
          </div>
        </div>

        {/* Después: preguntar y sumar, compacto */}
        <div className={cn('mt-4 grid grid-cols-[minmax(0,1fr)] items-start gap-4 print:hidden', aporte.hay && 'lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]')}>
          <Pregunta pl={pl} perfil={perfil} alVerTodas={() => setFaq(true)} />
          {aporte.hay && <Aportar aporte={aporte} />}
        </div>

        <div className="mt-5 flex flex-col gap-3 text-[12.5px] leading-relaxed text-[#8a7f6e] sm:flex-row sm:items-start sm:justify-between">
          <p className="max-w-[80ch]">Información general con datos públicos de {ACTUALIZADO.split('-').reverse().join('/')}, no asesoramiento de un distribuidor de seguros. No vendemos seguros ni cobramos de ninguna compañía. Para elegir una póliza, pide presupuesto a varias aseguradoras o a un corredor inscrito en el registro público <Fuentes ids={['registro', 'rdl3']} />.</p>
          <button type="button" onClick={alEmpezar} className="inline-flex shrink-0 items-center gap-1.5 font-medium text-[#6b6455] hover:text-azul print:hidden"><RotateCcw className="h-3.5 w-3.5" />Empezar de cero</button>
        </div>

        {/* Al imprimir sale todo el detalle */}
        <div className="hidden print:block">{pl.items.filter(x => x.nivel !== 'no').map(x => <div key={x.k} className="mt-6 break-inside-avoid"><CabeceraItem it={x} /><DetalleItem it={x} nota={notas[x.k]} perfil={perfil} est={est} /></div>)}</div>
      </div>

      <Panel abierto={!!it} onCerrar={() => setAbierto(null)} titulo={it ? TIPOS[it.k].nombre : ''}
        pie={it && <div className="flex items-center justify-between gap-3">
          <button type="button" disabled={i <= 0} onClick={() => setAbierto(pl.items[i - 1].k)} className="inline-flex h-10 min-w-0 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-medium hover:bg-[#FBF7F0] disabled:opacity-30"><ArrowLeft className="h-4 w-4 shrink-0" /><span className="truncate">{i > 0 ? TIPOS[pl.items[i - 1].k].corto : 'Anterior'}</span></button>
          <span className="text-[12.5px] tabular-nums text-[#a79c89]">{i + 1} de {pl.items.length}</span>
          <button type="button" disabled={i >= pl.items.length - 1} onClick={() => setAbierto(pl.items[i + 1].k)} className="inline-flex h-10 min-w-0 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-medium hover:bg-[#FBF7F0] disabled:opacity-30"><span className="truncate">{i < pl.items.length - 1 ? TIPOS[pl.items[i + 1].k].corto : 'Siguiente'}</span><ArrowRight className="h-4 w-4 shrink-0" /></button>
        </div>}>
        {it && <div key={it.k} className="animate-[entra_.4s_cubic-bezier(.16,1,.3,1)_both] p-5 pt-6 sm:p-7"><CabeceraItem it={it} /><DetalleItem it={it} nota={notas[it.k]} perfil={perfil} est={est} /></div>}
      </Panel>
      <Panel abierto={faq} onCerrar={() => setFaq(false)} titulo="Preguntas que se hace mucha gente">
        <div className="p-5 pt-6 sm:p-7"><h3 className="titular pr-12 text-[26px]">Preguntas que se hace mucha gente</h3><Faq pl={pl} /></div>
      </Panel>
    </section>
  )
}

function Fila({ it, orden, nota, alAbrir }: { it: Item; orden: number; nota: boolean; alAbrir: () => void }) {
  const f = TIPOS[it.k], Ic = ICONO[it.k], v = it.veredicto ? VEREDICTO[it.veredicto] : null
  return (
    <li className="animate-[pieza_.5s_cubic-bezier(.22,1,.36,1)_both]" style={{ animationDelay: `${150 + orden * 55}ms` }}>
      <button type="button" onClick={alAbrir} className="group grid w-full grid-cols-[38px_minmax(0,1fr)_auto_16px] items-center gap-3 rounded-[16px] px-3 py-2.5 text-left transition-colors hover:bg-[#FBF7F0]">
        <span className="grid h-[38px] w-[38px] place-items-center rounded-full bg-[#F6F0E6] transition-transform group-hover:scale-105"><Ic className="h-[18px] w-[18px]" /></span>
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-[15px] font-semibold leading-tight"><span className="truncate">{f.nombre}</span>{nota && <Sparkles className="h-3.5 w-3.5 shrink-0 animate-[pieza_.5s_ease_both] text-melocoton" aria-label="Con nota para ti" />}</span>
          <span className="mt-0.5 block truncate text-[12.5px] text-[#6b6455]">{it.por[0]}</span>
        </span>
        <span className="text-right">
          {it.tuyo?.prima ? <><span className="block text-[15px] font-semibold tabular-nums">{eur(it.tuyo.prima)}</span><span className={cn('block text-[11.5px] font-medium', it.nivel === 'sobra' ? 'text-[#B4552A]' : v?.c ?? 'text-[#8a7f6e]')}>{it.nivel === 'sobra' ? 'Te sobra' : v?.t ?? 'lo que pagas'}</span></>
            : it.rango ? <><span className="block text-[14px] font-semibold tabular-nums">{rangoTxt(it.rango.lo, it.rango.hi)}</span><span className="block text-[11.5px] text-[#8a7f6e]">lo normal</span></> : null}
        </span>
        <ChevronRight className="h-4 w-4 text-[#b3a893] transition-transform group-hover:translate-x-0.5 group-hover:text-azul" />
      </button>
    </li>
  )
}

function Barra({ pagas, razonable }: { pagas: number; razonable: [number, number] }) {
  const max = Math.max(pagas, razonable[1]) * 1.08, pct = (x: number) => `${(x / max) * 100}%`
  return (
    <div className="mt-4 space-y-2.5">
      <div><div className="flex justify-between text-[12.5px] text-[#6b6455]"><span>Lo que pagas</span><b className="tabular-nums text-azul">{eur(pagas)}</b></div><div className="mt-1 h-2.5 rounded-full bg-[#F3ECE0]"><div className="h-2.5 origin-left animate-[barrido_1s_cubic-bezier(.22,1,.36,1)_.3s_both] rounded-full bg-azul" style={{ width: pct(pagas) }} /></div></div>
      <div><div className="flex justify-between text-[12.5px] text-[#6b6455]"><span>Lo razonable para ti</span><b className="tabular-nums text-azul">{rangoTxt(razonable[0], razonable[1])}</b></div><div className="relative mt-1 h-2.5 rounded-full bg-[#F3ECE0]"><div className="absolute h-2.5 origin-left animate-[barrido_1s_cubic-bezier(.22,1,.36,1)_.45s_both] rounded-full bg-[#9CC6A8]" style={{ left: pct(razonable[0]), width: `calc(${pct(razonable[1])} - ${pct(razonable[0])})` }} /></div></div>
    </div>
  )
}

function CabeceraItem({ it }: { it: Item }) {
  const f = TIPOS[it.k], Ic = ICONO[it.k]
  return (
    <div className="flex items-start gap-3 pr-12">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#F6F0E6]"><Ic className="h-6 w-6" /></span>
      <div className="min-w-0"><span className={cn('inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold', NIVELES[it.nivel].c)}>{NIVELES[it.nivel].t}</span><h3 className="mt-1 text-[22px] font-semibold leading-tight">{f.nombre}</h3><p className="mt-1 text-[14.5px] leading-snug text-[#5f594d]">{it.por[0]}</p></div>
    </div>
  )
}

function DetalleItem({ it, nota, perfil, est }: { it: Item; nota?: string; perfil: Perfil; est: EstadSeguros | null }) {
  const f = TIPOS[it.k], v = it.veredicto ? VEREDICTO[it.veredicto] : null
  return (
    <div className="mt-5 space-y-5">
      {it.rango && <div className="rounded-[18px] bg-[#FCF9F4] p-4 ring-1 ring-[#F0E8DC]">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-[12.5px] text-[#8a7f6e]">Lo normal para ti</p><p className="mt-0.5 text-[26px] font-semibold tabular-nums leading-none">{rangoTxt(it.rango.lo, it.rango.hi)} <span className="text-[14px] font-normal text-[#8a7f6e]">{it.rango.unidad}</span></p></div>
          {it.tuyo?.prima && <div className="text-right"><p className="text-[12.5px] text-[#8a7f6e]">Pagas</p><p className="text-[20px] font-semibold tabular-nums leading-none">{eur(it.tuyo.prima)}</p>{v && <p className={cn('mt-1 text-[12.5px] font-medium', v.c)}>{v.t}</p>}</div>}
        </div>
        <p className="mt-2 text-[13px] text-[#6b6455]">{it.rango.texto}</p>
        {it.capital && <p className="mt-2 text-[13px] text-[#4a4538]">Capital orientativo: <b>{eur(it.capital)}</b>{perfil.vivienda === 'hipoteca' && perfil.deuda ? ' (lo que debes de hipoteca' + (perfil.ingresos ? ' más cinco años de lo que aportas a casa)' : ')') : perfil.ingresos ? ' (cinco años de lo que aportas a casa)' : ''}</p>}
        {it.ahorro && it.ahorro[1] > 0 && <p className="mt-2 text-[13.5px]">Podrías ahorrar <b className="text-[#1F6B48]">{rangoTxt(it.ahorro[0], it.ahorro[1])}</b> al año</p>}
      </div>}
      {!it.rango && it.tuyo?.prima && it.ahorro && <p className="rounded-[16px] bg-[#EEF5EF] p-4 text-[14px]">Si lo das de baja, ahorras <b className="text-[#1F6B48]">{eur(it.tuyo.prima)}</b> al año.</p>}
      {nota && <p className="rounded-[16px] bg-[#FBF7F0] px-4 py-3 text-[15px] leading-relaxed"><Sparkles className="mr-1.5 inline h-4 w-4 -translate-y-px text-melocoton" /><b className="font-semibold">Para ti: </b>{nota}</p>}
      {it.por.length > 1 && <ul className="space-y-1.5 text-[15px] leading-relaxed">{it.por.slice(1).map(t => <li key={t} className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-[#2E8B64]" />{t}</li>)}</ul>}
      {it.consejo.map(t => <p key={t} className="flex gap-2 text-[15px] leading-relaxed"><PiggyBank className="mt-0.5 h-4 w-4 shrink-0 text-melocoton" />{t}</p>)}
      {f.obligatorio && it.nivel === 'obligatorio' && <p className="text-[14px] leading-relaxed text-[#4a4538]"><b className="font-semibold">Qué dice la ley: </b>{f.obligatorio.cuando}</p>}
      <Ofertas k={it.k} est={est} tuya={it.tuyo?.compania} />
      <Lista t="En qué fijarte al contratarlo" l={f.fijate} />
      <Lista t="Cómo pagar menos" l={f.ahorro} />
      {f.trampas.length > 0 && <Lista t="Ojo con" l={f.trampas} alerta />}
      <div><p className="text-[13px] font-semibold">Con quién</p><p className="mt-1 text-[14px] leading-relaxed text-[#4a4538]">{f.conQuien}</p></div>
      {it.enlace && <a href={url(it.enlace.h)} onClick={e => { e.preventDefault(); ir(it.enlace!.h) }} className="inline-flex items-center gap-1.5 text-[14px] font-medium underline decoration-azul/30 underline-offset-4">{it.enlace.texto}<ArrowRight className="h-3.5 w-3.5" /></a>}
      {it.fuentes.length > 0 && <div><p className="text-[12.5px] text-[#8a7f6e]">Fuentes</p><ul className="mt-1 space-y-1">{it.fuentes.map(k => FUENTES_SEG[k] && <li key={k}><a href={FUENTES_SEG[k].u} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-1 text-[12.5px] leading-snug text-[#5f594d] underline decoration-[#8a7f6e]/30 underline-offset-2 hover:text-azul">{FUENTES_SEG[k].t}<ExternalLink className="mt-0.5 h-3 w-3 shrink-0" /></a></li>)}</ul></div>}
    </div>
  )
}
const Lista = ({ t, l, alerta }: { t: string; l: string[]; alerta?: boolean }) => l.length ? <div><p className="text-[13px] font-semibold">{t}</p><ul className="mt-1.5 space-y-1.5">{l.map(x => <li key={x} className="flex gap-2 text-[14px] leading-relaxed text-[#4a4538]">{alerta ? <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B4552A]" /> : <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C9B99E]" />}{x}</li>)}</ul></div> : null
function Fuentes({ ids }: { ids: string[] }) {
  return <>{ids.filter(k => FUENTES_SEG[k]).map((k, i) => <a key={k} href={FUENTES_SEG[k].u} target="_blank" rel="noopener noreferrer" title={FUENTES_SEG[k].t} className="ml-0.5 inline-flex items-center align-baseline text-[12px] font-medium text-azul/70 underline decoration-azul/25 underline-offset-2 hover:text-azul">[{i + 1}]</a>)}</>
}

// ---------- Pregunta lo que quieras ----------
const sinTildes = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
function Pregunta({ pl, perfil, alVerTodas }: { pl: Plan; perfil: Perfil; alVerTodas: () => void }) {
  const todas = useMemo(() => preguntasPara(pl), [pl])
  const [q, setQ] = useState(''), [r, setR] = useState<{ q: string; t: string; f: string[]; ia: boolean } | null>(null), [pensando, setPensando] = useState(false), [hecha, setHecha] = useState('')
  // Sin IA, la pregunta típica que más palabras comparte con la suya
  const parecida = (x: string) => { const ps = sinTildes(x).split(/\W+/).filter(w => w.length > 3); let m = null as null | typeof todas[number], best = 0; for (const t of todas) { const s = sinTildes(t.p + ' ' + t.r); const n = ps.filter(w => s.includes(w)).length; if (n > best) { best = n; m = t } } return best >= 2 ? m : null }
  async function preguntar(x = q) {
    const t = x.trim(); if (t.length < 6) return
    setPensando(true); setR(null); setHecha(t); medir('seguros_pregunta')
    const c = await consejoSeguros(datosIA(perfil, pl, t))
    setPensando(false)
    if (c?.respuesta) { setR({ q: t, t: c.respuesta, f: c.fuentes, ia: true }); return }
    const m = parecida(t)
    setR(m ? { q: t, t: m.r, f: m.f, ia: false } : { q: t, t: 'No tenemos un dato fiable para responder a eso. Mira las preguntas típicas o consúltalo con un corredor inscrito en el registro público.', f: ['registro'], ia: false })
  }
  return (
    <div className="rounded-[24px] bg-white p-5 ring-1 ring-[#EADFCF] sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="flex items-center gap-2 text-[17px] font-semibold"><MessageCircleQuestion className="h-5 w-5 text-melocoton" />Pregunta lo que quieras</h3>
        <button type="button" onClick={alVerTodas} className="text-[13px] font-medium text-azul underline decoration-azul/30 underline-offset-4">Preguntas típicas ({todas.length})</button>
      </div>
      <form onSubmit={e => { e.preventDefault(); void preguntar() }} className="mt-3 flex gap-2">
        <input value={q} onChange={e => setQ(e.target.value.slice(0, 300))} placeholder="¿Puedo cambiar el seguro de vida de la hipoteca?" className="h-12 min-w-0 flex-1 rounded-[14px] bg-[#FCF9F4] px-4 text-[16px] outline-none ring-1 ring-[#EADFCF] focus:ring-2 focus:ring-azul" />
        <button disabled={q.trim().length < 6 || pensando} className="pildora h-12 shrink-0 bg-azul px-5 text-[15px] text-white hover:bg-noche disabled:opacity-40">Preguntar</button>
      </form>
      {!r && !pensando && <div className="mt-3 flex flex-wrap gap-2">{todas.slice(0, 3).map(t => <button key={t.p} type="button" onClick={() => { setQ(t.p); void preguntar(t.p) }} className="rounded-full bg-[#F6F0E6] px-3 py-1.5 text-left text-[13px] hover:bg-[#EFE5D4]">{t.p}</button>)}</div>}
      {pensando && <div className="mt-4 animate-[entra_.35s_cubic-bezier(.16,1,.3,1)_both] rounded-[16px] bg-[#FBF7F0] p-4">
        <p className="text-[13px] font-medium text-[#8a7f6e]">{hecha}</p>
        <Pensando className="mt-3 text-[13px] text-[#8a7f6e]" frases={['Buscando en la guía…', 'Cruzándolo con tu plan…', 'Comprobando las cifras…']} />
        <Esqueleto className="mt-3" lineas={2} />
      </div>}
      {r && <div className="mt-4 animate-[entra_.35s_cubic-bezier(.16,1,.3,1)_both] rounded-[16px] bg-[#FBF7F0] p-4"><p className="text-[13px] font-medium text-[#8a7f6e]">{r.q}</p><p className="mt-2 text-[15px] leading-relaxed"><Aparece texto={r.t} /> <Fuentes ids={r.f} /></p>{!r.ia && <p className="mt-2 text-[12px] text-[#8a7f6e]">Respuesta de nuestra guía de seguros.</p>}</div>}
    </div>
  )
}
function Faq({ pl }: { pl: Plan }) {
  const todas = useMemo(() => preguntasPara(pl), [pl]), [abierta, setAbierta] = useState<number | null>(0)
  return (
    <ul className="mt-4 divide-y divide-[#EFE7DA]">
      {todas.map((t, i) => <li key={t.p}>
        <button type="button" aria-expanded={abierta === i} onClick={() => setAbierta(a => a === i ? null : i)} className="flex w-full items-center justify-between gap-3 py-3.5 text-left text-[15px] font-medium">{t.p}<ChevronDown className={cn('h-4 w-4 shrink-0 text-[#8a7f6e] transition-transform duration-300', abierta === i && 'rotate-180')} /></button>
        <div className={cn('grid transition-[grid-template-rows] duration-300 ease-out', abierta === i ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}><div className="overflow-hidden"><p className="pb-4 text-[14.5px] leading-relaxed text-[#4a4538]">{t.r} <Fuentes ids={t.f} /></p></div></div>
      </li>)}
    </ul>
  )
}

// ---------- Cómo lo hacemos ----------
function Metodo() {
  const usadas = Object.entries(FUENTES_SEG)
  return (
    <section className="border-t border-[#EFE7DA] px-4 py-14 sm:px-8 sm:py-20">
      <div className="mx-auto grid max-w-[1080px] grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <h2 className="titular text-[30px] sm:text-[38px]">Cómo lo calculamos</h2>
          <div className="mt-5 space-y-4 text-[15.5px] leading-relaxed text-[#4a4538]">
            <p>Partimos de lo que exige la ley en España (coche, moto, patinete, hipoteca, perros potencialmente peligrosos) y de reglas sencillas: quién depende de ti, qué deudas tienes, qué cosas tuyas pueden causar daños a otros.</p>
            <p>Los precios son los de estudios y comparativas públicas de 2025 y 2026, adaptados a tu edad, tus personas a cargo y la modalidad que te encaja. Son orientativos: tu precio exacto depende de muchos más datos.</p>
            <p>En cada seguro te enseñamos lo que publican las compañías (su precio de partida para un perfil concreto, con la fuente) y, cuando hay al menos 3 personas, lo que dice pagar la gente en cada una. No las ordenamos por calidad ni te decimos cuál contratar: no cobramos de ninguna.</p>
            <p>La IA solo explica tu plan con esta misma guía. No inventa cifras: si una frase trae un número que no está en nuestros datos, la quitamos.</p>
            <p>No vendemos seguros, no cobramos comisiones y no te pedimos datos personales. Tus respuestas se quedan en tu navegador; solo si decides sumar lo que pagas, guardamos esos importes de forma anónima.</p>
          </div>
        </div>
        <div>
          <details className="group rounded-[20px] bg-[#FCF9F4] p-5 ring-1 ring-[#EFE7DA]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[16px] font-semibold">Las {usadas.length} fuentes que usamos<ChevronDown className="h-4 w-4 transition-transform duration-300 group-open:rotate-180" /></summary>
            <ul className="mt-4 space-y-2">{usadas.map(([k, f]) => <li key={k}><a href={f.u} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-1.5 text-[13.5px] leading-snug text-[#4a4538] underline decoration-[#8a7f6e]/30 underline-offset-2 hover:text-azul">{f.t}<ExternalLink className="mt-0.5 h-3 w-3 shrink-0" /></a></li>)}</ul>
          </details>
        </div>
      </div>
    </section>
  )
}

// ---------- Lo que ofrecen las compañías y lo que paga la gente en cada una ----------
function Ofertas({ k, est, tuya }: { k: Tipo; est: EstadSeguros | null; tuya?: string }) {
  const os = ofertasDe(k), e = est?.tipos[k]
  const [todas, setTodas] = useState(false)
  if (!os.length && !e) return null
  const precio = (x: number, u: string) => `${x.toLocaleString('es-ES', { maximumFractionDigits: 2 })} €/${u}`
  const deGente = (c: string) => e?.companias?.[c]
  const soloGente = Object.entries(e?.companias ?? {}).filter(([c]) => !os.some(o => o.compania === c))
  const vistas = todas ? os : os.slice(0, 4)
  const tuyaN = normCompania(tuya)
  return (
    <div className="rounded-[16px] ring-1 ring-[#EFE7DA]">
      <div className="border-b border-[#F0E8DC] px-4 py-3"><p className="text-[13px] font-semibold">Lo que ofrecen las compañías</p><p className="mt-0.5 text-[12px] leading-snug text-[#8a7f6e]">{NOTA_OFERTAS}</p></div>
      {e && <p className="border-b border-[#F0E8DC] bg-[#FCF9F4] px-4 py-3 text-[13.5px] leading-relaxed">Lo que dicen pagar <b>{e.n} personas</b> en Precio Pagado: la mitad, entre <b>{eur(e.p25)}</b> y <b>{eur(e.p75)}</b>{e.porPersona ? ' por persona' : ''} al año{e.banco && e.resto ? <>. Con el banco, <b>{eur(e.banco.med)}</b> de mediana; fuera del banco, <b>{eur(e.resto.med)}</b></> : null}.</p>}
      <ul className="divide-y divide-[#F0E8DC]">
        {vistas.map(o => { const g = deGente(o.compania); return (
          <li key={o.compania + o.producto} className={cn('grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 px-4 py-3', tuyaN === o.compania && 'bg-[#FBF7F0]')}>
            <span className="text-[14px] font-medium">{o.compania} <span className="font-normal text-[#6b6455]">· {o.producto}</span>{tuyaN === o.compania && <span className="ml-1.5 rounded-full bg-azul px-1.5 py-0.5 text-[10.5px] font-semibold text-white">La tuya</span>}</span>
            <span className="text-right text-[14px] font-semibold tabular-nums">{o.unidad === 'mes' || o.unidad === 'semana' ? '' : 'desde '}{precio(o.precio, o.unidad)}</span>
            <span className="col-span-2 text-[12.5px] leading-snug text-[#6b6455]">{o.perfil}{o.destaca ? `. ${o.destaca}` : ''}. <a href={o.u} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 underline decoration-[#8a7f6e]/30 underline-offset-2 hover:text-azul">{o.fuente}<ExternalLink className="h-3 w-3" /></a></span>
            {g && <span className="col-span-2 text-[12.5px] text-[#2f5a3a]">{g.n} clientes en Precio Pagado pagan de mediana {eur(g.med)}{e?.porPersona ? ' por persona' : ''} al año</span>}
          </li>) })}
        {soloGente.map(([c, g]) => <li key={c} className={cn('flex items-baseline justify-between gap-3 px-4 py-3', tuyaN === c && 'bg-[#FBF7F0]')}><span className="text-[14px] font-medium">{c} <span className="font-normal text-[#6b6455]">· según {g.n} clientes</span></span><span className="text-[14px] font-semibold tabular-nums">{eur(g.med)} <span className="text-[12px] font-normal text-[#8a7f6e]">de mediana</span></span></li>)}
      </ul>
      {os.length > 4 && <button type="button" onClick={() => setTodas(t => !t)} className="w-full border-t border-[#F0E8DC] px-4 py-2.5 text-left text-[13px] font-medium text-azul hover:bg-[#FCFAF6]">{todas ? 'Ver menos' : `Ver las ${os.length} ofertas`}</button>}
    </div>
  )
}

function Aportar({ aporte }: { aporte: Aporte }) {
  const [estado, setEstado] = useState<'' | 'enviando' | string>('')
  const hecho = aporte.hecho || (estado && estado !== 'enviando' && estado.startsWith('Gracias'))
  return (
    <div className="flex flex-col gap-4 rounded-[24px] bg-[#EEF5EF] p-5 ring-1 ring-[#CFE3D3] sm:p-6 print:hidden">
      <div className="max-w-[60ch]"><p className="flex items-center gap-2 text-[17px] font-semibold text-[#1F4F36]"><Sparkles className="h-5 w-5" />{hecho ? 'Gracias por sumar lo que pagas' : 'Ayuda a la siguiente persona'}</p>
        <p className="mt-1 text-[14px] leading-relaxed text-[#2f5a3a]">{estado && estado !== 'enviando' ? estado : 'De forma anónima: tipo de seguro, compañía, precio al año y tu edad y provincia aproximadas. Así enseñamos lo que paga la gente en cada compañía.'}</p></div>
      {!hecho && <button type="button" disabled={estado === 'enviando'} onClick={async () => { setEstado('enviando'); setEstado(await aporte.enviar()) }} className="pildora h-12 w-full shrink-0 gap-2 bg-[#1F6B48] px-6 text-[15px] text-white hover:bg-[#185a3c] disabled:opacity-80 sm:w-max">{estado === 'enviando' ? <Pensando frases={['Sumando…']} /> : <><Check className="h-4 w-4" />Sumar mis precios</>}</button>}
    </div>
  )
}
