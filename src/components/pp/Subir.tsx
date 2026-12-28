import { url } from '@/lib/ruta'
import { pendienteBanco, cuentaDeLectura, BANCO_ACTIVO } from '@/lib/banco'
import { analizarRenovacion } from '@/lib/renovacion'
import { ResultadoRenovacion } from './Renovacion'
import { useEffect, useRef, useState } from 'react'
import { FotoTapada, FacturaReal } from './Confianza'
import { ResultadoFactura } from './ResultadoFactura'
import { useVistaFactura } from '@/lib/vistaFactura'
import type { Objetivos } from '@/lib/zonasFactura'
import { SeguirFactura } from './Seguimiento'
import { AnalisisFactura } from './AnalisisFactura'
import { CompartirFactura } from './CompartirFactura'
import { useBorrador, hayBorrador, borrarBorrador } from '@/lib/borrador'
import { facturaPendiente, sectorPendiente, MAX_LOTE } from '@/lib/comprobar'
import { precioComparable } from '@/lib/fuentes'
import { FileUp, X, Check, FileText, ArrowLeft, Plus, Trash2, Pencil, SquarePlus, Mail, LockOpen, ArrowRight, SkipForward, Files, Scale } from 'lucide-react'
import { darAcceso } from '@/lib/acceso'
import { TRABAJOS, SECTORES, SEGUROS_ACTIVO, eur, redondo } from '@/lib/datos'
import { ICONOS_SECTOR, ir } from './comun'
import { cn } from '@/lib/utils'
import { PROVINCIAS, nombreProvincia, ubicar } from '@/lib/geo'
import { TITULAR } from './Legal'
import { Procesando } from './Procesando'
import { medir } from '@/lib/medir'
import { firebaseActivo, guardarEnvio, validarFichero, subirFactura, leerFactura, type Lectura, recordarEnvio, misEnvios } from '@/lib/firebase'
import { categorias, banda, repartir, aNumero, aTexto, euros, trabajoVacio, type TrabajoF, type ComunF, type TipoLinea } from '@/lib/reparto'

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
let turnoLectura = 0
const TALLERES = [['independiente', 'Independiente'], ['oficial', 'Oficial de la marca'], ['cadena', 'Cadena'], ['nose', 'No lo sé']]
const TIPO_LINEA: [TipoLinea, string][] = [['pieza', 'Pieza'], ['mano_obra', 'Mano obra'], ['otro', 'Otro']]
const EJEMPLO: Record<string, string> = { opticas: 'Gafas progresivas', luz: 'Factura de la luz de noviembre', gas: 'Factura del gas', telecos: 'Fibra y móvil', agua: 'Recibo del agua', otro: 'Clases de conducir (pack de 10)', cerrajeros: 'Abrir la puerta de casa', funerarias: 'Servicio de incineración', autoescuelas: 'Bono de 10 clases prácticas', peluqueria_canina: 'Baño y corte de un perro mediano', climatizacion: 'Revisión de la caldera', seguros: 'Recibo anual del seguro del coche', talleres: 'Cambio de aceite y filtro', reformas: 'Pintar la pared del baño', hogar: 'Arreglar una fuga bajo el fregadero', dentistas: 'Empaste', veterinarios: 'Castración de un gato', mudanzas: 'Mudanza de un piso de 2 habitaciones', electronica: 'Cambiar la pantalla del móvil', electrodomesticos: 'Reparar la lavadora', tramites: 'Cambiar el coche de nombre en la gestoría', salud: 'Sesión de fisioterapia' }

const campo = 'h-12 w-full rounded-[14px] border border-[#e4d9c7] bg-white px-4 text-[16px] outline-none transition-colors placeholder:text-[#a89d8a] focus:border-azul focus:ring-2 focus:ring-azul/15'
const chip = (on: boolean) => cn('inline-flex h-10 items-center gap-2 rounded-full px-4 text-[14px] font-medium ring-1 transition-colors', on ? 'bg-azul text-white ring-azul' : 'bg-white ring-[#e4d9c7] hover:ring-azul/40')
const solo = (v: string) => v.replace(/[^\d.,-]/g, '')


const titulo = (t: TrabajoF, sector: string) => t.nombre.trim() || (categorias(sector).find(c => c[0] === t.clave)?.[1] ?? '')

// Piezas del ticket impreso


