// Siete calculadoras más: factura de la luz, fibra y móvil, pagar a plazos, tener un perro o un gato, el coche al
// año, reparar o comprar y el seguro de decesos. Las cuentas y las normas están en src/lib/calculadoras-mas.ts.
import { useMemo } from 'react'
import { ArrowRight, Info } from 'lucide-react'
import {
  APARATOS, arregloDe, calcularCoche, calcularDec, calcularFin, calcularLuz, calcularMasc, calcularRep, calcularTel, COMBUSTIBLE, cocheInicial, costeServicio, juegoNeumaticos, datosLuz, decInicial,
  finInicial, FUENTES_COCHE, FUENTES_DEC, FUENTES_FIN, FUENTES_LUZ, FUENTES_MASC, FUENTES_REP, FUENTES_TEL, itvs, luzInicial, MANTENIMIENTO, mascInicial, PREGUNTAS_COCHE, PREGUNTAS_DEC,
  PREGUNTAS_FIN, PREGUNTAS_LUZ, PREGUNTAS_MASC, PREGUNTAS_REP, PREGUNTAS_TEL, repInicial, telInicial, unidad,
  type EntradaCoche, type EntradaDec, type EntradaFin, type EntradaLuz, type EntradaMasc, type EntradaRep, type EntradaTel,
} from '@/lib/calculadoras-mas'
import { eurC, textoReferencia } from '@/lib/calculadoras'
import { eur } from '@/lib/datos'
import { url } from '@/lib/ruta'
import { cn } from '@/lib/utils'
import { Cabecera, Campo, Compartir, Elegir, entero, Euros, Fuentes, H2, Otras, SoloWeb, Pasos, Preguntas, Ref, Sello, Subir, Tarjeta, Ticket, useEnDireccion } from './CalcComun'
import { LED_FUENTE } from './Led'
import { AvisoFecha } from './AvisoFecha'
import { AvisoRenovacion } from './Renovacion'
import { NoEncontrada } from './NoEncontrada'

export function PaginaCalculadoraMas({ slug }: { slug: string }) {
  const P: Record<string, () => React.ReactElement> = { 'factura-luz': Luz, 'fibra-movil': Tel, financiar: Fin, 'coste-mascota': Masc, 'coste-coche': Coche, 'reparar-o-comprar': Rep, 'seguro-decesos': Dec }
  const C = P[slug]
  return C ? <C /> : <NoEncontrada />
}

