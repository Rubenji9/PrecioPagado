// Piezas para que se vea qué hacemos con los datos: el ejemplo de factura tapada (antes / después),
// la foto de la factura que sube la persona (difuminada, nunca se publica) y cómo se calcula un resultado.
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { EyeOff, Eye, FileText, ShieldCheck, ChevronDown, Mail, ScanLine } from 'lucide-react'
import { TITULAR } from './Legal'
import { cn } from '@/lib/utils'
import { ACTUALIZADO } from '@/lib/actualizado'
import type { Zona } from '@/lib/firebase'
import { useZonas, type Objetivos } from '@/lib/zonasFactura'

// Imágenes servidas junto a la web (en la vista previa van al lado del documento)
const img = (n: string) => (/preciopagado/.test(location.hostname) ? '/' : '') + n
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
export const fechaActualizado = () => { const [a, m, d] = ACTUALIZADO.split('-'); return `${+d} ${MESES_CORTOS[+m - 1]} ${a}` }
export const correoCorreccion = (que = '') => `mailto:${TITULAR.email}?subject=${encodeURIComponent('Corrección en Precio Pagado' + (que ? `: ${que}` : ''))}`

// Antes y después de una factura de ejemplo: se arrastra para ver qué se tapa
export function EjemploFactura({ className }: { className?: string }) {
  const [x, setX] = useState(52)
  return (
    <div className={cn('relative overflow-hidden rounded-[20px] bg-[#9c8a74] ring-1 ring-[#e3d6c0]', className)} style={{ aspectRatio: '900 / 801' }}>
      <img src={img('ejemplo-factura-original.webp')} alt="Foto de una factura de taller inventada, con el nombre del cliente, su NIF, la matrícula y el negocio" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      <img src={img('ejemplo-factura-tapada.webp')} alt="La misma factura con el nombre, el NIF, la matrícula, el negocio y los datos de pago tapados; se ven los trabajos y los importes" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: `inset(0 0 0 ${x}%)` }} />
      <span aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_12px_rgba(0,0,0,.35)]" style={{ left: `${x}%` }}>
        <span className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[15px] font-semibold text-azul shadow-lg">⇆</span>
      </span>
      <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[12px] font-semibold text-azul">Lo que nos mandas</span>
      <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-azul px-2.5 py-1 text-[12px] font-semibold text-white">Lo que guardamos</span>
      <input type="range" min={4} max={96} value={x} onChange={e => setX(+e.target.value)} aria-label="Desliza para comparar la factura original con la tapada" className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
    </div>
  )
}

// La factura que acaba de subir la persona: difuminada, con lo que pasa con cada dato
export function FotoTapada({ fichero, src }: { fichero: File | null; src?: string }) {
  const esImagen = !!src
  if (!fichero) return null
  return (
    <div className="flex gap-4 rounded-[20px] bg-white p-3 ring-1 ring-[#e3d6c0] sm:p-4">
      <div className="relative h-32 w-24 shrink-0 overflow-hidden rounded-[12px] bg-suave sm:h-36 sm:w-28">
        {esImagen
          ? <img src={src} alt="" aria-hidden className="h-full w-full scale-110 object-cover blur-[7px] saturate-50" />
          : <span aria-hidden className="flex h-full w-full flex-col gap-1.5 bg-white p-3 blur-[1.5px]">{[70, 45, 90, 90, 80, 60, 90, 40].map((w, i) => <span key={i} className="h-1.5 rounded-full bg-azul/15" style={{ width: `${w}%` }} />)}<FileText className="mt-auto h-5 w-5 self-end text-azul/30" /></span>}
        <span className="absolute inset-0 grid place-items-center bg-azul/25"><EyeOff className="h-6 w-6 text-white drop-shadow" /></span>
      </div>
      <div className="min-w-0 text-[14px] leading-snug">
        <p className="font-semibold">Tu factura no se publica</p>
        <ul className="mt-1.5 space-y-1 text-[#5f594d]">
          <li><b className="font-medium text-azul">Se publica:</b> cada trabajo con su precio, la provincia y el mes. Es el ticket de abajo.</li>
          <li><b className="font-medium text-azul">No se guarda:</b> tu nombre, DNI, dirección, teléfono, matrícula ni datos de pago.</li>
          <li><b className="font-medium text-azul">No se publica:</b> el nombre del negocio.</li>
          <li>La factura solo la vemos nosotros, para revisarla. Se borra a los 30 días (si se queda pendiente de revisión, como mucho al año).</li>
        </ul>
      </div>
    </div>
  )
}

