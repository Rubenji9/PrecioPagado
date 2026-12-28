// Nada más enviar la factura: el veredicto de lo que pagó y un «compártelo» directo (enlace o imagen para Stories).
// Usa el mismo análisis y la misma tarjeta que el comprobador, así lo que comparte es igual a lo que ve quien lo abre.
import { useEffect, useState } from 'react'
import { Share2, Smartphone, Check } from 'lucide-react'
import { OPCIONES, analizar, juzgar, cifraRara, enlaceDe, nombreSector } from '@/lib/comprobar'
import { dibujarTarjeta } from '@/lib/tarjetaStory'
import { eur, redondo } from '@/lib/datos'
import { medir } from '@/lib/medir'
import { cn } from '@/lib/utils'

type T = { clave: string; nombre: string }
const ETIQUETA = { bien: 'buen precio', normal: 'un precio normal', caro: 'caro' } as const

export function CompartirFactura({ sector, trabajos, precios, presupuesto }: { sector: string; trabajos: T[]; precios: number[]; presupuesto?: boolean }) {
  // El primer trabajo que se puede comparar (con su precio y bastantes casos)
  const i = trabajos.findIndex((t, j) => precios[j] > 0 && OPCIONES.some(o => o.sector === sector && o.k === t.clave))
  const op = i >= 0 ? OPCIONES.find(o => o.sector === sector && o.k === trabajos[i].clave)! : null
  const precio = i >= 0 ? Math.round(precios[i] * 100) / 100 : null
  const a = op ? analizar(op) : null, s = a?.s
  const juzgable = !!(a && s && !s.pocos && precio && !cifraRara(a, precio) && juzgar(a, precio))
  const ver: keyof typeof ETIQUETA | null = juzgable ? (precio! < s!.p25 ? 'bien' : precio! <= s!.p75 ? 'normal' : 'caro') : null
  const [aviso, setAviso] = useState(''), [haciendo, setHaciendo] = useState(false), [story, setStory] = useState<{ url: string; blob: Blob } | null>(null)
  useEffect(() => () => { if (story) URL.revokeObjectURL(story.url) }, [story])
  if (!op || !a || !s || !precio) return null

  const verbo = presupuesto ? 'Me piden' : 'Pagué'
  const texto = ver ? `${verbo} ${eur(precio)} por ${op.nombre.toLowerCase()} y según Precio Pagado es ${ETIQUETA[ver]} (lo habitual ronda ${eur(redondo(s.med))}). ¿Tú cuánto pagaste? Compruébalo:`
    : `${verbo} ${eur(precio)} por ${op.nombre.toLowerCase()}. Mira lo que paga la gente de verdad y compara el tuyo:`
  const enlace = enlaceDe(op, precio)
  const compartir = async () => {
    medir('compartir', { sector: op.sector, k: op.k, veredicto: 'tras_subir' })
    try {
      if (navigator.share) { await navigator.share({ title: 'Precio Pagado', text: texto, url: enlace }); return }
      await navigator.clipboard.writeText(`${texto} ${enlace}`); setAviso('Enlace copiado. Pégalo donde quieras.'); setTimeout(() => setAviso(''), 4000)
    } catch (e) { if ((e as Error)?.name !== 'AbortError') setAviso(`${texto} ${enlace}`) }
  }
  const imagen = async () => {
    setHaciendo(true)
    try {
      const blob = story?.blob ?? await dibujarTarjeta({
        sector: nombreSector(op.sector), trabajo: op.nombre, precio: ver ? precio : null, veredicto: ver,
        med: s.med, p25: s.p25, p75: s.p75, min: s.min, max: s.max, n: s.n, pagados: s.pagados, valores: a.valores.map(x => x.v),
      })
      if (!story) setStory({ url: URL.createObjectURL(blob), blob })
      medir('story', { sector: op.sector, k: op.k, veredicto: 'tras_subir' })
      const f = new File([blob], `precio-pagado-${op.k}.png`, { type: 'image/png' })
      try { if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title: 'Precio Pagado', text: `${texto} ${enlace}` }); return } } catch (e) { if ((e as Error)?.name === 'AbortError') return }
      const l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = f.name; l.click()
    } finally { setHaciendo(false) }
  }
  const color = ver === 'bien' ? 'bg-[#EEF5EF] text-[#1F4F36]' : ver === 'caro' ? 'bg-[#FBE7DD] text-[#9b3b14]' : 'bg-[#F6F0E6] text-azul'
  return (
    <div className="pp-compartir-factura mx-auto mt-6 max-w-md rounded-[20px] bg-[#FCF9F4] p-4 text-left ring-1 ring-[#EADFCE] sm:p-5">
      <p className="text-[13px] font-semibold text-[#B9562B]">Tu {presupuesto ? 'presupuesto' : 'factura'}, comparada</p>
      <p className="mt-1 text-[16px] font-semibold leading-snug text-azul">{op.nombre}: {eur(precio)}{ver && <span className={cn('ml-2 inline-block rounded-full px-2.5 py-0.5 align-middle text-[12.5px] font-semibold', color)}>{ver === 'bien' ? 'Buen precio' : ver === 'caro' ? 'Caro' : 'Lo habitual'}</span>}</p>
      <p className="mt-1 text-[14px] leading-snug text-[#5f594d]">Lo habitual ronda {eur(redondo(s.med))}; la mitad paga entre {eur(redondo(s.p25))} y {eur(redondo(s.p75))}. {ver === 'caro' ? 'Compártelo: a quien le pidan lo mismo le puede ahorrar pagar de más.' : 'Compártelo: al siguiente que lo pague le sirve de referencia.'}</p>
      <div className="mt-3.5 flex flex-wrap gap-2">
        <button type="button" onClick={compartir} className="pildora h-11 gap-2 bg-melocoton px-5 text-[14.5px] font-semibold text-azul hover:bg-[#f4b98f]">{aviso.startsWith('Enlace') ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}Compartir</button>
        <button type="button" onClick={imagen} disabled={haciendo} className="pildora h-11 gap-2 bg-white px-5 text-[14.5px] font-semibold text-azul ring-1 ring-[#E3D8C6] hover:bg-[#F6F0E6] disabled:opacity-60"><Smartphone className="h-4 w-4" />{haciendo ? 'Creando…' : 'Imagen para Stories'}</button>
      </div>
      {aviso && <p role="status" className="mt-2 break-words text-[13px] text-[#5f594d]">{aviso}</p>}
    </div>
  )
}