// Piezas de estas páginas
const Pagina = ({ children }: { children: React.ReactNode }) => <main className="bg-suave text-azul">{children}</main>
const Rejilla = ({ children }: { children: React.ReactNode }) => <section className="mx-auto max-w-[1200px] px-4 pb-16 pt-8 sm:px-8"><div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start">{children}</div></section>
const Articulo = ({ children }: { children: React.ReactNode }) => <section className="mx-auto max-w-[1200px] px-4 pb-16 sm:px-8"><article className="max-w-[760px]">{children}</article></section>
function Lineas({ xs }: { xs: { t: string; d: string; v: number; ruta?: string }[] }) {
  return (
    <ul className="mt-1">{xs.map(l => (
      <li key={l.t} className="flex items-start justify-between gap-4 border-b border-dashed border-[#e8dcc8] py-3">
        <span className="min-w-0"><span className="block text-[15px] font-medium">{l.ruta ? <a href={url(l.ruta)} className="underline decoration-azul/20 underline-offset-2">{l.t}</a> : l.t}</span><span className="text-[12.5px] leading-snug text-[#8a7f6e]">{l.d}</span></span>
        <span className="shrink-0 text-[18px] tabular-nums" style={LED_FUENTE}>{eurC(Math.round(l.v * 100) / 100)}</span>
      </li>))}
    </ul>
  )
}
const Total = ({ t, v, nota }: { t: string; v: string; nota?: string }) => (
  <div className="mt-4"><div className="flex items-end justify-between gap-3"><span className="text-[14px] font-semibold">{t}</span><span className="text-[44px] leading-none" style={LED_FUENTE}>{v}</span></div>{nota && <p className="mt-2 text-right text-[13px] text-[#8a7f6e]">{nota}</p>}</div>
)
const Nota = ({ children }: { children: React.ReactNode }) => <p className="mt-4 flex gap-2.5 rounded-[14px] bg-[#fbf1e6] px-4 py-3 text-[14px] leading-relaxed dark:bg-[#2a2219]"><Info aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-[#c0702f]" /><span>{children}</span></p>
const Fila = ({ t, children }: { t: string; children: React.ReactNode }) => <li className="flex flex-wrap items-center justify-between gap-3 py-3"><span className="text-[15px]">{t}</span>{children}</li>
const coma = (v: number, d = 2) => v.toLocaleString('es-ES', { maximumFractionDigits: d })

// ───────── Factura de la luz ─────────
function Luz() {
  const d = useMemo(datosLuz, []), base = useMemo(luzInicial, [])
  const [e, setE] = useEnDireccion<EntradaLuz>(base, (q, b) => ({ kw: entero(q, 'kw', b.kw, 0, 15), kwh: entero(q, 'kwh', b.kwh, 0, 5000), dias: entero(q, 'dias', b.dias, 1, 62), pkwh: entero(q, 'pkwh', b.pkwh, 0, 1), pkw: entero(q, 'pkw', b.pkw, 0, 1), can: q.get('can') === '1', fac: entero(q, 'fac', 0, 0, 5000) }), v => ({ ...v, can: v.can ? 1 : 0 }))
  const pon = <K extends keyof EntradaLuz>(k: K) => (x: EntradaLuz[K]) => setE(o => ({ ...o, [k]: x }))
  const r = calcularLuz(e), barato = d.minKwh && d.minKw ? calcularLuz({ ...e, pkwh: d.minKwh.v, pkw: d.minKw.v }) : null
  const dif = e.fac ? e.fac - r.total : 0
  return (
    <Pagina>
      <Cabecera actual="calculadoras/factura-luz" titulo="¿Cuánto debería pagar de luz?" intro="Pon la potencia y el consumo que vienen en tu factura. Te sale lo que deberías pagar con el precio habitual del kWh y de la potencia, con los impuestos de hoy, y lo comparas con lo que te cobran." />
      <Rejilla>
        <div className="space-y-5">
          <Tarjeta>
            <h2 className="text-[17px] font-semibold">Lo que pone tu factura</h2>
            <div className="mt-4">
              <Campo id="lz-kw" etiqueta="Potencia contratada" ayuda="Si tienes dos (punta y valle), pon la de punta."><Euros id="lz-kw" v={e.kw} cambia={pon('kw')} max={15} unidad="kW" /></Campo>
              <Campo id="lz-kwh" etiqueta="Consumo del periodo"><Euros id="lz-kwh" v={e.kwh} cambia={pon('kwh')} max={5000} unidad="kWh" /></Campo>
              <Campo id="lz-dias" etiqueta="Días que cubre la factura"><Pasos v={e.dias} cambia={pon('dias')} etiqueta="días" min={1} max={62} sufijo="días" /></Campo>
              <Campo id="lz-fac" etiqueta="Lo que te han cobrado (total)" ayuda="Opcional: para compararlo."><Euros id="lz-fac" v={e.fac} cambia={pon('fac')} /></Campo>
            </div>
          </Tarjeta>
          <Tarjeta>
            <h2 className="text-[17px] font-semibold">Los precios</h2>
            <p className="mt-1 text-[13.5px] text-[#8a7f6e]">Salen con lo habitual. Si sabes los tuyos, cámbialos.</p>
            <div className="mt-4">
              <Campo id="lz-pkwh" etiqueta="Precio del kWh" ayuda={<Ref r={d.kwh} />}><Euros id="lz-pkwh" v={e.pkwh} cambia={pon('pkwh')} max={1} unidad="€/kWh" /></Campo>
              <Campo id="lz-pkw" etiqueta="Precio de la potencia, por kW y día" ayuda={<Ref r={d.kw} />}><Euros id="lz-pkw" v={e.pkw} cambia={pon('pkw')} max={1} unidad="€" /></Campo>
              <Campo id="lz-can" etiqueta="¿Vives en Canarias?"><Elegir etiqueta="Canarias" v={e.can ? 1 : 0} cambia={x => pon('can')(x === 1)} opciones={[[0, 'No'], [1, 'Sí']]} /></Campo>
            </div>
          </Tarjeta>
        </div>
        <div aria-live="polite">
          <Ticket titulo="TU FACTURA DE LUZ">
            <Lineas xs={r.lineas} />
            <Total t="Deberías pagar" v={eur(Math.round(r.total * 100) / 100)} nota={`De ellos, ${eur(Math.round(r.impuestos))} son impuestos`} />
            {e.fac > 0 && <p className={cn('mt-3 rounded-[12px] px-3 py-2 text-[14px] leading-snug', dif > 1 ? 'bg-[#fbf1e6] dark:bg-[#2a2219]' : 'bg-[#7FB596]/15')}>{dif > 1 ? <>Te han cobrado <b>{eur(Math.round(dif))}</b> más que la cuenta con precios habituales. Revisa el precio del kWh, la potencia y si llevas servicios añadidos.</> : <>Lo que pagas está en lo habitual o por debajo.</>}</p>}
          </Ticket>
          {barato && <Nota>Con los precios más bajos que tenemos ({unidad(d.minKwh!.v)} el kWh y {unidad(d.minKw!.v)} el kW al día), esta factura serían <b>{eur(Math.round(barato.total))}</b>: {eur(Math.round(r.total - barato.total))} menos, unos {eur(Math.round((r.total - barato.total) * 365 / e.dias))} al año.</Nota>}
          <div className="mt-4 flex flex-wrap gap-2">
            <Compartir cifra={String(Math.round(r.total))} texto={`Mi factura de luz debería ser de ${eur(Math.round(r.total))}. Calcula la tuya:`} />
            <a href={url('luz')} className="pildora h-11 gap-2 bg-white px-5 text-[14.5px] font-semibold ring-1 ring-[#e3d6c0] hover:bg-[#fffdf8]">Ver las tarifas</a>
          </div>
        </div>
      </Rejilla>
      <Articulo>
        <Preguntas qs={PREGUNTAS_LUZ} />
        <Subir titulo="¿Tienes la factura de la luz a mano?" texto="Súbela y comparamos cada línea con lo que paga la gente." />
        <Otras actual="calculadoras/factura-luz" />
        <Fuentes xs={FUENTES_LUZ} />
      </Articulo>
    </Pagina>
  )
}

// ───────── Fibra y móvil ─────────
function Tel() {
  const base = useMemo(telInicial, [])
  const [e, setE] = useEnDireccion<EntradaTel>(base, (q, b) => ({ fibra: (['no', 'normal', '1gb'] as const).find(x => x === q.get('fibra')) ?? b.fibra, lineas: entero(q, 'lineas', b.lineas, 0, 6), datos: (['50', '100', 'ilim'] as const).find(x => x === q.get('datos')) ?? b.datos, pago: entero(q, 'pago', b.pago, 0, 500) }), v => v)
  const pon = <K extends keyof EntradaTel>(k: K) => (x: EntradaTel[K]) => setE(o => ({ ...o, [k]: x }))
  const r = calcularTel(e), nada = e.fibra === 'no' && !e.lineas
  const tono = r.deMas > 3 ? 'rojo' : r.deMas > -1 ? 'naranja' : 'verde'
  return (
    <Pagina>
      <Cabecera actual="calculadoras/fibra-movil" titulo="¿Pagas de más en fibra y móvil?" intro="Dinos qué tienes y cuánto pagas al mes. Te decimos lo que paga la gente por lo mismo y cuánto te ahorrarías al año con lo más barato que tenemos." />
      <Rejilla>
        <Tarjeta>
          <Campo id="tl-f" etiqueta="Fibra en casa"><Elegir etiqueta="Fibra" v={e.fibra} cambia={pon('fibra')} opciones={[['no', 'No tengo'], ['normal', 'Menos de 1 Gb'], ['1gb', '1 Gb o más']]} /></Campo>
          <Campo id="tl-l" etiqueta="Líneas móviles"><Pasos v={e.lineas} cambia={pon('lineas')} etiqueta="líneas" max={6} sufijo={e.lineas === 1 ? 'línea' : 'líneas'} /></Campo>
          {e.lineas > 0 && <Campo id="tl-d" etiqueta="Gigas de cada línea"><Elegir etiqueta="Gigas" v={e.datos} cambia={pon('datos')} opciones={[['50', 'Unos 50 GB'], ['100', '100 GB'], ['ilim', 'Ilimitados']]} /></Campo>}
          <Campo id="tl-p" etiqueta="Lo que pagas al mes, todo junto" ayuda="Sin el móvil a plazos ni la tele."><Euros id="tl-p" v={e.pago} cambia={pon('pago')} max={500} /></Campo>
        </Tarjeta>
        <div aria-live="polite" className="rounded-[28px] bg-azul p-6 text-suave sm:p-7">
          {nada ? <p className="text-[15px] text-suave/75">Elige fibra o al menos una línea.</p> : <>
            <Sello texto={r.deMas > 3 ? 'Pagas de más' : r.deMas > -1 ? 'Lo habitual' : 'Buen precio'} tono={tono} />
            <p className="mt-4 text-[13.5px] text-suave/60">{r.deMas > 0 ? 'Pagas al mes por encima de lo habitual' : 'Pagas al mes por debajo de lo habitual'}</p>
            <p className="mt-1 text-[48px] leading-none text-melocoton" style={LED_FUENTE}>{eur(Math.round(Math.abs(r.deMas)))}</p>
            <ul className="mt-6 space-y-2 border-t border-dashed border-suave/20 pt-5 text-[14.5px]">
              {r.habitual.partes.map(p => <li key={p.t} className="flex justify-between gap-3"><a href={url(p.ruta)} className="text-suave/80 underline decoration-suave/25 underline-offset-2">{p.t}</a><span className="tabular-nums" style={LED_FUENTE}>{eurC(Math.round(p.v * 100) / 100)}</span></li>)}
              <li className="flex justify-between gap-3 pt-1 font-semibold"><span>Lo habitual por lo mismo</span><span style={LED_FUENTE}>{eurC(Math.round(r.habitual.total * 100) / 100)}</span></li>
            </ul>
            {r.ahorroAno > 12 && <p className="mt-5 text-[15px] leading-relaxed text-suave/85">Con lo más barato que tenemos para lo mismo ({eurC(Math.round(r.barato.total * 100) / 100)} al mes) te ahorrarías unos <b className="text-melocoton">{eur(Math.round(r.ahorroAno))}</b> al año.</p>}
            <div className="mt-5"><Compartir cifra={String(Math.round(r.deMas))} texto={r.deMas > 1 ? `Pago ${eur(Math.round(r.deMas))} al mes de más en fibra y móvil. ¿Y tú?` : '¿Pagas de más en fibra y móvil? Compruébalo:'} /></div>
          </>}
        </div>
      </Rejilla>
      <Articulo>
        <H2>Si te suben el precio</H2>
        <p className="mt-3 text-[15.5px] leading-relaxed text-[#5f594d]">Tu compañía tiene que avisarte por escrito al menos un mes antes de cambiar el precio o las condiciones, y decirte que puedes irte sin coste. Desde ese aviso tienes un mes para darte de baja o cambiarte sin pagar permanencia. Si lo que se acaba es una promoción, ese derecho no existe: mira antes la permanencia que te queda.</p>
        <Preguntas qs={PREGUNTAS_TEL} />
        <Subir titulo="¿Tienes la factura del teléfono?" texto="Súbela y la comparamos línea a línea." />
        <Otras actual="calculadoras/fibra-movil" />
        <Fuentes xs={[...FUENTES_TEL, { t: 'Selectra: subida de tarifa, cómo irte sin penalización', u: 'https://selectra.es/internet-telefono/noticias/subida-tarifa-2026-irte-sin-penalizacion' }]} />
      </Articulo>
    </Pagina>
  )
}

// ───────── Pagar a plazos ─────────
function Fin() {
  const base = useMemo(finInicial, [])
  const [e, setE] = useEnDireccion<EntradaFin>(base, (q, b) => ({ precio: entero(q, 'precio', b.precio, 0, 1e6), entrada: entero(q, 'entrada', 0, 0, 1e6), modo: q.get('modo') === 'tin' ? 'tin' : 'cuota', cuota: entero(q, 'cuota', b.cuota, 0, 1e5), tin: entero(q, 'tin', b.tin, 0, 60), n: entero(q, 'n', b.n, 1, 120), com: entero(q, 'com', 0, 0, 1e5) }), v => v)
  const pon = <K extends keyof EntradaFin>(k: K) => (x: EntradaFin[K]) => setE(o => ({ ...o, [k]: x }))
  const r = calcularFin(e), tono = r.sinIntereses ? 'verde' : r.tae < 8 ? 'naranja' : 'rojo'
  return (
    <Pagina>
      <Cabecera actual="calculadoras/financiar" titulo="¿Cuánto pagas de verdad si lo financias?" intro="El implante, la reforma, la caldera o la lavadora a plazos. Pon el precio al contado, la cuota y los meses, y te decimos la TAE real y cuánto pagas de más. También si el «sin intereses» lo es de verdad." />
      <Rejilla>
        <Tarjeta>
          <Campo id="fn-p" etiqueta="Precio si lo pagas al contado"><Euros id="fn-p" v={e.precio} cambia={pon('precio')} max={1e6} /></Campo>
          <Campo id="fn-e" etiqueta="Entrada que pagas al principio"><Euros id="fn-e" v={e.entrada} cambia={pon('entrada')} max={1e6} /></Campo>
          <Campo id="fn-m" etiqueta="¿Qué te han dicho?"><Elegir etiqueta="Qué sabes" v={e.modo} cambia={pon('modo')} opciones={[['cuota', 'La cuota al mes'], ['tin', 'El tipo de interés (TIN)']]} /></Campo>
          {e.modo === 'cuota' ? <Campo id="fn-c" etiqueta="Cuota al mes"><Euros id="fn-c" v={e.cuota} cambia={pon('cuota')} max={1e5} /></Campo>
            : <Campo id="fn-t" etiqueta="TIN"><Euros id="fn-t" v={e.tin} cambia={pon('tin')} max={60} unidad="%" /></Campo>}
          <Campo id="fn-n" etiqueta="Número de cuotas"><div className="flex flex-wrap items-center gap-3"><Pasos v={e.n} cambia={pon('n')} etiqueta="cuotas" min={1} max={120} sufijo="meses" /><span className="flex gap-1.5">{[6, 12, 24, 36].map(n => <button key={n} type="button" onClick={() => pon('n')(n)} className={cn('h-9 rounded-full px-3 text-[13.5px] font-medium ring-1', e.n === n ? 'bg-azul text-white ring-azul' : 'ring-[#e3d6c0] hover:bg-suave')}>{n}</button>)}</span></div></Campo>
          <Campo id="fn-co" etiqueta="Comisión de apertura o de estudio" ayuda="Si te la cobran, en euros."><Euros id="fn-co" v={e.com} cambia={pon('com')} max={1e5} /></Campo>
        </Tarjeta>
        <div aria-live="polite" className="rounded-[28px] bg-azul p-6 text-suave sm:p-7">
          <Sello texto={r.sinIntereses ? 'Sin intereses de verdad' : `TAE ${coma(r.tae, 2)} %`} tono={tono} />
          <p className="mt-4 text-[13.5px] text-suave/60">{r.sinIntereses ? 'Pagas lo mismo que al contado' : 'Pagas de más por los plazos'}</p>
          <p className="mt-1 text-[48px] leading-none text-melocoton" style={LED_FUENTE}>{eur(Math.round(Math.max(0, r.extra)))}</p>
          <ul className="mt-6 space-y-2 border-t border-dashed border-suave/20 pt-5 text-[14.5px]">
            {[['Al contado', e.precio], ...(e.entrada ? [['Entrada', e.entrada]] : []), [`${r.n} cuotas de ${eurC(Math.round(r.cuota * 100) / 100)}`, r.cuota * r.n], ...(e.com ? [['Comisión', e.com]] : []), ['Total a plazos', r.pagado]].map(([t, v]) => (
              <li key={t as string} className={cn('flex justify-between gap-3', t === 'Total a plazos' && 'pt-1 font-semibold')}><span className="text-suave/80">{t}</span><span style={LED_FUENTE}>{eurC(Math.round((v as number) * 100) / 100)}</span></li>))}
          </ul>
          <p className="mt-5 text-[14.5px] leading-relaxed text-suave/80">{r.sinIntereses ? 'Las cuotas suman lo mismo que el precio al contado y no hay comisiones: esta financiación no te cuesta dinero.' : e.com && r.tae > 0 && e.modo === 'tin' && e.tin === 0 ? 'Aunque el TIN sea 0 %, la comisión hace que pagues de más: por eso la TAE no es cero.' : `La TAE recoge los intereses y las comisiones. Compárala con la de un préstamo de tu banco antes de firmar.`}</p>
          <div className="mt-5"><Compartir cifra={String(Math.round(Math.max(0, r.extra)))} texto="¿Cuánto pagas de verdad si lo financias? Calcúlalo:" /></div>
        </div>
      </Rejilla>
      <Articulo>
        <H2>Antes de firmar</H2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">{[
          ['Pide la información por escrito', 'Te tienen que dar las condiciones del crédito antes de firmar, con la TAE y el total a pagar. Esas condiciones valen 14 días.'],
          ['Tienes 14 días para echarte atrás', 'En un crédito al consumo puedes desistir en 14 días naturales sin dar explicaciones ni pagar penalización.'],
          ['Mira el precio al contado', 'Si a plazos el precio es más alto que al contado, ya estás pagando intereses aunque digan 0 %.'],
          ['Pregunta qué pasa si te retrasas', 'Los intereses de demora y las comisiones por impago pueden encarecerlo mucho.'],
        ].map(([t, d]) => <li key={t} className="rounded-[18px] bg-white p-4 ring-1 ring-[#eadfce]"><b className="block text-[15.5px]">{t}</b><span className="mt-1 block text-[14.5px] leading-relaxed text-[#5f594d]">{d}</span></li>)}</ul>
        <Preguntas qs={PREGUNTAS_FIN} />
        <Subir titulo="¿Te han dado un presupuesto para financiar?" texto="Súbelo y te decimos si el precio es el normal antes de que mires los plazos." />
        <Otras actual="calculadoras/financiar" />
        <Fuentes xs={FUENTES_FIN} />
        <p className="mt-6 text-[13px] leading-relaxed text-[#8a7f6e]">Es una cuenta orientativa con cuotas iguales cada mes. No es asesoramiento financiero.</p>
      </Articulo>
    </Pagina>
  )
}