// "Cómo calculamos este resultado", plegado al final del resultado del comprobador
export function ComoCalculamos({ sector, n, pagados }: { sector: string; n: number; pagados: number }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <div className="rounded-[18px] bg-white">
      <button type="button" onClick={() => setAbierto(x => !x)} aria-expanded={abierto} className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-[15px] font-semibold">
        <ShieldCheck className="h-5 w-5 text-[#4f7d63]" /><span className="flex-1">Cómo calculamos este resultado</span><ChevronDown className={cn('h-4 w-4 transition-transform', abierto && 'rotate-180')} />
      </button>
      {abierto && <div className="space-y-3 px-4 pb-4 text-[14.5px] leading-relaxed text-[#5f594d]">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Usamos {n} {n === 1 ? 'precio' : 'precios'} de este trabajo: {pagados ? `${pagados} ${pagados === 1 ? 'pagado' : 'pagados'} de verdad (facturas y casos contados por la gente) y el resto ` : ''}{sector === 'talleres' ? 'presupuestos' : 'tarifas publicadas y presupuestos'}.</li>
          <li>Pesa lo reciente: si hay bastantes precios de los últimos 3 años, solo cuentan esos.</li>
          <li>Las guías de precios, los estudios y las reclamaciones de consumo se enseñan aparte y no entran en «lo habitual», para no inflarlo ni rebajarlo.</li>
          <li>«Buen precio» es estar entre el 25 % más barato; «caro», por encima de lo que paga el 75 % de la gente.</li>
          <li>Ningún negocio paga por aparecer ni por cambiar un precio. Datos actualizados el {fechaActualizado()}.</li>
        </ul>
        <p className="flex items-start gap-2 rounded-[12px] bg-suave px-3 py-2.5 text-[13.5px]"><Mail className="mt-0.5 h-4 w-4 shrink-0" /><span>¿Ves un error o eres el negocio? <a href={correoCorreccion()} className="font-medium text-azul underline underline-offset-4">Escríbenos</a> y lo revisamos en 48 horas.</span></p>
      </div>}
    </div>
  )
}

