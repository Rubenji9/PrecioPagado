// Portada: una factura de ejemplo comparándose sola. Una línea de lectura la recorre, cada línea recibe
// su veredicto y abajo aparece el resumen. Con «reducir movimiento» se ve ya terminada.
import { cn } from '@/lib/utils'

const LINEAS = [
  { t: 'Pastillas y discos delanteros', p: 390, h: 290, v: 'Caro', c: 'bg-[#FDEBD9] text-[#9A4A12]', lo: 145, hi: 520, a: 210, b: 350 },
  { t: 'Aceite y filtros', p: 215, h: 230, v: 'Lo habitual', c: 'bg-[#EEF0F4] text-[#2B3550]', lo: 90, hi: 420, a: 185, b: 327 },
  { t: 'Diagnosis con máquina', p: 45, h: 60, v: 'Buen precio', c: 'bg-[#E3F2EA] text-[#1F6B48]', lo: 20, hi: 130, a: 50, b: 80 },
]
const pct = (v: number, lo: number, hi: number) => `${((v - lo) / (hi - lo)) * 100}%`

export function DemoFactura({ className }: { className?: string }) {
  return (
    <figure aria-label="Ejemplo: una factura de taller comparada línea a línea. Pastillas y discos, 390 €, caro; aceite y filtros, 215 €, lo habitual; diagnosis, 45 €, buen precio. En total, unos 70 € más de lo habitual." className={cn('pp-demo relative', className)}>
      <div aria-hidden className="relative overflow-hidden rounded-[22px] bg-white shadow-[0_1px_0_rgba(20,26,46,.04),0_30px_60px_-30px_rgba(20,26,46,.28)] ring-1 ring-[#E6E8EE]">
        <div className="flex items-center justify-between border-b border-[#EEF0F4] px-5 py-3.5">
          <span className="flex items-center gap-2 text-[13px] font-medium text-[#141A2E]"><span className="h-2 w-2 rounded-full bg-[#2E8B64]" />Factura de taller</span>
          <span className="text-[12px] text-[#7A8091]">Ejemplo</span>
        </div>
        <ul className="relative">
          {LINEAS.map((l, i) => (
            <li key={l.t} className="border-b border-[#F1F2F5] px-5 py-4 last:border-0">
              <div className="flex items-baseline justify-between gap-4">
                <span className="min-w-0 text-[14.5px] font-medium text-[#141A2E]">{l.t}</span>
                <span className="shrink-0 text-[17px] font-semibold tabular-nums tracking-tight text-[#141A2E]">{l.p} €</span>
              </div>
              <div className="relative mt-3 h-2">
                <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-[#EEF0F4]" />
                <span className="absolute top-1/2 h-[6px] -translate-y-1/2 rounded-full bg-[#BFE0CF] [animation:pp-aparece_13s_ease-out_infinite_backwards] motion-reduce:animate-none" style={{ left: pct(l.a, l.lo, l.hi), width: `calc(${pct(l.b, l.lo, l.hi)} - ${pct(l.a, l.lo, l.hi)})`, animationDelay: `${1.4 + i * 1.1}s` }} />
                <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#141A2E] shadow [animation:pp-aparece_13s_ease-out_infinite_backwards] motion-reduce:animate-none" style={{ left: pct(l.p, l.lo, l.hi), animationDelay: `${1.6 + i * 1.1}s` }} />
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-3 text-[12.5px]">
                <span className="text-[#7A8091]">Lo habitual: {l.h} €</span>
                <span className={cn('rounded-full px-2.5 py-0.5 font-semibold [animation:pp-sello_13s_cubic-bezier(.34,1.56,.64,1)_infinite_backwards] motion-reduce:animate-none', l.c)} style={{ animationDelay: `${1.8 + i * 1.1}s` }}>{l.v}</span>
              </div>
            </li>
          ))}
          <span className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-[#F0A979]/25 to-transparent [animation:pp-lee_13s_linear_infinite_backwards] motion-reduce:hidden" style={{ animationDelay: '.8s' }} />
        </ul>
        <div className="flex items-center justify-between gap-3 bg-[#141A2E] px-5 py-4 text-white [animation:pp-aparece_13s_ease-out_infinite_backwards] motion-reduce:animate-none" style={{ animationDelay: '5.2s' }}>
          <span className="text-[14px] text-white/70">En total</span>
          <span className="text-[15.5px] font-semibold">Unos 70 € más de lo habitual</span>
        </div>
      </div>
    </figure>
  )
}