// ───────── Perro o gato al año ─────────
function Masc() {
  const base = useMemo(mascInicial, [])
  const [e, setE] = useEnDireccion<EntradaMasc>(base, (q, b) => ({ esp: q.get('esp') === 'gato' ? 'gato' : 'perro', tam: (['pequeno', 'mediano', 'grande'] as const).find(x => x === q.get('tam')) ?? b.tam, comida: entero(q, 'comida', b.comida, 0, 500), pelu: entero(q, 'pelu', b.pelu, 0, 24), corte: q.get('corte') === '1', rev: entero(q, 'rev', b.rev, 0, 12), vac: entero(q, 'vac', b.vac, 0, 6), rc: q.get('rc') !== '0', primer: q.get('primer') === '1', hembra: q.get('hembra') !== '0', extra: entero(q, 'extra', 0, 0, 1e4) }),
    v => ({ ...v, corte: v.corte ? 1 : 0, rc: v.rc ? 1 : 0, primer: v.primer ? 1 : 0, hembra: v.hembra ? 1 : 0 }))
  const pon = <K extends keyof EntradaMasc>(k: K) => (x: EntradaMasc[K]) => setE(o => ({ ...o, [k]: x }))
  const r = calcularMasc(e)
  const cambiaEsp = (x: 'perro' | 'gato') => setE(o => ({ ...o, esp: x, comida: x === 'perro' ? 47 : 44, pelu: x === 'perro' ? 4 : 0, vac: x === 'perro' ? 2 : 1 }))
  return (
    <Pagina>
      <Cabecera actual="calculadoras/coste-mascota" titulo="¿Cuánto cuesta tener un perro o un gato?" intro="Comida, veterinario, vacunas, peluquería y seguro en un año normal, con lo que se paga en clínicas y peluquerías. Cambia lo que no cuadre con tu caso." />
      <Rejilla>
        <div className="space-y-5">
          <Tarjeta>
            <Campo id="ma-e" etiqueta="¿Perro o gato?"><Elegir etiqueta="Perro o gato" v={e.esp} cambia={cambiaEsp} opciones={[['perro', 'Perro'], ['gato', 'Gato']]} /></Campo>
            {e.esp === 'perro' && <Campo id="ma-t" etiqueta="Tamaño"><Elegir etiqueta="Tamaño" v={e.tam} cambia={pon('tam')} opciones={[['pequeno', 'Pequeño'], ['mediano', 'Mediano'], ['grande', 'Grande']]} /></Campo>}
            <Campo id="ma-c" etiqueta="Comida al mes" ayuda={`Los dueños dicen gastar de media ${e.esp === 'perro' ? '47' : '44'} € al mes (encuesta de OCU).`}><Euros id="ma-c" v={e.comida} cambia={pon('comida')} max={500} /></Campo>
            <Campo id="ma-s" etiqueta="¿Es su primer año?" ayuda="Suma el microchip y la esterilización."><Elegir etiqueta="Primer año" v={e.primer ? 1 : 0} cambia={x => pon('primer')(x === 1)} opciones={[[0, 'No'], [1, 'Sí']]} /></Campo>
            {e.primer && <Campo id="ma-h" etiqueta="¿Hembra o macho?"><Elegir etiqueta="Sexo" v={e.hembra ? 1 : 0} cambia={x => pon('hembra')(x === 1)} opciones={[[1, 'Hembra'], [0, 'Macho']]} /></Campo>}
          </Tarjeta>
          <Tarjeta>
            <h2 className="text-[17px] font-semibold">En un año</h2>
            <ul className="mt-2 divide-y divide-dashed divide-[#e8dcc8]">
              <Fila t="Revisiones en el veterinario"><Pasos v={e.rev} cambia={pon('rev')} etiqueta="revisiones" max={12} /></Fila>
              <Fila t="Vacunas"><Pasos v={e.vac} cambia={pon('vac')} etiqueta="vacunas" max={6} /></Fila>
              <Fila t="Veces en la peluquería"><Pasos v={e.pelu} cambia={pon('pelu')} etiqueta="veces en la peluquería" max={24} /></Fila>
              {e.esp === 'perro' && e.pelu > 0 && <Fila t="¿Baño o baño y corte?"><Elegir etiqueta="Tipo de peluquería" v={e.corte ? 1 : 0} cambia={x => pon('corte')(x === 1)} opciones={[[0, 'Baño'], [1, 'Baño y corte']]} /></Fila>}
              {e.esp === 'perro' && <Fila t="Seguro de responsabilidad civil"><Elegir etiqueta="Seguro" v={e.rc ? 1 : 0} cambia={x => pon('rc')(x === 1)} opciones={[[1, 'Sí'], [0, 'No']]} /></Fila>}
            </ul>
            <div className="mt-2 border-t border-dashed border-[#e8dcc8] pt-4"><Campo id="ma-x" etiqueta="Otros gastos al año" ayuda="Antiparasitarios, juguetes, cama, guardería…"><Euros id="ma-x" v={e.extra} cambia={pon('extra')} /></Campo></div>
          </Tarjeta>
        </div>
        <div aria-live="polite">
          <Ticket titulo={e.esp === 'perro' ? 'TU PERRO, UN AÑO' : 'TU GATO, UN AÑO'}>
            <Lineas xs={r.lineas} />
            <Total t="Al año" v={eur(Math.round(r.total))} nota={`Unos ${eur(Math.round(r.mes))} al mes`} />
          </Ticket>
          <Nota>Según la encuesta de OCU, un {e.esp} cuesta de media {eur(r.ocu)} al año. Esta cuenta no incluye enfermedades ni urgencias: para eso, mira si te compensa un seguro.</Nota>
          <div className="mt-4 flex flex-wrap gap-2">
            <Compartir cifra={`${e.esp}-${Math.round(r.total)}`} texto={`Mi ${e.esp} me cuesta ${eur(Math.round(r.total))} al año. Calcula el tuyo:`} />
            <a href={url('calculadoras/seguro-mascota')} className="pildora h-11 gap-2 bg-white px-5 text-[14.5px] font-semibold ring-1 ring-[#e3d6c0] hover:bg-[#fffdf8]">¿Te compensa un seguro?<ArrowRight className="h-4 w-4" /></a>
          </div>
        </div>
      </Rejilla>
      <Articulo>
        <Preguntas qs={PREGUNTAS_MASC} />
        <Subir titulo="¿Tienes una factura del veterinario o de la peluquería?" texto="Súbela y te decimos si pagaste lo normal." />
        <Otras actual="calculadoras/coste-mascota" />
        <Fuentes xs={FUENTES_MASC} />
      </Articulo>
    </Pagina>
  )
}