// Tu factura tal cual, con todo tapado menos lo que guardamos: las líneas con su importe, el total y la fecha.
// Las posiciones salen del texto del PDF o de leer la foto en el navegador (ver zonasFactura). Solo lo ve la persona.
const ETIQUETA: Record<Zona['tipo'], string> = { linea: 'Trabajos e importes', total: 'Total', fecha: 'Fecha' }
export function FacturaReal({ fichero, src, objetivos, titulo = 'Tu factura, tal como la guardamos' }: { fichero?: File | null; src: string; objetivos: Objetivos | null; titulo?: string }) {
  const zonas = useZonas(fichero, src, objetivos)
  const [original, setOriginal] = useState(false), [abierto, setAbierto] = useState(false)
  const [nat, setNat] = useState<[number, number] | null>(null), [marco, setMarco] = useState<[number, number]>([0, 0])
  const caja = useRef<HTMLDivElement>(null)
  const id = useId().replace(/:/g, '')
  useEffect(() => { setNat(null); if (!src) return; const i = new Image(); i.onload = () => setNat([i.naturalWidth, i.naturalHeight]); i.src = src }, [src])
  useEffect(() => {
    const el = caja.current; if (!el) return
    const ro = new ResizeObserver(() => setMarco([el.clientWidth, el.clientHeight])); ro.observe(el); return () => ro.disconnect()
  }, [])
  // Pequeña pausa para que se vea el barrido antes de abrir las ventanas
  useEffect(() => { setAbierto(false); if (!zonas?.length) return; const t = setTimeout(() => setAbierto(true), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500); return () => clearTimeout(t) }, [zonas])

  const util = !!zonas && zonas.some(z => z.tipo === 'linea')
  if (!src || !objetivos || (zonas && !util)) return null // si no lo localizamos bien, mejor no enseñarlo
  const listo = util && abierto
  // Marco de alto fijo. Al principio se ve la factura entera; cuando sabemos dónde está lo que guardamos,
  // se acerca a esa parte (con margen, para que se siga viendo lo tapado alrededor)
  const [W, H] = marco
  let R = [0, 0, 1, 1]
  if (listo && zonas?.length) {
    const m = 0.1, u = [Math.min(...zonas.map(z => z.caja[0])), Math.min(...zonas.map(z => z.caja[1])), Math.max(...zonas.map(z => z.caja[2])), Math.max(...zonas.map(z => z.caja[3]))].map(v => v / 1000)
    R = [Math.max(0, u[0] - m), Math.max(0, u[1] - m), Math.min(1, u[2] + m), Math.min(1, u[3] + m)]
  }
  const k = nat && W && H ? Math.min(W / ((R[2] - R[0]) * nat[0]), H / ((R[3] - R[1]) * nat[1])) : 0
  const pw = nat ? nat[0] * k : 0, ph = nat ? nat[1] * k : 0
  const tam = { width: pw, height: ph, left: W / 2 - ((R[0] + R[2]) / 2) * pw, top: H / 2 - ((R[1] + R[3]) / 2) * ph }
  const juntas: Zona[] = []
  for (const z of [...(zonas ?? [])].sort((p, q) => p.caja[1] - q.caja[1])) {
    const u = juntas.find(j => j.tipo === 'linea' && z.tipo === 'linea' && z.caja[1] <= j.caja[3] + 12 && z.caja[3] >= j.caja[1] - 12)
    if (u) u.caja = [Math.min(u.caja[0], z.caja[0]), Math.min(u.caja[1], z.caja[1]), Math.max(u.caja[2], z.caja[2]), Math.max(u.caja[3], z.caja[3])]
    else juntas.push({ tipo: z.tipo, caja: [...z.caja] as Zona['caja'] })
  }
  const cajas = juntas.map(z => { const [a, b, c, d] = z.caja; const px = 10, py = 8; return { ...z, x: Math.max(0, a - px) / 1000, y: Math.max(0, b - py) / 1000, w: (Math.min(1000, c + px) - Math.max(0, a - px)) / 1000, h: (Math.min(1000, d + py) - Math.max(0, b - py)) / 1000 } })
  return (
    <section className="overflow-hidden rounded-[24px] bg-[#131a2e] text-suave shadow-[0_30px_60px_-35px_rgba(10,15,30,.8)]">
      <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-5 sm:px-6">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-[16px] font-semibold text-[#F6F0E6]"><ScanLine className="h-4 w-4 shrink-0 text-melocoton" />{titulo}</h3>
          <p className="mt-0.5 text-[13px] text-white/55">{listo ? `Solo queda a la vista lo que guardamos: ${['los trabajos con su importe', ...(zonas?.some(z => z.tipo === 'total') ? ['el total'] : []), ...(zonas?.some(z => z.tipo === 'fecha') ? ['la fecha'] : [])].join(', ').replace(/, ([^,]*)$/, ' y $1')}.` : 'Buscando en tu factura lo que guardamos…'}</p>
        </div>
        <button type="button" onClick={() => setOriginal(o => !o)} aria-pressed={original} disabled={!listo} className="pildora h-9 shrink-0 gap-1.5 px-3.5 text-[13px] ring-1 ring-white/20 hover:bg-white/10 disabled:opacity-40">{original ? <><EyeOff className="h-4 w-4" /><span className="hidden sm:inline">Ver lo que guardamos</span><span className="sm:hidden">Tapar</span></> : <><Eye className="h-4 w-4" /><span className="hidden sm:inline">Ver la original</span><span className="sm:hidden">Original</span></>}</button>
      </div>
      <div className="px-3 pb-3 sm:px-4 sm:pb-4">
        <div ref={caja} className="relative h-[380px] overflow-hidden rounded-[16px] bg-[#0b0f1c] sm:h-[460px]">
          <div className="absolute overflow-hidden transition-all duration-[900ms] ease-[cubic-bezier(.65,0,.25,1)] motion-reduce:transition-none" style={tam}>
            {/* Fondo: la factura difuminada y oscurecida (lo que no se guarda) */}
            <img src={src} alt="" aria-hidden className={cn('block h-full w-full transition-[filter] duration-700', !original && 'blur-[7px] brightness-[.42] saturate-[.3]')} />
            {/* Encima, la misma imagen nítida recortada a lo que se guarda */}
            <svg aria-hidden className="absolute h-0 w-0"><defs><clipPath id={`zonas-${id}`} clipPathUnits="objectBoundingBox">{cajas.map((c, i) => <rect key={i} x={c.x} y={c.y} width={c.w} height={c.h} rx={0.008} />)}</clipPath></defs></svg>
            {!original && <img src={src} alt="Tu factura con todo tapado salvo los trabajos, los importes, el total y la fecha" className={cn('absolute inset-0 h-full w-full transition-opacity duration-700', listo ? 'opacity-100' : 'opacity-0')} style={{ clipPath: `url(#zonas-${id})` }} />}
            {!original && listo && cajas.map((c, i) => (
              <span key={i} aria-hidden className="pointer-events-none absolute rounded-[5px] ring-[1.5px] ring-melocoton shadow-[0_0_18px_rgba(240,169,121,.35)] motion-safe:animate-[entra_.45s_cubic-bezier(.16,1,.3,1)_both]"
                style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%`, width: `${c.w * 100}%`, height: `${c.h * 100}%`, animationDelay: `${i * 90}ms` }}>
                <span className={cn('absolute left-0 whitespace-nowrap rounded-full bg-melocoton px-2 py-0.5 text-[10.5px] font-semibold text-azul', c.y < 0.04 ? 'top-full mt-1' : '-top-[21px]')}>{ETIQUETA[c.tipo]}</span>
              </span>))}
            {!listo && <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[22%] animate-[escanea_1.6s_cubic-bezier(.45,0,.2,1)_infinite] bg-[linear-gradient(180deg,transparent,rgba(240,169,121,.18)_70%,rgba(240,169,121,.9)_98%,transparent)]" />}
          </div>
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 px-1 text-[12.5px] text-white/65">
          <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-[3px] ring-[1.5px] ring-melocoton" />Se guarda, sin tus datos</li>
          <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-[3px] bg-white/25" />Se descarta: nombre, DNI, dirección, negocio y pago</li>
          <li className="flex items-center gap-2"><EyeOff className="h-3.5 w-3.5" />Esta vista solo la ves tú</li>
        </ul>
      </div>
    </section>
  )
}

// Ejemplo con la factura inventada del taller (solo en la vista previa, para ver cómo queda)
const OBJ_EJEMPLO: Objetivos = { lineas: [{ concepto: 'Kit de embrague Valeo con volante bimasa', importe: 980 }, { concepto: 'Mano de obra (horas)', importe: 364 }, { concepto: 'Líquido de embrague DOT 4', importe: 18 }, { concepto: 'Pequeño material y limpieza', importe: 12 }, { concepto: 'Gestión de residuos', importe: 6.5 }], total: 1670.4, fecha: '2026-12-15' }
export function EjemploFacturaReal() {
  return (
    <main className="bg-suave px-4 py-10 text-azul sm:px-8">
      <div className="mx-auto max-w-[760px]">
        <h1 className="display text-[32px] sm:text-[44px]">Así verá cada persona su factura</h1>
        <p className="mt-2 text-[15.5px] text-[#5f594d]">Ejemplo con una factura inventada. En la web real aparece después de leer la foto que sube la persona.</p>
        <div className="mt-6"><FacturaReal src={img('ejemplo-factura-original.webp')} objetivos={(window as any).__objEjemplo ?? OBJ_EJEMPLO} /></div>
      </div>
    </main>
  )
}