export function Subir() {
  const [f, setF] = useBorrador<Record<string, string>>('f', { sector: '', libre: '', coche: '', ciudad: '', provincia: '', taller: '', total: '', mes: '', anio: '' })
  const [trabajos, setTrabajos] = useBorrador<TrabajoF[]>('trabajos', () => [trabajoVacio()])
  const [comunes, setComunes] = useBorrador<ComunF[]>('comunes', [])
  const [negocio, setNegocio] = useBorrador('negocio', '')
  const [tipoDoc, setTipoDoc] = useBorrador('tipoDoc', '')
  // Lo que leyó la IA (para «volver a lo leído») y los cambios hechos a mano (para «deshacer»)
  type Foto = { f: Record<string, string>; trabajos: TrabajoF[]; comunes: ComunF[] }
  const [leido, setLeido] = useBorrador<Foto | null>('leido', null)
  const [historial, setHistorial] = useBorrador<Foto[]>('historial', [])
  const [subida, setSubida] = useBorrador<{ id: string; ruta: string } | null>('subida', null)
  const [lectura, setLectura] = useBorrador<'' | 'subiendo' | 'leyendo' | 'listo' | 'error' | 'novalido' | 'repetida'>('lectura', '')
  const [revision, setRevision] = useBorrador('revision', { abierta: false, comentario: '' })
  const [publicaSola, setPublicaSola] = useBorrador('publicaSola', true)
  const [dudas, setDudas] = useBorrador<string[]>('dudas', [])
  const [objetivos, setObjetivos] = useBorrador<Objetivos | null>('objetivos', null)
  const [fich, setFichero] = useBorrador<File | null>('fich', null), [ok, setOk] = useBorrador('ok', false), [hecho, setHecho] = useBorrador('hecho', false)
  const vista = useVistaFactura(fich)
  const [aMano, setAMano] = useBorrador('aMano', false), [detalle, setDetalle] = useBorrador('detalle', false)
  const [editando, setEditando] = useState<number | 'datos' | 'gastos' | null>(null)
  const antes = useRef(lectura), [imprimir, setImprimir] = useState(false), impresora = useRef<HTMLDivElement>(null), resultados = useRef<HTMLDivElement>(null)
  useEffect(() => { if (!imprimir) return; setTimeout(() => (resultados.current ?? impresora.current)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); const t = setTimeout(() => setImprimir(false), 3200); return () => clearTimeout(t) }, [imprimir])
  useEffect(() => { if (antes.current === 'leyendo' && lectura === 'listo' && !matchMedia('(prefers-reduced-motion: reduce)').matches) setImprimir(true); antes.current = lectura }, [lectura])
  const [arr, setArr] = useState(false), [error, setError] = useState(''), [enviando, setEnviando] = useState(false)
  const [retomado, setRetomado] = useState(() => hayBorrador() && !hecho)
  // Varias facturas de golpe: se leen y se confirman una detrás de otra
  const [cola, setCola] = useState<File[]>([])
  const [lote, setLote] = useState<{ total: number; actual: number; enviadas: number; saltadas: number; descartadas: number } | null>(null)
  // Una vez enviada, al salir de la página se empieza de cero la próxima vez
  const hechoRef = useRef(hecho); hechoRef.current = hecho
  useEffect(() => () => { if (hechoRef.current) borrarBorrador() }, [])
  const [envioId, setEnvioId] = useBorrador('envioId', '')
  const [n] = useBorrador('ticket', () => String(Math.floor(1000 + Math.random() * 8999)).padStart(4, '0'))
  const pon = (k: string) => (e: { target: { value: string } }) => setF(x => ({ ...x, [k]: e.target.value }))
  const anios = Array.from({ length: 10 }, (_, i) => String(2026 - i))
  const taller = f.sector === 'talleres'
  const cats = categorias(f.sector)
  const r = repartir(trabajos, comunes, f.total)
  // Precios muy fuera de lo normal para su trabajo (mismo criterio que el servidor)
  const raros = trabajos.map((t, i) => { const b = banda(f.sector, t.clave), p = precioComparable(f.sector, t.clave, r.precios[i], aNumero(t.unidades)); return b && p > 0 && (p < b.lo || p > b.hi) ? b : null })

  // Carta de renovación o recibo de seguro: se compara con lo que pagaba (del documento o lo escribe la persona)
  const [seguro, setSeguro] = useState<(NonNullable<Lectura['seguro']> & { fecha: string | null }) | null>(null)
  const [antesSeguro, setAntesSeguro] = useState('')
  const renov = seguro?.prima_nueva ? analizarRenovacion(seguro.tipo, seguro.prima_anterior ?? (parseFloat(antesSeguro.replace(/\./g, '').replace(',', '.')) || 0), seguro.prima_nueva, seguro.vencimiento, seguro.fecha ? new Date(seguro.fecha) : null) : null

  // Qué se enseña: con la factura leída, un resumen para confirmar; sin factura (o si no se pudo leer), lo mínimo
  const resumen = lectura === 'listo'
  const presupuesto = tipoDoc === 'presupuesto'
  const enTicket = resumen && !hecho
  const manual = !resumen && (aMano || (!!fich && lectura !== 'subiendo' && lectura !== 'leyendo'))
  // Pantalla de entrada (aún sin archivo): a dos columnas, para que quepa entera sin bajar
  const inicio = !hecho && !fich && !aMano && !resumen && !lectura
  const faltanDatos = !f.sector || !f.provincia || !f.mes || !f.anio || !(aNumero(f.total) > 0)
  const duda = (c: string) => dudas.includes(c)
  const anillo = (c: string) => duda(c) ? 'border-[#E8A06A] ring-2 ring-[#F0A979]/40' : ''

  // Edición de trabajos y líneas
  const cambiaT = (i: number, c: Partial<TrabajoF>) => setTrabajos(x => x.map((t, j) => j === i ? { ...t, ...c } : t))
  const cambiaL = (i: number, k: number, c: Partial<TrabajoF['lineas'][number]>) => setTrabajos(x => x.map((t, j) => j === i ? { ...t, lineas: t.lineas.map((l, m) => m === k ? { ...l, ...c } : l) } : t))
  const quitaL = (i: number, k: number) => setTrabajos(x => x.map((t, j) => j === i ? { ...t, lineas: t.lineas.filter((_, m) => m !== k), precio: t.lineas.length === 1 ? aTexto(r.precios[i]) : t.precio } : t))
  const mueveL = (i: number, k: number, destino: number) => setTrabajos(x => {
    const l = x[i].lineas[k]
    return x.map((t, j) => j === i ? { ...t, lineas: t.lineas.filter((_, m) => m !== k) } : j === destino ? { ...t, lineas: [...t.lineas, l] } : t)
  })

  const aplicar = (l: Lectura) => {
    setSeguro(SEGUROS_ACTIVO && l.seguro?.prima_nueva ? { ...l.seguro, fecha: l.fecha ?? null } : null)
    const fecha = /^(\d{4})-(\d{2})/.exec(l.fecha ?? '')
    const sector = SECTORES.some(z => z.k === l.sector) || l.sector === 'otro' ? l.sector : ''
    setF(x => ({
      ...x,
      sector: sector || x.sector,
      libre: sector === 'otro' ? (l.sector_libre ?? '').slice(0, 40) : x.libre,
      coche: l.detalle || x.coche,
      ciudad: l.ciudad || x.ciudad,
      provincia: ubicar([l.ciudad, l.provincia].filter(Boolean).join(', '))?.prov || ubicar(l.provincia)?.prov || x.provincia,
      taller: sector === 'talleres' && l.tipo_negocio ? l.tipo_negocio : x.taller,
      total: l.total > 0 ? aTexto(l.total) : x.total,
      mes: fecha ? String(+fecha[2] - 1) : x.mes,
      anio: fecha && anios.includes(fecha[1]) ? fecha[1] : x.anio,
    }))
    setNegocio(l.negocio ?? '')
    setTipoDoc(l.tipo_documento ?? '')
    const ts = (l.trabajos ?? []).slice(0, 15).map(t => ({
      clave: categorias(sector).length ? (categorias(sector).some(c => c[0] === t.clave) ? t.clave : 'otro') : '',
      subtipo: t.subtipo ?? '',
      nombre: t.nombre ?? '',
      unidades: t.unidades ? String(t.unidades) : '',
      lineas: (t.lineas ?? []).slice(0, 30).map(z => ({ concepto: z.concepto, importe: aTexto(z.importe), tipo: z.tipo })),
      precio: '',
    }))
    setTrabajos(ts.length ? ts : [trabajoVacio()])
    setComunes((l.comunes ?? []).slice(0, 20).map(c => ({ concepto: c.concepto, importe: aTexto(c.importe) })))
    setDudas(l.dudas ?? [])
    setHistorial([])
    setObjetivos(l.total > 0 ? { lineas: [...(l.trabajos ?? []).flatMap(t => t.lineas ?? []), ...(l.comunes ?? [])].filter(x => x.importe > 0).map(x => ({ concepto: x.concepto, importe: x.importe })), total: l.total, base: l.base, fecha: l.fecha } : null)
  }

  // Tras aplicar la lectura, se guarda tal cual para poder volver a ella
  const pendienteLeido = useRef(false)
  useEffect(() => { if (pendienteLeido.current && lectura === 'listo') { pendienteLeido.current = false; setLeido({ f, trabajos, comunes }) } }, [lectura, f, trabajos, comunes]) // eslint-disable-line react-hooks/exhaustive-deps
  // Cada cambio a mano guarda el estado anterior (como mucho 30 pasos)
  const ultimo = useRef<Foto | null>(null), deshaciendo = useRef(false), ultimaVez = useRef(0)
  useEffect(() => {
    const ahora = { f, trabajos, comunes }
    // Mientras se escribe seguido (menos de 1 s entre cambios) cuenta como un solo paso
    if (lectura === 'listo' && ultimo.current && !deshaciendo.current && !pendienteLeido.current && leido && Date.now() - ultimaVez.current > 1000) { const antes = ultimo.current; setHistorial(h => [...h.slice(-29), antes]) }
    if (!deshaciendo.current) ultimaVez.current = Date.now()
    deshaciendo.current = false; ultimo.current = ahora
  }, [f, trabajos, comunes]) // eslint-disable-line react-hooks/exhaustive-deps
  const volverA = (x: Foto) => { deshaciendo.current = true; setF(x.f); setTrabajos(x.trabajos); setComunes(x.comunes); setEditando(null) }
  const deshacer = () => { const x = historial[historial.length - 1]; if (!x) return; setHistorial(h => h.slice(0, -1)); volverA(x) }
  const restaurar = () => { if (!leido) return; setHistorial(h => [...h.slice(-29), { f, trabajos, comunes }]); volverA(leido) }
  const cambiado = !!leido && (JSON.stringify(leido.trabajos) !== JSON.stringify(trabajos) || JSON.stringify(leido.comunes) !== JSON.stringify(comunes) || JSON.stringify(leido.f) !== JSON.stringify(f))

  const elegir = async (archivo: File | null) => {
    const turno = ++turnoLectura // si mientras se lee llega otra factura, el resultado de la anterior se descarta
    setSeguro(null); setAntesSeguro('')
    // Factura nueva: se empieza de cero (aunque antes se estuviera rellenando a mano o se acabara otra)
    setAMano(false); setDetalle(false); setHecho(false); setOk(false); setEnvioId(''); setRevision({ abierta: false, comentario: '' }); setPublicaSola(true)
    setError(''); setSubida(null); setLectura(''); setDudas([]); setObjetivos(null); setEditando(null); setLeido(null); setHistorial([])
    setF({ sector: '', libre: '', coche: '', ciudad: '', provincia: '', taller: '', total: '', mes: '', anio: '' }); setTrabajos([trabajoVacio()]); setComunes([]); setNegocio('')
    if (!archivo) { setFichero(null); setCola([]); setLote(null); return }
    const malo = validarFichero(archivo)
    if (malo) { setError(malo); return }
    setFichero(archivo)
    if (!firebaseActivo) return
    try {
      setLectura('subiendo')
      const s = await subirFactura(archivo)
      if (turno !== turnoLectura) return
      setSubida({ id: s.id, ruta: s.ruta }); setFichero(s.fichero)
      setLectura('leyendo')
      const l = await leerFactura(s.id)
      if (turno !== turnoLectura) return
      if (l.banco) { if (BANCO_ACTIVO) { pendienteBanco.cuenta = cuentaDeLectura(l.banco); ir('banco') } else ir('lo-que-viene'); return }
      if (!SEGUROS_ACTIVO && l.seguro?.prima_nueva && !(l.trabajos ?? []).length) { ir('lo-que-viene'); return }
      if (!l.es_valido) { setLectura('novalido'); return }
      pendienteLeido.current = true; aplicar(l); setLectura('listo')
    } catch (e) { if (turno === turnoLectura) setLectura((e as { code?: string })?.code === 'functions/already-exists' ? 'repetida' : 'error') }
  }
  const recibir = (fs: FileList | File[] | null | undefined) => {
    const xs = [...(fs ?? [])]
    if (xs.length <= 1) { setCola([]); setLote(null); void elegir(xs[0] ?? null); return }
    const buenas = xs.filter(x => !validarFichero(x)), usadas = buenas.slice(0, MAX_LOTE)
    if (!usadas.length) { void elegir(xs[0]); return }
    if (usadas.length === 1) { setCola([]); setLote(null); void elegir(usadas[0]); return }
    medir('lote_facturas', { n: usadas.length })
    void elegir(usadas[0])
    setCola(usadas.slice(1)); setLote({ total: usadas.length, actual: 1, enviadas: 0, saltadas: 0, descartadas: xs.length - usadas.length })
  }
  const siguiente = (saltada: boolean) => {
    const [x, ...resto] = cola
    setLote(l => l && { ...l, actual: l.actual + 1, saltadas: l.saltadas + (saltada ? 1 : 0) })
    setCola(resto)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    if (x) void elegir(x)
  }
  const finLote = !!lote && lote.actual > lote.total
  // Si se eligió la factura (o varias) en la portada, se empieza a leer nada más llegar
  useEffect(() => {
    if (!facturaPendiente.f) return
    const xs = [facturaPendiente.f, ...(facturaPendiente.resto ?? [])], fuera = facturaPendiente.descartadas ?? 0
    facturaPendiente.f = null; facturaPendiente.resto = []; facturaPendiente.descartadas = 0
    setRetomado(false); recibir(xs); if (fuera && xs.length > 1) setLote(l => l && { ...l, descartadas: l.descartadas + fuera })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // Desde el email de recordatorio (/subir?s=dentistas) el sector ya viene elegido
  useEffect(() => { const k = sectorPendiente.s || new URLSearchParams(location.search).get('s'); sectorPendiente.s = ''; if (k && SECTORES.some(z => z.k === k)) setF(x => x.sector ? x : { ...x, sector: k }) }, []) // eslint-disable-line react-hooks/exhaustive-deps


  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    const total = aNumero(f.total) > 0 ? aNumero(f.total) : manual ? Math.round(r.precios.reduce((a, b) => a + (b > 0 ? b : 0), 0) * 100) / 100 : 0
    const sinNombre = trabajos.findIndex(t => cats.length ? !cats.some(c => c[0] === t.clave) : !t.nombre.trim())
    const pide = revision.abierta
    const raro = raros.findIndex(Boolean)
    const sinPrecio = trabajos.findIndex((_, i) => !(r.precios[i] > 0))
    const malo =
      lectura === 'subiendo' || lectura === 'leyendo' ? 'Espera a que terminemos de leer la factura.'
      : !f.sector ? 'Elige de qué es la factura.'
      : f.sector === 'otro' && !(f.libre ?? '').trim() ? 'Cuéntanos de qué es la factura (por ejemplo: autoescuela).'
      : sinNombre >= 0 ? `Indica qué es el trabajo ${sinNombre + 1}.`
      : !(total > 0 && total < 100000) ? (manual ? 'Escribe el precio de cada trabajo, por ejemplo 245,50.' : 'Escribe el total que pagaste, por ejemplo 245,50.')
      : sinPrecio >= 0 ? `Falta el precio del trabajo ${sinPrecio + 1}.`
      : !pide && raro >= 0 ? `El precio del trabajo ${raro + 1} es muy distinto de lo habitual (entre ${eur(redondo(raros[raro]!.lo))} y ${eur(redondo(raros[raro]!.hi))}). Revisa el importe o, si es correcto, envíalo para revisión.`
      : !pide && Math.abs(r.descuadre) > Math.max(1, total * 0.02) ? `Los trabajos suman ${euros(total - r.descuadre)} y el total es ${euros(total)}. Revisa los precios o añade lo que falta.`
      : !f.mes || !f.anio ? 'Indica el mes y el año.'
      : !f.provincia && !pide ? 'Elige la provincia: sirve para comparar precios entre zonas.'
      : !ok ? 'Marca la casilla para poder publicarlo.'
      : fich ? validarFichero(fich) : ''
    if (malo && resumen) { const k = sinNombre >= 0 ? sinNombre : sinPrecio >= 0 ? sinPrecio : raro; if (k >= 0) setEditando(k) }
    setError(malo); if (malo) { if (!pide && (raro >= 0 || /no cuadran|suman/.test(malo))) setRevision(v => ({ ...v, abierta: true })); return }
    setPublicaSola(!pide && !!fich && lectura === 'listo' && f.sector !== 'otro')
    if (!firebaseActivo) { setLote(l => l && { ...l, enviadas: l.enviadas + 1 }); setHecho(true); window.scrollTo({ top: 0, behavior: 'smooth' }); return }
    setEnviando(true)
    try {
      const corta = (s: string, m: number) => s.trim().slice(0, m)
      const id = await guardarEnvio({
        sector: f.sector,
        ...(f.sector === 'otro' ? { sectorLibre: corta(f.libre ?? '', 40) } : {}),
        trabajos: trabajos.map((t, i) => ({
          clave: cats.length ? t.clave : 'otro',
          subtipo: taller ? t.subtipo : '',
          nombre: corta(titulo(t, f.sector), 80),
          unidades: aNumero(t.unidades) > 0 ? aNumero(t.unidades) : null,
          lineas: t.lineas.map(l => ({ concepto: corta(l.concepto, 120), importe: aNumero(l.importe), tipo: l.tipo })).filter(l => l.concepto && isFinite(l.importe)).slice(0, 30),
          precio: Math.round(r.precios[i] * 100) / 100,
        })),
        comunes: comunes.map(c => ({ concepto: corta(c.concepto, 120), importe: aNumero(c.importe) })).filter(c => c.concepto && isFinite(c.importe)),
        detalle: corta(f.coche, 200), zona: corta(f.ciudad, 80), provincia: f.provincia, tipoTaller: taller ? f.taller : '', negocio: corta(negocio, 120),
        total, mes: +f.mes + 1, anio: +f.anio, ticket: n, ia: lectura === 'listo',
        ...(pide ? { revision: { pedida: true, comentario: corta(revision.comentario, 500) } } : {}),
      }, subida, fich)
      medir('subir_enviado', { sector: f.sector, n: trabajos.length, conPrecio: lectura === 'listo' })
      setEnvioId(id); recordarEnvio({ id, t: Date.now(), n: trabajos.length, nombre: titulo(trabajos[0], f.sector) }); darAcceso('factura'); medir('acceso_dado')
      setLote(l => l && { ...l, enviadas: l.enviadas + 1 })
      setHecho(true); window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      setError('No se ha podido enviar. Comprueba tu conexión y vuelve a intentarlo.')
    } finally { setEnviando(false) }
  }

  const editorTrabajo = (t: TrabajoF, i: number) => {
    const p = r.precios[i]
    return (
                  <div key={i} className="space-y-3 rounded-[20px] bg-suave/70 p-3.5 ring-1 ring-[#efe3cf] sm:p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#8a7f6e]">Trabajo {i + 1}</p>
                      {trabajos.length > 1 && <button type="button" onClick={() => setTrabajos(x => x.filter((_, j) => j !== i))} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] text-[#8a7f6e] hover:bg-white hover:text-azul"><Trash2 className="h-3.5 w-3.5" />Quitar</button>}
                    </div>
                    <div className={cn('grid gap-3', cats.length ? 'sm:grid-cols-[168px_minmax(0,1fr)_78px]' : 'sm:grid-cols-[minmax(0,1fr)_78px]')}>
                      {cats.length > 0 && <label className="space-y-1 text-[13px] font-medium">{taller ? 'Tipo' : 'Tratamiento'}<select value={t.clave} onChange={e => cambiaT(i, { clave: e.target.value, subtipo: '' })} className={cn(campo, 'h-11 appearance-none text-[15px]', !t.clave && 'text-[#a89d8a]')}><option value="">Elige</option>{cats.map(([k, nom]) => <option key={k} value={k}>{nom}</option>)}</select></label>}
                      <label className="space-y-1 text-[13px] font-medium">{cats.length ? 'Descripción' : 'Qué te hicieron'}<input value={t.nombre} onChange={e => cambiaT(i, { nombre: e.target.value })} placeholder={taller ? 'Cambio de pastillas delanteras' : cats.length ? 'Opcional: más detalle' : EJEMPLO[f.sector] ?? 'Qué te hicieron'} className={cn(campo, 'h-11 text-[15px]')} /></label>
                      <label className="space-y-1 text-[13px] font-medium">Unidades<input inputMode="decimal" value={t.unidades} onChange={e => cambiaT(i, { unidades: solo(e.target.value) })} placeholder="—" className={cn(campo, 'h-11 text-[15px]')} /></label>
                    </div>

                    {t.lineas.length > 0 && <div className="space-y-2">
                      <p className="text-[13px] font-medium">Líneas de la factura</p>
                      {t.lineas.map((l, k) => (
                        <div key={k} className={cn('grid gap-2', trabajos.length > 1 ? 'grid-cols-[minmax(0,1fr)_92px_36px] sm:grid-cols-[minmax(0,1fr)_104px_92px_58px_32px]' : 'grid-cols-[minmax(0,1fr)_92px_36px] sm:grid-cols-[minmax(0,1fr)_104px_92px_32px]')}>
                          <input aria-label="Concepto" value={l.concepto} onChange={e => cambiaL(i, k, { concepto: e.target.value })} placeholder="Concepto" className={cn(campo, 'h-10 px-3 text-[14px]')} />
                          <select aria-label="Tipo de línea" value={l.tipo} onChange={e => cambiaL(i, k, { tipo: e.target.value as TipoLinea })} className={cn(campo, 'hidden h-10 appearance-none px-3 text-[13px] sm:block')}>{TIPO_LINEA.map(([kk, tt]) => <option key={kk} value={kk}>{tt}</option>)}</select>
                          <span className="relative"><input aria-label="Importe" inputMode="decimal" value={l.importe} onChange={e => cambiaL(i, k, { importe: solo(e.target.value) })} placeholder="0,00" className={cn(campo, 'h-10 pl-2 pr-6 text-right text-[14px]')} /><span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[12px] text-[#8a7f6e]">€</span></span>
                          {trabajos.length > 1 && <select aria-label="Mover a otro trabajo" value={i} onChange={e => mueveL(i, k, +e.target.value)} className={cn(campo, 'hidden h-10 appearance-none px-2 text-center text-[13px] sm:block')}>{trabajos.map((_, j) => <option key={j} value={j}>{j === i ? `T${j + 1}` : `→ T${j + 1}`}</option>)}</select>}
                          <button type="button" onClick={() => quitaL(i, k)} aria-label="Quitar línea" className="grid h-10 w-9 place-items-center rounded-full hover:bg-white"><X className="h-4 w-4" /></button>
                        </div>
                      ))}
                    </div>}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e9dcc7] pt-3">
                      <button type="button" onClick={() => cambiaT(i, { lineas: [...t.lineas, { concepto: '', importe: '', tipo: 'pieza' }] })} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3 text-[13px] font-medium ring-1 ring-[#e4d9c7] hover:ring-azul/40"><Plus className="h-3.5 w-3.5" />{t.lineas.length ? 'Añadir línea' : 'Desglosar en líneas'}</button>
                      {t.lineas.length ? (
                        <p className="text-right text-[14px]"><span className="text-[#8a7f6e]">Precio de este trabajo{r.sinIva ? ' (sin IVA)' : ' con IVA'} </span><span className="ml-1 text-[18px] font-semibold tabular-nums">{isFinite(p) ? euros(p) : '—'}</span></p>
                      ) : (
                        <label className="flex items-center gap-2 text-[14px] text-[#8a7f6e]">Precio con IVA<span className="relative"><input inputMode="decimal" value={t.precio} onChange={e => cambiaT(i, { precio: solo(e.target.value) })} placeholder="0,00" className={cn(campo, 'h-10 w-32 pr-7 text-right text-[16px] font-semibold text-azul')} /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-[13px]">€</span></span></label>
                      )}
                    </div>
                    {raros[i] && <p className="rounded-[12px] bg-melocoton/25 px-3 py-2 text-[13.5px] leading-snug text-[#9a4f1c]">Este precio es muy distinto de lo habitual para este trabajo (entre {eur(redondo(raros[i]!.lo))} y {eur(redondo(raros[i]!.hi))}). Revisa el importe, que no falte o sobre una línea.</p>}
                  </div>
    )
  }
  const editorGastos = () => (
              <div className="space-y-2 rounded-[18px] p-1">
                <p className="text-[14px] font-medium">Gastos generales <span className="font-normal text-[#8a7f6e]">(residuos, consumibles, descuentos… se reparten entre los trabajos)</span></p>
                {comunes.map((c, k) => (
                  <div key={k} className="grid grid-cols-[minmax(0,1fr)_96px_36px] gap-2">
                    <input aria-label="Concepto" value={c.concepto} onChange={e => setComunes(x => x.map((y, j) => j === k ? { ...y, concepto: e.target.value } : y))} placeholder="Residuos y consumibles" className={cn(campo, 'h-10 px-3 text-[14px]')} />
                    <span className="relative"><input aria-label="Importe" inputMode="decimal" value={c.importe} onChange={e => setComunes(x => x.map((y, j) => j === k ? { ...y, importe: solo(e.target.value) } : y))} placeholder="0,00" className={cn(campo, 'h-10 pl-2 pr-6 text-right text-[14px]')} /><span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[12px] text-[#8a7f6e]">€</span></span>
                    <button type="button" onClick={() => setComunes(x => x.filter((_, j) => j !== k))} aria-label="Quitar gasto" className="grid h-10 w-9 place-items-center rounded-full hover:bg-suave"><X className="h-4 w-4" /></button>
                  </div>
                ))}
                <button type="button" onClick={() => setComunes(x => [...x, { concepto: '', importe: '' }])} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium ring-1 ring-[#e4d9c7] hover:ring-azul/40"><Plus className="h-3.5 w-3.5" />Añadir gasto general</button>
              </div>
  )
  const cierre = (texto: string) => (
            <div className="space-y-5 border-t border-[#efe6d8] pt-7">
              <label className="flex cursor-pointer items-start gap-3 text-[14.5px] leading-snug text-[#4a4538]">
                <input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} className="peer sr-only" />
                <span className={cn('mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-[6px] ring-1 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-azul', ok ? 'bg-azul ring-azul' : 'bg-white ring-[#cbbfa9]')}>{ok && <Check className="h-3.5 w-3.5 text-white" />}</span>
                <span>He leído la <a href={url('privacidad')} target="_blank" className="font-medium underline underline-offset-4" onClick={e => e.stopPropagation()}>política de privacidad</a> y acepto que {fich ? 'se lea mi factura y ' : ''}se publique el precio de cada trabajo{fich ? ' con su desglose' : ''}, sin mis datos personales.</span>
              </label>
              <details className="-mt-2 text-[12.5px] leading-snug text-[#6b6455]"><summary className="cursor-pointer select-none text-[13px] text-[#8a7f6e] underline decoration-[#d9ccb6] underline-offset-4">Información básica sobre tus datos</summary><p className="mt-2 rounded-[12px] bg-suave px-4 py-3">Responsable: Precio Pagado ({TITULAR.email}). Finalidad: publicar precios sin datos personales. La factura la lee una IA (Anthropic) y se guarda en Firebase (Google) y se borra a los 30 días. Puedes acceder, corregir o borrar tus datos escribiendo al email de la <a href={url('privacidad')} target="_blank" className="underline underline-offset-2">política de privacidad</a>.</p></details>
              {revision.abierta ? (
                <div className="space-y-3 rounded-[16px] bg-suave p-4">
                  <p className="text-[14.5px] font-semibold">Enviar para revisión</p>
                  <p className="-mt-2 text-[14px] leading-snug text-[#6b6455]">Si los datos son correctos pero el formulario no te deja, cuéntanos qué pasa. Lo revisamos a mano antes de publicarlo.</p>
                  <textarea value={revision.comentario} onChange={e => setRevision(v => ({ ...v, comentario: e.target.value.slice(0, 500) }))} rows={3} placeholder="Por ejemplo: el precio es así de bajo porque me hicieron descuento por ser cliente." className="w-full rounded-[14px] border border-[#e4d9c7] bg-white px-4 py-3 text-[15px] outline-none placeholder:text-[#a89d8a] focus:border-azul focus:ring-2 focus:ring-azul/15" />
                  <button type="button" onClick={() => setRevision({ abierta: false, comentario: '' })} className="text-[13.5px] text-[#8a7f6e] underline underline-offset-4">No, prefiero corregir los datos</button>
                </div>
              ) : <button type="button" onClick={() => setRevision(v => ({ ...v, abierta: true }))} className="text-[13.5px] text-[#8a7f6e] underline decoration-[#cbbfa9] underline-offset-4 hover:text-azul">¿No te deja enviar algo? Envíalo para revisión</button>}
              {error && <p role="alert" className="rounded-[12px] bg-[#E2774A]/10 px-4 py-3 text-[14px] font-medium text-[#b9542b]">{error}</p>}
              <button type="submit" disabled={enviando || lectura === 'subiendo' || lectura === 'leyendo'} className="pildora h-14 w-full bg-azul text-white hover:bg-noche disabled:opacity-60">{enviando ? 'Enviando…' : revision.abierta ? 'Enviar para revisión' : texto}</button>
            </div>
  )
  // Facturas de cosas que aún no tenemos: no se publican, pero cuentan para decidir qué sector añadimos
  const otraCosa = (
    <label className="block space-y-1.5 text-[14px] font-medium">¿De qué es?
      <input value={f.libre ?? ''} onChange={e => setF(x => ({ ...x, libre: e.target.value.slice(0, 40) }))} placeholder="Autoescuela, óptica, peluquería canina…" className={campo} />
      <span className="block text-[13px] font-normal leading-snug text-[#8a7f6e]">Aún no publicamos precios de esto. La guardamos y, cuando haya unas cuantas, abrimos el sector con ellas.</span>
    </label>
  )
  const editorDatos = (completo: boolean) => (
    <div className="space-y-4">
      {resumen && <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Sector">
        {SECTORES.map(x => { const I = ICONOS_SECTOR[x.k]; return <button type="button" key={x.k} role="radio" aria-checked={f.sector === x.k} onClick={() => setF(y => ({ ...y, sector: x.k }))} className={chip(f.sector === x.k)}><I className="h-4 w-4" />{x.nombre}</button> })}
        <button type="button" role="radio" aria-checked={f.sector === 'otro'} onClick={() => setF(y => ({ ...y, sector: 'otro' }))} className={chip(f.sector === 'otro')}><SquarePlus className="h-4 w-4" />Otra cosa</button>
      </div>}
      {resumen && f.sector === 'otro' && otraCosa}
      <div className={cn('grid gap-3', resumen || completo ? 'grid-cols-2 sm:grid-cols-[1.3fr_1fr_0.8fr_1fr]' : 'grid-cols-2 sm:grid-cols-[1.4fr_1fr_0.8fr]')}>
        <label className="col-span-2 min-w-0 space-y-1.5 text-[14px] font-medium sm:col-span-1">Provincia<select value={f.provincia} onChange={e => setF(x => ({ ...x, provincia: e.target.value }))} className={cn(campo, 'appearance-none px-3', !f.provincia && 'text-[#a89d8a]', anillo('ciudad'))}><option value="">Elige</option>{PROVINCIAS.map(p => <option key={p.c} value={p.c}>{p.n}</option>)}</select></label>
        <label className="min-w-0 space-y-1.5 text-[14px] font-medium">Mes<select value={f.mes} onChange={pon('mes')} className={cn(campo, 'appearance-none px-3', anillo('fecha'))}><option value="">Elige</option>{MESES.map((m, i) => <option key={m} value={i}>{m[0].toUpperCase() + m.slice(1)}</option>)}</select></label>
        <label className="min-w-0 space-y-1.5 text-[14px] font-medium">Año<select value={f.anio} onChange={pon('anio')} className={cn(campo, 'appearance-none px-3')}><option value="">Elige</option>{anios.map(a => <option key={a}>{a}</option>)}</select></label>
        {(resumen || completo) && <label className="col-span-2 min-w-0 space-y-1.5 text-[14px] font-medium sm:col-span-1">Total con IVA<span className="relative block"><input inputMode="decimal" value={f.total} onChange={e => setF(x => ({ ...x, total: solo(e.target.value) }))} placeholder="0,00" className={cn(campo, 'pr-8 font-semibold', anillo('total'))} /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a7f6e]">€</span></span></label>}
      </div>
      {completo && <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1.5 text-[14px] font-medium">{taller ? 'Coche (opcional)' : 'Detalle (opcional)'}<input value={f.coche} onChange={pon('coche')} placeholder={taller ? 'Seat León 1.5 TSI, 2018' : 'Piso de 70 m², perro de 20 kg…'} className={campo} /></label>
        <label className="space-y-1.5 text-[14px] font-medium">Municipio (opcional)<input value={f.ciudad} onChange={e => setF(x => ({ ...x, ciudad: e.target.value, provincia: x.provincia || ubicar(e.target.value)?.prov || '' }))} className={campo} /></label>
      </div>}
      {completo && taller && <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Tipo de taller">
        {TALLERES.map(([k, nom]) => <button type="button" key={k} role="radio" aria-checked={f.taller === k} onClick={() => setF(x => ({ ...x, taller: k }))} className={chip(f.taller === k)}>{nom}</button>)}
      </div>}
    </div>
  )
  const primero = trabajos.find(t => TRABAJOS.some(x => x.k === t.clave))?.clave

  return (
    <main className={cn('text-azul', inicio || enTicket ? 'bg-[#FCF9F4]' : 'bg-[linear-gradient(180deg,#F4EBDD_0%,#EFE3D1_100%)]')}>
      <div className={cn('mx-auto grid grid-cols-[minmax(0,1fr)] gap-8 px-5 sm:px-8', inicio ? 'max-w-[1160px] pb-16 pt-8 lg:min-h-[calc(100vh-4rem)] lg:grid-cols-[minmax(0,.95fr)_minmax(0,1.05fr)] lg:items-center lg:gap-16 lg:py-10' : enTicket ? 'max-w-[1440px] gap-6 pb-20 pt-6 lg:pt-8' : 'max-w-[720px] pb-24 pt-10 lg:pt-14')}>
        <div>
          <button onClick={() => ir('')} className="inline-flex items-center gap-1.5 text-[14px] text-azul/60 hover:text-azul"><ArrowLeft className="h-4 w-4" />Inicio</button>
          {!enTicket && <><h1 className={cn('mt-5', inicio ? 'titular text-[40px] sm:text-[60px]' : enTicket ? 'titular mt-3 text-[32px] sm:text-[42px]' : 'display text-[40px] sm:text-[52px]')}>{hecho ? 'Gracias por ayudar' : enTicket ? (presupuesto ? 'Tu presupuesto, comparado' : 'Tu factura, comparada') : 'Sube tu factura o presupuesto'}</h1>
          <p className={cn('mt-3 text-[17px] leading-relaxed text-[#5f594d]', inicio ? 'max-w-lg sm:text-[18.5px]' : enTicket ? 'max-w-3xl text-[16px]' : 'max-w-md')}>{enTicket ? 'Tu factura tal como la guardamos, cómo quedarían tus precios si los publicas y cada línea frente a lo que paga la gente.' : hecho ? (firebaseActivo ? (f.sector === 'otro' ? `Gracias. Aún no publicamos precios de ${(f.libre || 'esto').toLowerCase()}: la guardamos y, en cuanto haya unas cuantas, abrimos el sector con la tuya dentro.` : publicaSola ? 'Si todo cuadra, cada trabajo se publica en unos minutos, sin tus datos personales. Si algo no cuadra, la miramos a mano antes.' : 'La revisaremos antes de publicarla. Si todo está bien, cada trabajo se sumará a sus precios.') : 'Esta es una versión de prueba y todavía no guarda los envíos. Cuando esté activa, revisaremos tu factura y la sumaremos a los precios.') : 'La leemos en unos segundos, comparamos cada línea con lo que paga la gente y, si quieres, tus precios ayudan a la siguiente persona.'}</p></>}
          {inicio && <div className="hidden lg:block">
            <ul className="mt-8 space-y-3.5 text-[15px] leading-snug text-[#5f594d]">
              {[['Tu factura nunca se publica', 'solo el precio de cada trabajo.'], ['Ni tu nombre, ni tu matrícula, ni el negocio', 'los quitamos antes de guardar nada.'], ['Se borra sola a los 30 días', 'y no necesitas cuenta.']].map(([t, d]) => <li key={t} className="flex gap-3"><span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#E3F2EA]"><Check className="h-3.5 w-3.5 text-[#1F6B48]" /></span><span><b className="font-semibold text-azul">{t}</b>, {d}</span></li>)}
            </ul>
            <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[14px]">
              {misEnvios().length > 0 && <a href={url(`mi-factura/${misEnvios()[0].id}`)} className="font-medium text-azul underline decoration-azul/30 underline-offset-4">Ver cuánta gente usa {misEnvios().length === 1 ? 'tu factura' : `tus ${misEnvios().length} facturas`}</a>}
              <a href={url('preguntas')} className="font-medium text-azul underline decoration-azul/30 underline-offset-4">Quién está detrás</a>
            </div>
          </div>}
          {retomado && !hecho && <p role="status" className="mt-4 flex max-w-md flex-wrap items-center gap-x-3 gap-y-1 rounded-[14px] bg-[#6E9E83]/15 px-4 py-2.5 text-[14.5px] text-[#2f5a43]"><Check className="h-4 w-4" />Seguimos donde lo dejaste.<button type="button" onClick={() => { borrarBorrador(); setRetomado(false); setError('') }} className="font-medium underline underline-offset-4">Empezar de nuevo</button></p>}
          {lote && <div role="status" className="pp-lote mt-5 max-w-md rounded-[18px] bg-white p-4 ring-1 ring-[#EADFCE]">
            <div className="flex items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-[15px] font-semibold"><Files className="h-4 w-4" />{finLote ? `Has terminado: ${lote.enviadas} ${lote.enviadas === 1 ? 'factura enviada' : 'facturas enviadas'}` : `Factura ${lote.actual} de ${lote.total}`}</p>
              {!finLote && !hecho && <button type="button" onClick={() => siguiente(true)} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-medium text-[#8a7f6e] ring-1 ring-[#E3D8C6] hover:bg-[#F6F0E6] hover:text-azul"><SkipForward className="h-3.5 w-3.5" />{cola.length ? 'Saltar esta' : 'Saltar y terminar'}</button>}
            </div>
            <div className="mt-3 flex gap-1" aria-hidden>
              {Array.from({ length: lote.total }, (_, k) => { const hecha = k < lote.actual - 1 || (k === lote.actual - 1 && hecho); return <span key={k} className={cn('h-1.5 flex-1 rounded-full transition-colors duration-500', hecha ? 'bg-[#4f9a72]' : k === lote.actual - 1 && !finLote ? 'pp-lote-actual bg-melocoton' : 'bg-[#EDE5D8]')} /> })}
            </div>
            <p className="mt-2 text-[12.5px] text-[#8a7f6e]">{finLote ? (lote.enviadas ? `${lote.saltadas ? `${lote.saltadas} saltada${lote.saltadas === 1 ? '' : 's'}. ` : ''}Gracias: cada factura hace los precios más fiables.` : 'No has enviado ninguna. Puedes subirlas cuando quieras.') : `Revisa y envía cada una; la siguiente se abre sola.${lote.descartadas ? ` ${lote.descartadas === 1 ? 'Un archivo no era PDF ni foto y se ha dejado fuera.' : `${lote.descartadas} archivos no eran PDF ni foto y se han dejado fuera.`}` : ''}`}</p>
            {finLote && <button type="button" onClick={() => setLote(null)} className="mt-2 text-[13px] font-medium text-azul underline underline-offset-4">Cerrar</button>}
          </div>}
        </div>

        {hecho ? (<>
          <div className="self-center rounded-[28px] bg-white p-8 text-center shadow-[0_30px_60px_-35px_rgba(70,50,20,.35)] sm:p-12">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#6E9E83]/15"><Check className="h-7 w-7 text-[#4f7d63]" /></span>
            <h2 className="mt-5 text-[26px] font-semibold">{lote && lote.total > 1 ? (cola.length ? `Factura ${lote.actual} de ${lote.total} enviada` : `¡${lote.enviadas} ${lote.enviadas === 1 ? 'factura enviada' : 'facturas enviadas'}!`) : 'Factura enviada'}</h2>
            {lote && cola.length > 0 && <button type="button" onClick={() => siguiente(false)} className="pildora pp-lote-siguiente mx-auto mt-5 h-14 gap-2 bg-azul px-7 text-[16px] font-semibold text-white hover:bg-noche">Siguiente factura ({lote.actual + 1} de {lote.total})<ArrowRight className="h-5 w-5" /></button>}
            <p className="mx-auto mt-2 max-w-sm text-[16px] text-[#5f594d]">Gracias: cada factura real hace que los precios sean más fiables para todos.</p>
            <div className="mx-auto mt-5 flex max-w-md animate-[desvela_.8s_cubic-bezier(.22,1,.36,1)_.35s_both] items-start gap-3 rounded-[18px] bg-[#EEF5EF] p-4 text-left ring-1 ring-[#CFE3D3]">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#1F6B48] text-white"><LockOpen className="h-4 w-4" /></span>
              <p className="text-[14.5px] leading-snug text-[#24533b]"><b className="font-semibold">Acceso completo durante un año.</b> Ya ves el desglose, la zona y el mes de todas las facturas que sube la gente.</p>
            </div>
            {f.sector && f.sector !== 'otro' && <CompartirFactura sector={f.sector} trabajos={trabajos.map(t => ({ clave: t.clave, nombre: t.nombre }))} precios={r.precios} presupuesto={presupuesto} />}
            {envioId && <>
              <SeguirFactura id={envioId} className="mx-auto mt-6 max-w-md" />
              <p className="mx-auto mt-3 max-w-md text-[14px] text-[#6b6455]">O guarda <a href={url(`mi-factura/${envioId}`)} className="font-medium text-azul underline underline-offset-4">la página de tu factura</a>: ahí verás cuándo se publica y cuánta gente usa tus precios.</p>
            </>}
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button onClick={() => ir(taller && primero ? `talleres/${primero}` : 'precios')} className="pildora h-12 bg-azul px-6 text-[15px] text-white hover:bg-noche">{taller && primero ? `Ver precios de ${TRABAJOS.find(t => t.k === primero)?.nombre.toLowerCase()}` : 'Ver todos los precios'}</button>
              <button onClick={() => ir('')} className="pildora h-12 px-6 text-[15px] ring-1 ring-azul/20 hover:bg-suave">Volver al inicio</button>
            </div>
          </div>
          {f.sector && f.sector !== 'otro' && <AnalisisFactura compacto sector={f.sector} trabajos={trabajos} precios={r.precios} presupuesto={presupuesto} nombreSector={SECTORES.find(x => x.k === f.sector)?.nombre} />}
        </>) : (
          <form noValidate onSubmit={enviar} className={cn('min-w-0 space-y-7 self-start', inicio ? 'rounded-[30px] bg-white p-3 shadow-[0_24px_48px_-32px_rgba(31,42,72,.28)] ring-1 ring-[#E8E2D8] sm:p-5 lg:self-center' : !enTicket && 'rounded-[28px] bg-white p-5 shadow-[0_30px_60px_-35px_rgba(70,50,20,.35)] sm:p-9')}>
            {/* Paso único al principio: la factura. Lo demás aparece solo cuando hace falta */}
            {fich && enTicket ? null : fich ? (
              <div className="flex items-center gap-3 rounded-[16px] bg-suave p-3">
                <span className="grid h-12 w-12 place-items-center rounded-[12px] bg-white"><FileText className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-medium">{fich.name}</span><span className="text-[13px] text-[#8a7f6e]">{(fich.size / 1024 / 1024).toFixed(1).replace('.', ',')} MB</span></span>
                <button type="button" onClick={() => { elegir(null); setAMano(false) }} aria-label="Quitar archivo" className="grid h-10 w-10 place-items-center rounded-full hover:bg-white"><X className="h-4 w-4" /></button>
              </div>
            ) : !aMano && (
              <div className="space-y-4">
                <label onDragOver={e => { e.preventDefault(); setArr(true) }} onDragLeave={() => setArr(false)} onDrop={e => { e.preventDefault(); setArr(false); recibir(e.dataTransfer.files) }}
                  className={cn('group relative flex cursor-pointer flex-col items-center rounded-[22px] px-5 py-12 text-center transition-colors duration-300 sm:py-16', arr ? 'bg-[#F4E9D8]' : 'bg-[#FBF7F0] hover:bg-[#F8F1E6]')}>
                  <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"><rect x="0" y="0" width="100%" height="100%" rx="22" fill="none" stroke={arr ? '#1F2A48' : '#D9C9AE'} strokeWidth="2" strokeDasharray="8 7" className={cn('transition-[stroke] duration-300 group-hover:stroke-[#C9B48F]', arr ? '[animation:pp-hormigas_.6s_linear_infinite]' : 'group-hover:[animation:pp-hormigas_1.4s_linear_infinite]')} /></svg>
                  <span className={cn('relative grid h-16 w-16 place-items-center rounded-[20px] bg-white shadow-[0_10px_24px_-12px_rgba(70,50,20,.45)] ring-1 ring-[#EADBC5] transition-transform duration-300', arr && 'scale-110')}><FileUp className="h-7 w-7" /></span>
                  <span className="relative mt-5 text-[21px] font-semibold tracking-tight sm:text-[24px]"><span className="sm:hidden">Sube tu factura o presupuesto</span><span className="hidden sm:inline">{arr ? 'Suéltala aquí' : 'Arrastra aquí tu factura o presupuesto'}</span></span>
                  <span className="relative mt-1.5 max-w-sm text-[15px] text-[#6b6455]">PDF o foto, una o varias a la vez. Leemos cada trabajo y tú solo confirmas.</span>
                  <span className="pildora relative mt-6 h-[52px] gap-2 rounded-[14px] bg-azul px-6 text-[16px] text-white group-hover:bg-noche"><FileUp className="h-5 w-5" />Elegir archivo</span>
                  <input type="file" multiple accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" onChange={e => recibir(e.target.files)} />
                </label>
                <div className="grid gap-2 sm:grid-cols-2">
                  <a href="mailto:hola@preciopagado.es?subject=Mi%20factura&body=Adjunto%20mi%20factura." className="flex items-center gap-3 rounded-[16px] px-3.5 py-3 text-[14px] ring-1 ring-[#EFE6D8] transition-colors hover:bg-[#FBF7F0]">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#FBF1E4] text-[#9A4F1C]"><Mail className="h-4 w-4" /></span>
                    <span className="min-w-0 leading-snug"><b className="block font-semibold">¿En el correo?</b><span className="text-[#6b6455]">Reenvíala a hola@preciopagado.es</span></span>
                  </a>
                  <button type="button" onClick={() => setAMano(true)} className="flex items-center gap-3 rounded-[16px] px-3.5 py-3 text-left text-[14px] ring-1 ring-[#EFE6D8] transition-colors hover:bg-[#FBF7F0]">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#EEF0F4] text-azul"><Pencil className="h-4 w-4" /></span>
                    <span className="min-w-0 leading-snug"><b className="block font-semibold">¿No la tienes a mano?</b><span className="text-[#6b6455]">Escribe tú los precios</span></span>
                  </button>
                </div>
              </div>
            )}

            {(lectura === 'subiendo' || lectura === 'leyendo') && <Procesando fichero={fich} fase={lectura} />}
            {lectura && lectura !== 'listo' && lectura !== 'subiendo' && lectura !== 'leyendo' && <div role="status" className={cn('flex items-start gap-3 rounded-[14px] px-4 py-3 text-[14.5px] leading-snug', lectura === 'error' || lectura === 'novalido' || lectura === 'repetida' ? 'bg-[#E2774A]/10 text-[#b9542b]' : 'bg-suave text-azul')}>
              <X className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{({
                error: 'No hemos podido leerla. Escribe tú los trabajos; la factura se enviará igual.',
                novalido: 'No parece una factura, un presupuesto ni un ticket. Revisa el archivo o escribe tú los trabajos.',
                repetida: 'Esta factura ya se había subido antes. ¡Gracias! Si es otra distinta, envíala para revisión.',
              } as Record<string, string>)[lectura]}</span>
            </div>}

            {resumen && seguro?.prima_nueva && !hecho && <div className="space-y-3">
              {!seguro.prima_anterior && <label className="block rounded-[18px] bg-white p-4 text-[14.5px] font-medium ring-1 ring-[#e3d6c0]">¿Cuánto pagabas antes por este seguro? <span className="font-normal text-[#8a7f6e]">Te decimos si la subida es normal.</span>
                <span className="mt-2 flex h-11 items-center rounded-[12px] bg-suave px-3"><input inputMode="decimal" value={antesSeguro} onChange={e => setAntesSeguro(e.target.value.replace(/[^\d.,]/g, '').slice(0, 9))} placeholder="Lo del año pasado" className="w-full bg-transparent text-[16px] outline-none" />€</span></label>}
              {renov && <ResultadoRenovacion a={renov} mes={seguro.vencimiento?.slice(0, 7)} />}
              {renov && <p className="px-1 text-[14px] text-[#6b6455]">Debajo puedes sumar tu precio a los datos, sin tu nombre ni el de la aseguradora. Así la siguiente persona sabrá si le cobran de más.</p>}
            </div>}

            {/* Leída por la IA: resumen y documento, la tabla de líneas (comparar y corregir en un solo sitio) y publicar */}
            {resumen && <div ref={resultados} className="scroll-mt-24"><div ref={impresora}>
              <ResultadoFactura
                animar={imprimir}
                sector={f.sector} nombreSector={f.sector === 'otro' ? f.libre || 'Otra cosa' : SECTORES.find(x => x.k === f.sector)?.nombre} presupuesto={presupuesto}
                archivo={fich?.name} onCambiarArchivo={() => { elegir(null); setAMano(false) }}
                trabajos={trabajos} precios={r.precios} total={aNumero(f.total)}
                mal={trabajos.map((t, i) => !!raros[i] || !(r.precios[i] > 0) || (cats.length > 0 && !cats.some(c => c[0] === t.clave)))}
                meta={[['Fecha', f.mes && f.anio ? `${MESES[+f.mes].charAt(0).toUpperCase()}${MESES[+f.mes].slice(1)} ${f.anio}` : null], ['Sector', f.sector === 'otro' ? f.libre || 'Otra cosa' : SECTORES.find(x => x.k === f.sector)?.nombre ?? null], ['Zona', f.provincia ? nombreProvincia(f.provincia) : null]]}
                faltanDatos={faltanDatos} editando={editando} setEditando={setEditando}
                editorTrabajo={i => editorTrabajo(trabajos[i], i)} editorDatos={() => editorDatos(true)}
                onAnadir={() => { setTrabajos(x => [...x, trabajoVacio()]); setEditando(trabajos.length) }}
                gastos={comunes.length ? { total: comunes.reduce((a, c) => a + (aNumero(c.importe) || 0), 0), editor: editorGastos } : undefined}
                descuadre={Math.abs(r.descuadre) > 1 || r.raro}
                deshacer={{ puede: historial.length > 0, cambiado, deshacer, restaurar }}
                documento={vista ? <FacturaReal fichero={fich} src={vista} objetivos={objetivos} /> : <FotoTapada fichero={fich} src={vista} />}
                publicar={cierre('Publicar mis precios')}
                soloComparar={() => { borrarBorrador(); ir('') }}
              />
              {presupuesto && <a href="/comparar-presupuestos" className="mt-4 flex items-center gap-3 rounded-[18px] bg-white px-4 py-3.5 text-azul ring-1 ring-[#eadfce] hover:ring-azul/30"><Scale aria-hidden className="h-5 w-5 shrink-0" /><span className="text-[15px] leading-snug"><b className="font-semibold">¿Te han dado más de un presupuesto?</b> Compáralos y te decimos cuál conviene.</span></a>}
            </div></div>}

            {/* Sin factura o si no se ha podido leer: lo mínimo */}
            {manual && <>
              <section className="space-y-3">
                <h2 className="text-[17px] font-semibold">De qué es</h2>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Sector">
                  {SECTORES.map(x => { const I = ICONOS_SECTOR[x.k]; return <button type="button" key={x.k} role="radio" aria-checked={f.sector === x.k} onClick={() => setF(y => ({ ...y, sector: x.k }))} className={chip(f.sector === x.k)}><I className="h-4 w-4" />{x.nombre}</button> })}
        <button type="button" role="radio" aria-checked={f.sector === 'otro'} onClick={() => setF(y => ({ ...y, sector: 'otro' }))} className={chip(f.sector === 'otro')}><SquarePlus className="h-4 w-4" />Otra cosa</button>
                </div>
                {f.sector === 'otro' && otraCosa}
              </section>
              {f.sector && <>
                <section className="space-y-3">
                  <h2 className="text-[17px] font-semibold">Qué te hicieron y cuánto pagaste</h2>
                  {trabajos.map((t, i) => detalle ? <div key={i}>{editorTrabajo(t, i)}</div> : (
                    <div key={i} className="grid grid-cols-[minmax(0,1fr)_118px_36px] items-center gap-2">
                      {cats.length > 0
                        ? <select aria-label={`Trabajo ${i + 1}`} value={t.clave} onChange={e => cambiaT(i, { clave: e.target.value, subtipo: '' })} className={cn(campo, 'appearance-none px-3', !t.clave && 'text-[#a89d8a]')}><option value="">Elige el trabajo</option>{cats.map(([k, nom]) => <option key={k} value={k}>{nom}</option>)}</select>
                        : <input aria-label={`Trabajo ${i + 1}`} value={t.nombre} onChange={e => cambiaT(i, { nombre: e.target.value })} placeholder={EJEMPLO[f.sector] ?? 'Qué te hicieron'} className={cn(campo, 'px-3')} />}
                      <span className="relative"><input aria-label={`Precio del trabajo ${i + 1}, con IVA`} inputMode="decimal" value={t.precio} onChange={e => cambiaT(i, { precio: solo(e.target.value) })} placeholder="0,00" className={cn(campo, 'pl-2 pr-7 text-right font-semibold')} /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-[#8a7f6e]">€</span></span>
                      {trabajos.length > 1 ? <button type="button" onClick={() => setTrabajos(x => x.filter((_, j) => j !== i))} aria-label={`Quitar trabajo ${i + 1}`} className="grid h-10 w-9 place-items-center rounded-full hover:bg-suave"><X className="h-4 w-4" /></button> : <span />}
                      {raros[i] && <p className="col-span-3 rounded-[12px] bg-melocoton/25 px-3 py-2 text-[13.5px] leading-snug text-[#9a4f1c]">Es muy distinto de lo habitual (entre {eur(redondo(raros[i]!.lo))} y {eur(redondo(raros[i]!.hi))}). Revisa el importe.</p>}
                    </div>))}
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => setTrabajos(x => [...x, trabajoVacio()])} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-medium ring-1 ring-[#e4d9c7] hover:ring-azul/40"><Plus className="h-3.5 w-3.5" />Otro trabajo</button>
                    {!detalle && <button type="button" onClick={() => setDetalle(true)} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13.5px] text-[#6b6455] hover:text-azul">Añadir más detalle (opcional)</button>}
                  </div>
                  {detalle && editorGastos()}
                </section>
                <section className="space-y-3">
                  <h2 className="text-[17px] font-semibold">Dónde y cuándo</h2>
                  {editorDatos(detalle)}
                </section>
                {cierre(fich ? 'Enviar' : 'Enviar para revisión')}
              </>}
            </>}
          </form>
        )}
        {inicio && <div className="-mt-2 lg:hidden">
            <ul className="space-y-3.5 text-[15px] leading-snug text-[#5f594d]">
              {[['Tu factura nunca se publica', 'solo el precio de cada trabajo.'], ['Ni tu nombre, ni tu matrícula, ni el negocio', 'los quitamos antes de guardar nada.'], ['Se borra sola a los 30 días', 'y no necesitas cuenta.']].map(([t, d]) => <li key={t} className="flex gap-3"><span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#E3F2EA]"><Check className="h-3.5 w-3.5 text-[#1F6B48]" /></span><span><b className="font-semibold text-azul">{t}</b>, {d}</span></li>)}
            </ul>
            <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[14px]">
              {misEnvios().length > 0 && <a href={url(`mi-factura/${misEnvios()[0].id}`)} className="font-medium text-azul underline decoration-azul/30 underline-offset-4">Ver cuánta gente usa {misEnvios().length === 1 ? 'tu factura' : `tus ${misEnvios().length} facturas`}</a>}
              <a href={url('preguntas')} className="font-medium text-azul underline decoration-azul/30 underline-offset-4">Quién está detrás</a>
            </div>
        </div>}
      </div>
    </main>
  )
}