// ───────── El coche al año ─────────
function Coche() {
  const base = useMemo(cocheInicial, []), zonas = useMemo(itvs, []), juego = useMemo(juegoNeumaticos, [])
  const [e, setE] = useEnDireccion<EntradaCoche>(base, (q, b) => ({ km: entero(q, 'km', b.km, 0, 2e5), comb: q.get('comb') === 'diesel' ? 'diesel' : 'gasolina', cons: entero(q, 'cons', b.cons, 0, 30), litro: entero(q, 'litro', b.litro, 0, 5), seguro: entero(q, 'seguro', b.seguro, 0, 1e4), edad: entero(q, 'edad', b.edad, 0, 60), zona: zonas.some(z => z.zona === q.get('zona')) ? q.get('zona')! : b.zona, otros: entero(q, 'otros', 0, 0, 1e4), p: Object.fromEntries(MANTENIMIENTO.map(m => [m.k, entero(q, m.k, b.p[m.k], 0, 1e4)])) }),
    v => ({ km: v.km, comb: v.comb, cons: v.cons, litro: v.litro, seguro: v.seguro, edad: v.edad, zona: v.zona, otros: v.otros, ...v.p }))
  const pon = <K extends keyof EntradaCoche>(k: K) => (x: EntradaCoche[K]) => setE(o => ({ ...o, [k]: x }))
  const r = calcularCoche(e)
  const cambiaComb = (c: 'gasolina' | 'diesel') => setE(o => ({ ...o, comb: c, litro: COMBUSTIBLE[c] }))
  return (
    <Pagina>
      <Cabecera actual="calculadoras/coste-coche" titulo="¿Cuánto te cuesta el coche al año?" intro="Combustible, seguro, ITV y mantenimiento. Lo que no se paga cada año (distribución, amortiguadores, ruedas) se reparte por los kilómetros que haces, con los precios que se pagan en los talleres." />
      <Rejilla>
        <div className="space-y-5">
          <Tarjeta>
            <h2 className="text-[17px] font-semibold">Tu coche</h2>
            <div className="mt-4">
              <Campo id="co-km" etiqueta="Kilómetros al año"><Euros id="co-km" v={e.km} cambia={n => pon('km')(Math.round(n))} max={2e5} unidad="km" /></Campo>
              <Campo id="co-c" etiqueta="Combustible"><Elegir etiqueta="Combustible" v={e.comb} cambia={cambiaComb} opciones={[['gasolina', 'Gasolina'], ['diesel', 'Diésel']]} /></Campo>
              <Campo id="co-cons" etiqueta="Consumo"><Euros id="co-cons" v={e.cons} cambia={pon('cons')} max={30} unidad="l/100" /></Campo>
              <Campo id="co-l" etiqueta="Precio del litro" ayuda={`Media de España el ${COMBUSTIBLE.fecha}: ${unidad(COMBUSTIBLE.gasolina)} la gasolina y ${unidad(COMBUSTIBLE.diesel)} el diésel.`}><Euros id="co-l" v={e.litro} cambia={pon('litro')} max={5} /></Campo>
              <Campo id="co-s" etiqueta="Seguro al año" ayuda="La prima media de las pólizas nuevas fue de 456 € en febrero de 2026 (Codeoscopic)."><Euros id="co-s" v={e.seguro} cambia={pon('seguro')} max={1e4} /></Campo>
              <Campo id="co-e" etiqueta="Años del coche" ayuda="Para saber cada cuánto pasa la ITV."><Pasos v={e.edad} cambia={pon('edad')} etiqueta="años" max={40} sufijo="años" /></Campo>
              <Campo id="co-z" etiqueta="ITV de tu comunidad">
                <select id="co-z" value={e.zona} onChange={x => pon('zona')(x.target.value)} className="h-12 w-full max-w-[320px] rounded-full bg-suave px-5 text-[15px] outline-none ring-1 ring-[#e3d6c0] focus:ring-2 focus:ring-azul">
                  {zonas.map(z => <option key={z.zona} value={z.zona}>{z.zona}</option>)}
                </select>
              </Campo>
            </div>
          </Tarjeta>
          <Tarjeta>
            <h2 className="text-[17px] font-semibold">Mantenimiento</h2>
            <p className="mt-1 text-[13.5px] text-[#8a7f6e]">Con lo habitual en talleres. Los intervalos son orientativos: mira el manual de tu coche.</p>
            <div className="mt-4">{MANTENIMIENTO.map(m => (
              <Campo key={m.k} id={`co-${m.k}`} etiqueta={`${m.t}, ${m.nota}`} ayuda={m.k === 'neumaticos' ? (juego ? <>Los cuatro montados: entre {eur(juego.lo)} y {eur(juego.hi)} en los {juego.n} precios que tenemos{juego.n < 5 ? ' (aún pocos)' : ''}. Depende mucho de la medida y de la marca: <a href={url('talleres/neumaticos')} className="underline underline-offset-2">ver los precios</a></> : 'Aún tenemos pocos precios: pon lo que te cuesten.') : undefined}>
                <Euros id={`co-${m.k}`} v={e.p[m.k] ?? 0} cambia={n => setE(o => ({ ...o, p: { ...o.p, [m.k]: n } }))} max={1e4} />
              </Campo>))}
              <Campo id="co-o" etiqueta="Otros al año" ayuda="Impuesto de circulación, aparcamiento, peajes…"><Euros id="co-o" v={e.otros} cambia={pon('otros')} max={1e4} /></Campo>
            </div>
          </Tarjeta>
        </div>
        <div aria-live="polite">
          <Ticket titulo="TU COCHE, UN AÑO">
            <Lineas xs={r.lineas} />
            <Total t="Al año" v={eur(Math.round(r.total))} nota={`${eur(Math.round(r.mes))} al mes · ${coma(r.km, 2)} € por kilómetro`} />
          </Ticket>
          <div className="mt-4 flex flex-wrap gap-2">
            <Compartir cifra={String(Math.round(r.total))} texto={`Mi coche me cuesta ${eur(Math.round(r.total))} al año. Calcula el tuyo:`} />
            <a href={url('talleres')} className="pildora h-11 gap-2 bg-white px-5 text-[14.5px] font-semibold ring-1 ring-[#e3d6c0] hover:bg-[#fffdf8]">Precios de taller</a>
          </div>
        </div>
      </Rejilla>
      <Articulo>
        <SoloWeb><H2>Que no se te pase</H2>
        <div className="mt-4 mb-2 grid gap-3">
          <AvisoFecha tipo="itv" className="bg-white ring-1 ring-[#eadfce]" titulo="Avísame antes de la ITV" texto="Pon la fecha que viene en la tarjeta o en la pegatina del parabrisas. Te mandamos un único email un mes antes." etiquetaFecha="Caduca la ITV" />
          <AvisoRenovacion tipo="coche" className="bg-white ring-1 ring-[#eadfce]" />
        </div></SoloWeb>
        <Preguntas qs={PREGUNTAS_COCHE} />
        <Subir titulo="¿Tienes una factura del taller?" texto="Súbela y te decimos si cada trabajo está en lo normal." />
        <Otras actual="calculadoras/coste-coche" />
        <Fuentes xs={[...FUENTES_COCHE, { t: 'Precios de seguros de coche, cada uno con su fuente', u: 'https://preciopagado.es/seguros/coche' }, { t: 'Tarifa de la ITV de cada comunidad', u: 'https://preciopagado.es/itv' }]} />
      </Articulo>
    </Pagina>
  )
}

