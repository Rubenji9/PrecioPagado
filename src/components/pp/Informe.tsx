// Informe Precio Pagado 2026: tres hallazgos con cifras congeladas a una fecha (src/data/informe2026.json, lo genera
// scripts/informe2026.mts), cómo se ha hecho y sus límites, los datos en CSV y los gráficos para insertar.
// Pensado para que un periodista pueda comprobar cada cifra en un clic.
import { CALCULADORAS } from '@/lib/calculadoras'
import { InsertarCalculadora } from './Insertar'
import { Download, ExternalLink, Mail } from 'lucide-react'
import D from '@/data/informe2026.json'
import { eur, redondo } from '@/lib/datos'
import { numero } from '@/lib/catalogo'
import { url } from '@/lib/ruta'
import { LED_FUENTE } from './Led'

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const mes = (f: string) => { const m = /^(\d{4})-(\d{2})/.exec(f); return m ? `${MESES[+m[2] - 1]} de ${m[1]}` : f.slice(0, 4) }
const fechaLarga = (f: string) => { const [a, m, d] = f.split('-'); return `${+d} de ${MESES[+m - 1]} de ${a}` }
const exacto = (v: number) => v.toLocaleString('es-ES', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €'
const coma = (v: number) => String(v).replace('.', ',')

// Regla con puntos: cada precio en su sitio, una franja opcional (lo habitual) y marcas destacadas
function Regla({ puntos, max, franja, marca, etiqueta }: { puntos: { v: number; rojo?: boolean }[]; max: number; franja?: [number, number]; marca?: { v: number; t: string }; etiqueta: string }) {
  const x = (v: number) => `${Math.min(100, (v / max) * 100)}%`
  return (
    <figure className="mt-6" aria-label={etiqueta}>
      <div className="relative h-24">
        <div className="absolute inset-x-0 bottom-6 h-[3px] rounded-full bg-[#e3d8c6] dark:bg-white/15" />
        {franja && <div className="absolute bottom-[18px] h-[19px] rounded-full bg-[#7FB596]/45" style={{ left: x(franja[0]), width: `calc(${x(franja[1])} - ${x(franja[0])})` }} />}
        {marca && <div className="absolute bottom-6 flex -translate-x-1/2 flex-col items-center" style={{ left: x(marca.v) }}><span className="whitespace-nowrap rounded-full bg-azul px-2.5 py-1 text-[12.5px] font-semibold text-suave">{marca.t}</span><span className="h-8 w-[2px] bg-azul" /></div>}
        {puntos.map((p, i) => <span key={i} className={`absolute bottom-[19px] h-[17px] w-[17px] -translate-x-1/2 rounded-full ring-2 ring-white dark:ring-[#131a2e] ${p.rojo ? 'bg-[#D9503C]' : 'bg-melocoton'}`} style={{ left: x(p.v) }} />)}
        <span className="absolute bottom-0 left-0 text-[12.5px] text-[#8a7f6e]">0 €</span>
        <span className="absolute bottom-0 right-0 text-[12.5px] text-[#8a7f6e]">{eur(max)}</span>
      </div>
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-[#6b6455]">
        {puntos.some(p => p.rojo) && <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#D9503C]" />Reclamación pública</span>}
        {puntos.some(p => !p.rojo) && <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-melocoton" />Tarifa publicada</span>}
        {franja && <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-full bg-[#7FB596]/60" />La mitad de los precios</span>}
      </figcaption>
    </figure>
  )
}

function Hallazgo({ n, titulo, cifra, cifraNota, children }: { n: number; titulo: string; cifra: string; cifraNota: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`h${n}`} className="rounded-[28px] bg-white p-6 ring-1 ring-[#eadfce] sm:p-8">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-10">
        <div className="min-w-0">
          <p className="text-[14px] font-medium text-[#8a7f6e]">Hallazgo {n} de 3</p>
          <h2 id={`h${n}`} className="mt-1 text-[24px] font-semibold leading-tight sm:text-[28px]">{titulo}</h2>
          <div className="mt-4 space-y-3 text-[16px] leading-relaxed text-[#4a4538]">{children}</div>
        </div>
        <div className="rounded-[22px] bg-azul p-5 text-suave lg:self-start">
          <p className="whitespace-nowrap text-[46px] leading-none text-melocoton sm:text-[54px]" style={LED_FUENTE}>{cifra}</p>
          <p className="mt-2 text-[14px] leading-snug text-suave/75">{cifraNota}</p>
        </div>
      </div>
    </section>
  )
}

const Fuentes = ({ xs }: { xs: { t: string; u: string }[] }) => (
  <ul className="mt-4 space-y-1.5 border-t border-dashed border-[#e3d8c6] pt-4 text-[13.5px]">{xs.map(x => <li key={x.u + x.t}><a href={x.u} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-1 text-azul/80 underline decoration-azul/25 underline-offset-2 hover:text-azul">{x.t}<ExternalLink aria-hidden className="mt-[3px] h-3 w-3 shrink-0" /></a></li>)}</ul>
)

export function Informe() {
  const ns = D.notaSimple, ce = D.cerrajero, inc = D.incineracion
  const iframe = (ruta: string, t: string) => `<iframe src="https://preciopagado.es/insertar/${ruta}" title="${t}: lo que paga la gente (Precio Pagado)" width="100%" height="330" style="border:0;border-radius:16px;max-width:640px" loading="lazy"></iframe>`
  return (
    <main className="bg-suave text-azul">
      <section className="mx-auto max-w-[1100px] px-4 pb-8 pt-10 sm:px-8 sm:pt-14">
        <p className="text-[15px] font-medium text-[#8a7f6e]">Datos a {fechaLarga(D.fecha)}</p>
        <h1 className="display mt-3 max-w-[920px] text-[38px] leading-[1.02] sm:text-[60px]">Lo que se cobra, y lo que se cobra de más</h1>
        <p className="mt-2 text-[20px] font-medium text-[#6b6455]">Informe Precio Pagado 2026</p>
        <p className="mt-6 max-w-[720px] text-[18px] leading-relaxed text-[#4a4538]">Una nota simple del Registro cuesta {exacto(ns.oficial.p)} en la sede oficial. En reclamaciones públicas hay quien ha pagado entre {exacto(ns.min)} y {exacto(ns.max)} por ella en webs intermediarias: hasta {coma(ns.veces)} veces más. Es uno de los tres hallazgos de este informe, hecho con {numero(D.totales.precios)} precios reales de {D.totales.sectores} sectores, cada uno con su fuente.</p>
        <dl className="mt-8 grid max-w-[760px] grid-cols-2 gap-3 sm:grid-cols-4">{[
          [numero(D.totales.precios), 'precios con su fuente'], [String(D.totales.pagados), 'pagados de verdad'], [String(D.totales.trabajos), 'trabajos distintos'], [String(D.totales.sectores), 'sectores'],
        ].map(([v, t]) => <div key={t} className="rounded-[18px] bg-white p-4 ring-1 ring-[#eadfce]"><dt className="sr-only">{t}</dt><dd className="text-[28px] leading-none" style={LED_FUENTE}>{v}</dd><dd className="mt-1.5 text-[13.5px] text-[#6b6455]">{t}</dd></div>)}</dl>
      </section>

      <div className="mx-auto max-w-[1100px] space-y-5 px-4 sm:px-8">
        <Hallazgo n={1} titulo="La nota simple que cuesta 10,91 € y se paga hasta a 54 €" cifra={`×${coma(ns.veces)}`} cifraNota={`lo máximo pagado en una web intermediaria frente a la tarifa oficial`}>
          <p>La nota simple de una finca cuesta {ns.oficial.n} ({exacto(ns.oficial.p)}) si se pide en la sede electrónica oficial de los Registradores. Lo fija el arancel publicado en el BOE.</p>
          <p>En {ns.casos.length} reclamaciones públicas presentadas en OCU entre {mes(ns.casos.reduce((a, c) => c.fecha < a ? c.fecha : a, ns.casos[0].fecha))} y {mes(ns.casos.reduce((a, c) => c.fecha > a ? c.fecha : a, ns.casos[0].fecha))}, la gente cuenta que pagó entre {exacto(ns.min)} y {exacto(ns.max)} en webs que no eran la oficial, con cargos de «prioridad» o «urgencia». En uno de los casos, la nota pagada como urgente no llegó en el plazo prometido.</p>
          <p>Las reclamaciones repiten el mismo patrón: la web anuncia un precio bajo y el cargo final es mucho mayor. {ns.patron.map((x, i) => <span key={x.u}>{i ? ' En otra, ' : 'En una, '}se anunciaban <a href={x.u} target="_blank" rel="noopener noreferrer" className="underline decoration-azul/25 underline-offset-2">{exacto(x.anunciado)} y se cobraron {exacto(x.cobrado)}</a>.</span>)} Las {ns.casos.length} de este informe son una muestra: en la plataforma pública de OCU hay muchas más con el mismo patrón.</p>
          <Regla etiqueta="Precio oficial frente a lo pagado en webs intermediarias" max={60} marca={{ v: ns.oficial.p, t: `Oficial ${exacto(ns.oficial.p)}` }} puntos={ns.casos.map(c => ({ v: c.p, rojo: true }))} />
          <p className="text-[14.5px] text-[#6b6455]">Cómo evitarlo: pedirla solo en la sede oficial de los Registradores (registradores.org) y desconfiar de webs que cobran «urgencia» por un documento que la sede ya entrega rápido.</p>
          <Fuentes xs={[{ t: ns.oficial.fuente, u: ns.oficial.u }, ...ns.casos.map(c => ({ t: `Reclamación pública en OCU, ${mes(c.fecha)}: ${exacto(c.p)}`, u: c.u }))]} />
        </Hallazgo>

        <Hallazgo n={2} titulo="Abrir una puerta: 83 € lo habitual, hasta 781 € en reclamaciones" cifra={eur(redondo(ce.max))} cifraNota={`el cobro más alto denunciado por abrir una puerta sin romper la cerradura; lo habitual son ${eur(redondo(ce.habitual.med))}`}>
          <p>Con {ce.habitual.n} precios de {ce.habitual.desde} a {ce.habitual.hasta}, lo habitual por abrir una puerta cerrada en horario normal es {eur(redondo(ce.habitual.med))}, y la mitad está entre {eur(redondo(ce.habitual.lo))} y {eur(redondo(ce.habitual.hi))}.</p>
          <p>En {ce.casos.length} reclamaciones públicas en OCU hay cobros de entre {eur(redondo(ce.min))} y {eur(redondo(ce.max))} por aperturas en las que no se rompió nada: con una lámina, con ganzúa o con la llave puesta por dentro. El más caro fue un viernes a las 20:00 e incluía 380 € de desplazamiento.</p>
          <Regla etiqueta="Lo habitual frente a los cobros denunciados" max={850} franja={[ce.habitual.lo, ce.habitual.hi]} marca={{ v: ce.habitual.med, t: `Habitual ${eur(redondo(ce.habitual.med))}` }} puntos={ce.casos.map(c => ({ v: c.p, rojo: true }))} />
          <p className="text-[14.5px] text-[#6b6455]">Fuera de horario es normal que cueste más, pero hay que decirlo antes. Antes de llamar, conviene mirar si el seguro de hogar cubre la cerrajería urgente: muchos lo hacen.</p>
          <Fuentes xs={[{ t: `Los ${ce.habitual.n} precios de referencia, cada uno con su fuente`, u: `https://preciopagado.es/${ce.habitual.ruta}` }, ...ce.casos.map(c => ({ t: `Reclamación pública en OCU, ${mes(c.fecha)}: ${eur(redondo(c.p))}`, u: c.u }))]} />
        </Hallazgo>

        <Hallazgo n={3} titulo={`Un funeral con incineración: de ${numero(inc.min)} a ${eur(inc.max)} según la funeraria`} cifra={`×${coma(inc.veces)}`} cifraNota="lo que va de la tarifa publicada más barata a la más cara de un funeral con incineración">
          <p>Hemos reunido {inc.tarifas} tarifas publicadas en {inc.habitual.desde}–{inc.habitual.hasta} por funerarias de distintas ciudades para un funeral con incineración. Lo que incluye cada una varía (velatorio, ataúd, traslados), pero el abanico es amplio: van de {eur(inc.min)} a {eur(inc.max)}. Lo habitual son {eur(redondo(inc.habitual.med))}, y la mitad está entre {eur(redondo(inc.habitual.lo))} y {eur(redondo(inc.habitual.hi))}.{inc.ocu2021 ? ` Como referencia, el estudio de OCU de 2021 dio una media de ${eur(inc.ocu2021.p)}.` : ''}</p>
          <Regla etiqueta="Tarifas publicadas de un funeral con incineración" max={4500} franja={[inc.habitual.lo, inc.habitual.hi]} marca={{ v: inc.habitual.med, t: `Habitual ${eur(redondo(inc.habitual.med))}` }} puntos={inc.valores.map(v => ({ v }))} />
          <p className="text-[14.5px] text-[#6b6455]">La familia puede elegir funeraria (no tiene que ser la del hospital o la residencia) y pedir presupuesto desglosado sin compromiso. Y antes de contratar conviene comprobar si la persona tenía seguro de decesos.</p>
          <Fuentes xs={[{ t: 'Las tarifas, cada una con su fuente', u: `https://preciopagado.es/${inc.habitual.ruta}` }, ...(inc.ocu2021 ? [{ t: inc.ocu2021.fuente, u: inc.ocu2021.u }] : [])]} />
        </Hallazgo>
      </div>

      <section className="mx-auto mt-12 max-w-[1100px] px-4 sm:px-8" aria-labelledby="metodo">
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <h2 id="metodo" className="text-[24px] font-semibold">Cómo se ha hecho</h2>
            <ul className="mt-4 space-y-3 text-[15.5px] leading-relaxed text-[#4a4538]">
              <li><b className="font-semibold text-azul">De dónde salen los precios.</b> Facturas y presupuestos que la gente ha contado en reclamaciones públicas, foros y facturas subidas a la web; tarifas que publican los propios negocios; aranceles y tarifas oficiales; y estudios publicados. Cada precio tiene su enlace a la fuente.</li>
              <li><b className="font-semibold text-azul">Qué es «lo habitual».</b> La mediana de los precios comparables (pagados, presupuestos y tarifas) de los últimos años. Las reclamaciones no cuentan para lo habitual: se enseñan aparte.</li>
              <li><b className="font-semibold text-azul">Sin nombres.</b> No señalamos a ningún negocio: el informe trata de precios, no de quién los cobra.</li>
              <li><b className="font-semibold text-azul">Cifras congeladas.</b> Las de esta página son las del {fechaLarga(D.fecha)} y no cambian. La web se actualiza con cada precio nuevo, así que allí pueden variar.</li>
            </ul>
          </div>
          <div>
            <h2 className="text-[24px] font-semibold">Sus límites</h2>
            <ul className="mt-4 space-y-3 text-[15.5px] leading-relaxed text-[#4a4538]">
              <li>No es una encuesta ni una muestra representativa de España: son los precios que hemos podido reunir y comprobar. Por eso cada hallazgo dice con cuántos precios está hecho.</li>
              <li>Las reclamaciones públicas cuentan casos concretos que alguien ha denunciado. Sirven para saber qué ocurre, no para decir cuánto ocurre.</li>
              <li>Las tarifas publicadas son lo que anuncia un negocio; el precio final puede variar.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-12 max-w-[1100px] px-4 pb-16 sm:px-8" aria-labelledby="prensa">
        <div className="rounded-[28px] bg-azul p-6 text-suave sm:p-8">
          <h2 id="prensa" className="text-[24px] font-semibold">Para medios</h2>
          <p className="mt-2 max-w-[640px] text-[15.5px] leading-relaxed text-suave/80">Puedes usar las cifras y los gráficos citando «Precio Pagado» con un enlace a esta página. Si necesitas otro dato o una entrevista, escríbenos.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href="/informe-2026-datos.csv" download className="pildora h-12 gap-2 bg-melocoton px-5 text-[15px] font-semibold text-azul hover:bg-[#f4b98f]"><Download className="h-4 w-4" />Descargar los {numero(D.totales.precios)} precios (CSV)</a>
            <a href="mailto:hola@preciopagado.es?subject=Informe%20Precio%20Pagado%202026" className="pildora h-12 gap-2 bg-suave/10 px-5 text-[15px] font-semibold text-suave ring-1 ring-suave/25 hover:bg-suave/15"><Mail className="h-4 w-4" />hola@preciopagado.es</a>
          </div>
          <h3 className="mt-8 text-[16px] font-semibold">Gráficos para insertar</h3>
          <p className="mt-1 text-[14px] text-suave/70">Se actualizan solos con los precios nuevos. Copia el código en tu web.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">{[['cerrajeros/apertura', 'Abrir una puerta'], ['funerarias/incineracion', 'Funeral con incineración']].map(([r, t]) => (
            <div key={r} className="rounded-[18px] bg-suave/10 p-4 ring-1 ring-suave/15">
              <p className="text-[14.5px] font-semibold">{t}</p>
              <code className="mt-2 block break-all rounded-[10px] bg-black/25 p-3 text-[12px] leading-relaxed text-suave/85">{iframe(r, t)}</code>
            </div>))}
          </div>
          <h3 className="mt-8 text-[16px] font-semibold">Calculadoras para insertar</h3>
          <p className="mt-1 max-w-[640px] text-[14px] text-suave/70">Para que tus lectores hagan la cuenta dentro del artículo: la calculadora entera, con los precios al día y sus fuentes. Elige una y copia el código.</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">{CALCULADORAS.map(c => (
            <li key={c.slug} className="flex items-center justify-between gap-3 rounded-[16px] bg-suave/10 py-2.5 pl-4 pr-2.5 ring-1 ring-suave/15">
              <span className="min-w-0 text-[14.5px] font-medium leading-snug">{c.t}</span>
              <InsertarCalculadora slug={c.slug} titulo={c.t} texto="Código" className="pildora h-9 shrink-0 gap-1.5 bg-melocoton px-3.5 text-[13.5px] font-semibold text-azul hover:bg-[#f4b98f]" />
            </li>))}
          </ul>
        </div>
        <p className="mt-6 text-[14px] text-[#8a7f6e]">Más: <a href={url('es-normal')} className="underline underline-offset-2">¿Es normal lo que me han cobrado?</a> · <a href={url('indice')} className="underline underline-offset-2">Índice mensual de precios</a></p>
      </section>
    </main>
  )
}
