import { Zap, Flame, Wifi, Droplets, Wrench, PaintRoller, Plug, Stethoscope, PawPrint, Truck, Cog, Timer, Droplet, Disc3, Activity, Snowflake, CircleDot, BatteryCharging, Gauge, ScanSearch, Clock, ClipboardCheck, KeyRound, Flower2, CarFront, Scissors, Heater, ShieldCheck, Smartphone, WashingMachine, Stamp, HeartPulse, Car, Sun, Key, PanelTop, Glasses } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTema } from '@/lib/tema'

export const ICONOS: Record<string, LucideIcon> = { embrague: Cog, distribucion: Timer, aceite: Droplet, frenos: Disc3, amortiguadores: Activity, aire: Snowflake, neumaticos: CircleDot, bateria: BatteryCharging, motor: Gauge, diagnosis: ScanSearch, hora: Clock, itv: ClipboardCheck, lunas: PanelTop, chapa: Car, electricidad: Sun, llaves: Key }

export const ICONOS_SECTOR: Record<string, LucideIcon> = { opticas: Glasses, luz: Zap, gas: Flame, telecos: Wifi, agua: Droplets, talleres: Wrench, reformas: PaintRoller, hogar: Plug, dentistas: Stethoscope, veterinarios: PawPrint, mudanzas: Truck, cerrajeros: KeyRound, funerarias: Flower2, autoescuelas: CarFront, peluqueria_canina: Scissors, climatizacion: Heater, seguros: ShieldCheck, electronica: Smartphone, electrodomesticos: WashingMachine, tramites: Stamp, salud: HeartPulse }

// Logo: una etiqueta de precio colgada de su cordel con un "pagado" (✓) dentro.
// Al pasar por encima se balancea como una etiqueta de verdad y el ✓ se vuelve a dibujar.
export function Logo({ className, claro: claroPedido = true, texto = 1, grande }: { className?: string; claro?: boolean; texto?: number; grande?: boolean }) {
  // En el tema oscuro la etiqueta va siempre en crema
  const tema = useTema(), claro = claroPedido || tema === 'oscuro'
  const fondo = claro ? '#F6F0E6' : '#1F2A48', hueco = claro ? '#1F2A48' : '#F6F0E6'
  const t = grande ? 52 : 36
  return (
    <span className={cn('group/logo inline-flex items-center gap-2.5 tracking-tight', grande ? 'text-[30px]' : 'text-[19px]', className)}>
      <svg width={t} height={t} viewBox="0 0 40 40" aria-hidden data-tema-fijo className="shrink-0 overflow-visible">
        <path d="M6 9 C 2 4, 9 1, 12 6" fill="none" stroke={claro ? '#F6F0E6' : '#1F2A48'} strokeOpacity=".45" strokeWidth="1.6" strokeLinecap="round" className="origin-[12px_9px] transition-transform duration-500 group-hover/logo:rotate-[-14deg]" />
        <g className="origin-[12px_12px] group-hover/logo:animate-[columpio_1.1s_ease-in-out]">
          <path d="M11 4.5 L33 4.5 Q37 4.5 37 8.5 L37 31.5 Q37 35.5 33 35.5 L11 35.5 L3.5 26.5 L3.5 13.5 Z" transform="rotate(-8 20 20)" fill={fondo} />
          <circle cx="10.2" cy="12.4" r="2.3" fill={hueco} transform="rotate(-8 20 20)" />
          <path d="M14.5 21.5 L19.5 26.5 L29 15" fill="none" stroke="#F0A979" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1" transform="rotate(-8 20 20)"
            className="animate-[trazo_.7s_cubic-bezier(.65,0,.35,1)_.3s_both] group-hover/logo:animate-[trazo_.6s_cubic-bezier(.65,0,.35,1)_.15s_both]" />
        </g>
      </svg>
      <span className="inline-block overflow-hidden whitespace-nowrap font-ancha font-semibold" style={{ fontStretch: '118%', letterSpacing: '-0.035em', maxWidth: `${texto * 9}em`, opacity: texto < 0.15 ? 0 : texto, transform: `translateY(${(1 - texto) * 8}px)` }}>precio pagado</span>
    </span>
  )
}

export { ir, url } from '@/lib/ruta'

export function Tono({ tono, children, className }: { tono: string; children: React.ReactNode; className?: string }) {
  const c: Record<string, string> = { bien: 'bg-bien/10 text-bien', ojo: 'bg-ojo/12 text-[hsl(32_90%_36%)] dark:text-ojo', caro: 'bg-caro/10 text-caro', info: 'bg-accent text-accent-foreground' }
  return <span className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold', c[tono], className)}>{children}</span>
}