// ───────── Reparar o comprar ─────────
function Rep() {
  const base = useMemo(repInicial, [])
  const [e, setE] = useEnDireccion<EntradaRep>(base, (q, b) => ({ ap: APARATOS.find(a => a.k === q.get('ap'))?.k ?? b.ap, edad: entero(q, 'edad', b.edad, 0, 40), rep: entero(q, 'rep', b.rep, 0, 1e4), nuevo: entero(q, 'nuevo', b.nuevo, 0, 1e4) }), v => v)
  const pon = <K extends keyof EntradaRep>(k: K) => (x: EntradaRep[K]) => setE(o => ({ ...o, [k]: x }))
  const r = calcularRep(e), arreglo = arregloDe(e.ap)
  const cambiaAp = (ap: EntradaRep['ap']) => setE(o => ({ ...o, ap, rep: arregloDe(ap)?.v ?? o.rep }))
  return (
    <Pagina>
      <Cabecera actual="calculadoras/reparar-o-comprar" titulo="¿Lo reparo o compro uno nuevo?" intro="Pon el presupuesto de la reparación, lo que cuesta uno nuevo y los años que tiene el tuyo. Repartimos cada opción por los años que le quedan, con la vida media de cada aparato según OCU." />
      <Rejilla>
        <Tarjeta>
          <Campo id="rp-a" etiqueta="¿Qué se ha roto?"><Elegir etiqueta="Aparato" v={e.ap} cambia={cambiaAp} opciones={APARATOS.map(a => [a.k, a.t] as [EntradaRep['ap'], string])} /></Campo>
          <Campo id="rp-e" etiqueta="Años que tiene"><Pasos v={e.edad} cambia={pon('edad')} etiqueta="años" max={40} sufijo="años" /></Campo>
          <Campo id="rp-r" etiqueta="Lo que te piden por repararlo" ayuda={arreglo ? <>{textoReferencia(arreglo)} · <a href={url(arreglo.ruta)} className="underline underline-offset-2">{arreglo.n} precios</a></> : undefined}><Euros id="rp-r" v={e.rep} cambia={pon('rep')} max={1e4} /></Campo>
          <Campo id="rp-n" etiqueta="Lo que cuesta uno nuevo parecido"><Euros id="rp-n" v={e.nuevo} cambia={pon('nuevo')} max={1e4} /></Campo>
        </Tarjeta>
        <div aria-live="polite" className="rounded-[28px] bg-azul p-6 text-suave sm:p-7">
          <Sello texto={r.reparar ? 'Repáralo' : 'Mejor uno nuevo'} tono={r.reparar ? 'verde' : 'naranja'} />
          <p className="mt-4 text-[21px] font-semibold leading-snug">{r.reparar ? 'Repararlo te sale más barato cada año' : 'Comprar uno nuevo te sale más barato cada año'}</p>
          <ul className="mt-6 space-y-3">{[{ t: 'Reparar', v: r.porAnoRep, d: `${eur(e.rep)} entre ${coma(r.quedan, 1)} años que le quedan de media` }, { t: 'Comprar nuevo', v: r.porAnoNuevo, d: `${eur(e.nuevo)} entre ${coma(r.a.vida, 1)} años de vida media` }].map(x => (
            <li key={x.t}>
              <div className="flex items-baseline justify-between gap-3 text-[14.5px]"><span className="font-medium">{x.t}</span><b className="tabular-nums" style={LED_FUENTE}>{eur(Math.round(x.v))} al año</b></div>
              <span className="mt-1 block h-2 rounded-full bg-white/10"><span className="block h-full rounded-full" style={{ width: `${(x.v / Math.max(r.porAnoRep, r.porAnoNuevo, 1)) * 100}%`, background: (x.t === 'Reparar') === r.reparar ? '#F0A979' : 'rgba(246,240,230,.45)' }} /></span>
              <span className="mt-1 block text-[12.5px] text-suave/55">{x.d}</span>
            </li>))}
          </ul>
          {r.garantia && <p className="mt-6 rounded-[14px] bg-[#7FB596]/20 px-4 py-3 text-[14.5px] leading-relaxed">Con {e.edad} {e.edad === 1 ? 'año' : 'años'}, si lo compraste nuevo puede que siga en garantía y te lo tengan que arreglar gratis. <a href={url('calculadoras/garantia')} className="font-semibold underline underline-offset-2">Compruébalo</a>.</p>}
          {r.viejo && <p className="mt-4 text-[14px] leading-relaxed text-suave/75">Ya ha pasado su vida media: aunque lo repares, es más probable que vuelva a fallar pronto.</p>}
          <div className="mt-5"><Compartir cifra={r.reparar ? 'reparar' : 'comprar'} texto="¿Reparar o comprar nuevo? Hazte la cuenta:" /></div>
        </div>
      </Rejilla>
      <Articulo>
        <Preguntas qs={PREGUNTAS_REP} />
        <Subir titulo="¿Te han dado el presupuesto de la reparación?" texto="Súbelo y te decimos si es lo normal, línea a línea." />
        <Otras actual="calculadoras/reparar-o-comprar" />
        <Fuentes xs={FUENTES_REP} />
      </Articulo>
    </Pagina>
  )
}

// ───────── Seguro de decesos ─────────
function Dec() {
  const base = useMemo(decInicial, [])
  const [e, setE] = useEnDireccion<EntradaDec>(base, (q, b) => ({ prima: entero(q, 'prima', b.prima, 0, 1e4), sube: entero(q, 'sube', 0, 0, 20), llevas: entero(q, 'llevas', 0, 0, 80), serv: q.get('serv') === 'incineracion' ? 'incineracion' : 'entierro', coste: entero(q, 'coste', b.coste, 0, 1e5) }), v => v)
  const pon = <K extends keyof EntradaDec>(k: K) => (x: EntradaDec[K]) => setE(o => ({ ...o, [k]: x }))
  const r = calcularDec(e), serv = costeServicio(e.serv)
  const cambiaServ = (s: 'entierro' | 'incineracion') => setE(o => ({ ...o, serv: s, coste: costeServicio(s)?.v ?? o.coste }))
  return (
    <Pagina>
      <Cabecera actual="calculadoras/seguro-decesos" titulo="¿Te compensa el seguro de decesos?" intro="Pon lo que pagas al año y cuánto llevas pagando. Te decimos cuándo lo que suman las cuotas alcanza lo que cuesta el servicio, con los precios que publican las funerarias." />
      <Rejilla>
        <Tarjeta>
          <Campo id="dc-p" etiqueta="Lo que pagas al año" ayuda="Lo ves en el recibo. Como referencia, la prima media va de 154 € (Roams) a 218 € al año en pólizas nuevas (Codeoscopic)."><Euros id="dc-p" v={e.prima} cambia={pon('prima')} max={1e4} /></Campo>
          <Campo id="dc-s" etiqueta="Cuánto te lo suben cada año" ayuda="Mira lo que pagabas el año pasado. Si no lo sabes, déjalo en 0."><Euros id="dc-s" v={e.sube} cambia={pon('sube')} max={20} unidad="%" /></Campo>
          <Campo id="dc-l" etiqueta="Años que llevas pagando"><Pasos v={e.llevas} cambia={pon('llevas')} etiqueta="años" max={80} sufijo="años" /></Campo>
          <Campo id="dc-v" etiqueta="El servicio"><Elegir etiqueta="Servicio" v={e.serv} cambia={cambiaServ} opciones={[['entierro', 'Entierro'], ['incineracion', 'Incineración']]} /></Campo>
          <Campo id="dc-c" etiqueta="Lo que cuesta sin seguro" ayuda={serv ? <>{textoReferencia(serv)} · <a href={url(serv.ruta)} className="underline underline-offset-2">{serv.n} precios</a></> : undefined}><Euros id="dc-c" v={e.coste} cambia={pon('coste')} max={1e5} /></Campo>
        </Tarjeta>
        <div aria-live="polite" className="rounded-[28px] bg-azul p-6 text-suave sm:p-7">
          {r.yaSupera ? <>
            <p className="text-[13.5px] text-suave/60">Lo que llevas pagado, más o menos</p>
            <p className="mt-1 text-[48px] leading-none text-melocoton" style={LED_FUENTE}>{eur(Math.round(r.ya))}</p>
            <p className="mt-4 text-[16px] leading-relaxed text-suave/85">Ya has pagado más de lo que cuesta el servicio sin seguro ({eur(e.coste)}). Si lo mantienes, lo que pagues a partir de ahora es lo que te cuesta la comodidad de que se encarguen ellos.</p>
          </> : <>
            <p className="text-[13.5px] text-suave/60">Lo que suman tus cuotas alcanza lo que cuesta el servicio en</p>
            <p className="mt-1 text-[48px] leading-none text-melocoton" style={LED_FUENTE}>{r.anos == null ? 'más de 80 años' : `${r.anos} ${r.anos === 1 ? 'año' : 'años'}`}</p>
            <p className="mt-4 text-[15px] leading-relaxed text-suave/80">{e.llevas ? `Llevas pagado unos ${eur(Math.round(r.ya))}. ` : ''}A partir de ahí, cada año que sigas pagando es más de lo que costaría contratarlo directamente.</p>
          </>}
          <ul className="mt-6 space-y-2 border-t border-dashed border-suave/20 pt-5 text-[14.5px]">
            <li className="flex justify-between gap-3"><span className="text-suave/80">En los próximos 10 años pagarás</span><span style={LED_FUENTE}>{eur(Math.round(r.diez))}</span></li>
            <li className="flex justify-between gap-3"><span className="text-suave/80">En los próximos 20 años</span><span style={LED_FUENTE}>{eur(Math.round(r.veinte))}</span></li>
            <li className="flex justify-between gap-3 font-semibold"><span>El servicio sin seguro</span><span style={LED_FUENTE}>{eur(e.coste)}</span></li>
          </ul>
          <div className="mt-5"><Compartir texto="¿Te compensa el seguro de decesos? Hazte la cuenta:" /></div>
        </div>
      </Rejilla>
      <Articulo>
        <H2>Antes de decidir</H2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">{[
          ['Lo que da el seguro', 'Comodidad: la aseguradora se encarga de todo en un momento difícil, y algunas pólizas incluyen traslados o asistencia en viaje.'],
          ['Las alternativas', 'OCU propone reservar ese dinero en el banco o contratar un seguro de vida, que suele salir más barato.'],
          ['Si llevas años pagando', 'Si ya has pagado buena parte de lo que cuesta el servicio, OCU aconseja mantenerlo.'],
          ['Si quieres cambiar', 'No canceles el que tienes hasta que la nueva compañía te haya aceptado.'],
        ].map(([t, d]) => <li key={t} className="rounded-[18px] bg-white p-4 ring-1 ring-[#eadfce]"><b className="block text-[15.5px]">{t}</b><span className="mt-1 block text-[14.5px] leading-relaxed text-[#5f594d]">{d}</span></li>)}</ul>
        <Preguntas qs={PREGUNTAS_DEC} />
        <Otras actual="calculadoras/seguro-decesos" />
        <Fuentes xs={[...FUENTES_DEC, { t: 'Precios publicados de funerarias, cada uno con su fuente', u: `https://preciopagado.es/funerarias/${e.serv}` }]} />
        <p className="mt-6 text-[13px] leading-relaxed text-[#8a7f6e]">Es una cuenta orientativa, no asesoramiento financiero. No vendemos seguros ni cobramos de ninguna aseguradora.</p>
      </Articulo>
    </Pagina>
  )
}

