// Panel privado: cola de revisión (publicar o rechazar facturas) y cifras de la medición anónima.
// Se entra con Google; el servidor solo responde a los emails de ADMIN_EMAILS.
import { BotonTema } from '../pp/Tema'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, onAuthStateChanged, signOut, type User } from 'firebase/auth'
import { getFunctions, httpsCallable } from 'firebase/functions'
import { ExternalLink, Check, X, RefreshCw, LogOut, Inbox, BarChart3, TriangleAlert, SquarePlus, Search, MessageSquarePlus, FileText, Clapperboard, Bot, Play, Music2 } from 'lucide-react'
import { appFirebase } from '@/lib/firebase'
import { Logo } from '../pp/comun'
import { LED_FUENTE } from '../pp/Led'
import { nombreSector } from '@/lib/todo'
import { nombreProvincia } from '@/lib/geo'
import { SECTORES } from '@/lib/datos'
import { categorias } from '@/lib/reparto'
import { sugerir } from '@/lib/comprobar'
import { cn } from '@/lib/utils'
import { CALCULADORAS } from '@/lib/calculadoras'

type Envio = { id: string; estado: string; motivos: string[]; sector: string; sectorLibre?: string; provincia: string; zona: string; negocio: string; total: number; mes: number; anio: number; ticket: string; creado: string | null; comentario: string; factura: string
  agente?: { decision: 'aprobar' | 'rechazar' | 'dudar'; motivo: string; confianza: number; mensaje: string; fecha: string | null } | null
  trabajos: { nombre: string; clave: string; precio: number; lineas: number }[] }
type Cifras = { dias: number; eventos: number; recortado: boolean; visitas: number; movil: number; tipos: Record<string, number>; veredictos: Record<string, number>
  porDia: { dia: string; visitas: number; comprobar: number; subidas: number; productos?: number }[]; origen: { k: string; v: number }[]; buscados: { k: string; v: number; nombre: string }[]
  totales: { enRevision: number; publicados: number; alertas: number; avisos: number; precios: number }
  ideas?: Record<string, number>; primas?: Record<string, number>; sugerencias?: { texto: string; fecha: string }[]
  respuestas?: Record<string, number>; lotes?: { n: number; facturas: number }; subidasOrigen?: { k: string; v: number }[]
  ia?: { total: number; fuentes: { k: string; v: number }[]; paginas: { k: string; v: number }[] }
  calculadoras?: { k: string; uso: number; compartir: number; insertada?: number }[]; calculadorasWebs?: { k: string; v: number }[] }
const NOMBRE_IDEA: Record<string, string> = { seguros: 'Seguros', banco: 'Comisiones del banco', luz: 'Luz y gas', movil: 'Móvil y fibra', comunidad: 'Comunidad de vecinos', reclamar: 'Reclamar un cobro', sello: 'Negocios que dan la cara', presupuesto: 'Pide presupuesto en tu zona', sectores: 'Más sectores' }
type Pedido = { k: string; texto: string; busquedas: number; sugerencias: number; facturas: number; puntos: number; ultimo: string; ejemplos: { nombre: string; precio: number | null; provincia: string }[] }

// En pruebas y vistas previas (sin servidor) el panel enseña datos de ejemplo
const DEMO = location.protocol !== 'https:' || /claude|usercontent/.test(location.hostname)
const EJEMPLO: Record<string, unknown> = {
  panelRevision: [{ id: 'demo1', agente: { decision: 'aprobar', confianza: 0.91, motivo: 'Factura real de taller; el total incluye IVA y cuadra con las líneas.', mensaje: '', fecha: null }, estado: 'revision', motivos: ['El total (330,93 €) no coincide con la factura (303,93 €)', '"Purgado de frenos": 149 € está fuera de lo normal (20–120 €)'], sector: 'talleres', provincia: '28', zona: 'Alcobendas', negocio: 'Talleres Ejemplo S.L.', total: 330.93, mes: 11, anio: 2026, ticket: '2516', creado: new Date().toISOString(), comentario: '', factura: '',
    trabajos: [{ nombre: 'Cambio de discos y pastillas delanteros', clave: 'frenos', precio: 281.44, lineas: 3 }, { nombre: 'Purgado de líquido de frenos', clave: 'frenos', precio: 49.49, lineas: 1 }] },
    { id: 'demo2', estado: 'revision', motivos: ['Sector que aún no tenemos: Autoescuelas. Se guarda para decidir si se abre el sector (no se puede publicar todavía).'], sector: 'otro', sectorLibre: 'Autoescuelas', provincia: '46', zona: 'Valencia', negocio: '', total: 455, mes: 10, anio: 2026, ticket: '2519', creado: new Date(Date.now() - 864e5).toISOString(), comentario: '', factura: '',
      trabajos: [{ nombre: 'Bono de 10 clases prácticas', clave: 'otro', precio: 330, lineas: 1 }, { nombre: 'Presentación al examen práctico', clave: 'otro', precio: 125, lineas: 1 }] }],
  panelCifras: { dias: 30, eventos: 1840, recortado: false, visitas: 612, movil: 441, tipos: { comprobar: 803, subir_enviado: 23, presupuesto: 41, compartir: 57, abrir_compartido: 96, alerta: 12, avisame: 9, asesor_seguros: 64, subida_seguro: 38, renovacion_seguro: 11, banco_comisiones: 27 }, veredictos: { normal: 290, caro: 180, bien: 120, pocos: 60, sin_precio: 153 },
    porDia: Array.from({ length: 30 }, (_, i) => { const v = Math.round(8 + i * 1.2 + (i % 7 === 5 ? 25 : 0) + Math.sin(i) * 4); return { dia: new Date(Date.now() - (29 - i) * 864e5).toISOString().slice(0, 10), visitas: v, comprobar: Math.round(v * 1.3), subidas: i % 4 ? 0 : 2, productos: Math.round(v * 0.3) } }),
    origen: [{ k: 'instagram', v: 240 }, { k: 'directo', v: 160 }, { k: 'tiktok', v: 98 }, { k: 'compartido', v: 71 }, { k: 'google.com', v: 43 }],
    calculadoras: [{ k: 'factura-luz', uso: 42, compartir: 6, insertada: 120 }, { k: 'financiar', uso: 31, compartir: 2 }, { k: 'carnet-de-conducir', uso: 18, compartir: 3 }, { k: 'coste-mascota', uso: 9, compartir: 4 }], calculadorasWebs: [{ k: 'periodico.example', v: 120 }],
    ia: { total: 17, fuentes: [{ k: 'ChatGPT', v: 11 }, { k: 'Perplexity', v: 4 }, { k: 'Gemini', v: 2 }], paginas: [{ k: 'es-normal/nota-simple-registro', v: 7 }, { k: 'talleres/embrague', v: 5 }, { k: 'es-normal/cerrajero-abrir-puerta', v: 3 }, { k: 'inicio', v: 2 }] },
    buscados: [{ k: 'talleres/embrague', v: 140, nombre: 'Embrague' }, { k: 'dentistas/empaste', v: 98, nombre: 'Empaste' }, { k: 'talleres/frenos', v: 77, nombre: 'Frenos' }, { k: 'dentistas/implante', v: 51, nombre: 'Implante' }],
    totales: { enRevision: 1, publicados: 18, alertas: 10, avisos: 6, precios: 49 },
    ideas: { luz: 534, seguros: 412, reclamar: 341, banco: 287, sectores: 263, movil: 198, comunidad: 156, sello: 122 },
    sugerencias: [{ texto: 'Lo que cobra un fisio a domicilio', fecha: new Date().toISOString() }, { texto: 'Precios de ortodoncia invisible', fecha: new Date(Date.now() - 2 * 864e5).toISOString() }] },
  panelDecidir: { estado: 'publicado' },
  panelTikTok: { conectado: true, scope: 'user.info.basic,video.upload,video.publish', creador: { creator_nickname: 'Precio Pagado', creator_username: 'preciopagado', creator_avatar_url: '/icono-192.png', privacy_level_options: ['PUBLIC_TO_EVERYONE', 'MUTUAL_FOLLOW_FRIENDS', 'SELF_ONLY'], comment_disabled: false, duet_disabled: false, stitch_disabled: true, max_video_post_duration_sec: 600 }, videos: [
    { id: '2026-12-23-3', url: '', caption: '¿Empaste a 40 € o a 120 €? Depende de dónde vivas. Compara tu presupuesto gratis (enlace en el perfil).\n\n#preciopagado #dentista #ahorro', serie: '¿Qué es más caro?', numero: 2, creado: new Date().toISOString(), tiktok: null },
    { id: '2026-12-23-0', url: '', caption: '¿Te dejas las llaves dentro en Navidad? La mitad paga entre 60 € y 115 €.', serie: '¿Caro o barato?', numero: 1, creado: new Date(Date.now() - 36e5 * 5).toISOString(), tiktok: { modo: 'borrador' } },
  ] },
  panelBuffer: { conectado: true, canal: 'preciopagado', pausado: false, ia: true, motivo: '', uso: 41, limite: 1000,
    redes: { tiktok: { conectada: true, canal: 'preciopagado', pausada: false }, facebook: { conectada: true, canal: 'Precio Pagado', pausada: false, tipo: 'reel' } }, videos: [
    { id: '2026-12-27-0', caption: 'Lo que de verdad cuesta cambiar el embrague 👇', url: '', tiktok: { estado: 'publicado', post: 'p1', fecha: new Date().toISOString() }, facebook: { estado: 'enviado', post: 'f1', fecha: new Date().toISOString() } },
    { id: '2026-12-26-1', caption: '¿Empaste a 40 € o a 120 €? Depende de dónde vivas', url: '', tiktok: { estado: 'enviado', post: 'p2', fecha: new Date(Date.now() - 864e5).toISOString() }, facebook: { estado: 'publicado', post: 'f2', fecha: new Date(Date.now() - 864e5).toISOString() } },
    { id: '2026-12-26-0', caption: '¿Te dejas las llaves dentro en Navidad?', url: 'x', tiktok: { estado: 'error', error: 'Buffer: el vídeo dura más de 10 minutos', fecha: new Date(Date.now() - 864e5).toISOString() }, facebook: null },
    { id: '2026-12-25-0', caption: 'Lo que cuesta la ITV este año', url: 'x', tiktok: null, facebook: null },
  ] },
  panelIndice: { suscriptores: 12, pendientes: 3, id: '2026-12', titulo: 'Abrir una puerta en Navidad: de 35 € a 400 € por lo mismo', enviados: null },
  repasoVideosAhora: { pesos: { trio: 1.6, factura: 1.3, adivina: 1, ranking: 0.7 }, sectores: { talleres: 1.3, dentistas: 0.8 }, consejos: ['Abre con la cifra más alta en la primera frase', 'Los de talleres con dos precios enfrentados retienen más'], horas: 'La noche (21:13) va mejor que la mañana.', resumen: 'Los vídeos de «La barata, la normal y la cara» se ven el doble que la media y se comparten más. Los rankings largos se abandonan pronto. Esta semana habrá más tríos y facturas reales de talleres.', n: 14, fecha: new Date().toISOString() },
  panelVideos: { estrategia: null, rendimiento: { extremos: 1.4, comparar: 0.8 }, totales: { youtube: { vistas: 1898, megusta: 46, n: 4 }, instagram: { vistas: 812, megusta: 23, n: 3 } }, canal: { vistas: 2310, suscriptores: 18, videos: 7 }, avisos: ['Para ver las visualizaciones de Instagram, añade el permiso instagram_manage_insights al token'], videos: [
    { id: '2026-12-23-0', serie: '¿Qué es más caro?', numero: 4, porque: 'Sorprende y cruza dos sectores; lo último publicado eran rangos.', tipo: 'quiz', clave: 'talleres/embrague', estado: 'publicado', caption: 'Lo que de verdad cuesta cambiar el embrague 👇', creado: new Date().toISOString(), error: '', instagram: { url: 'https://instagram.com', megusta: 14, comentarios: 2, vistas: 812, alcance: 640 }, youtube: { url: 'https://youtube.com', vistas: 1260, megusta: 31, comentarios: 4 } },
    { id: '2026-12-22-1', tipo: 'comparar', clave: 'dentistas/empaste', estado: 'publicado', caption: '¿Empaste a 40 € o a 120 €? Depende de dónde vivas', creado: new Date(Date.now() - 864e5).toISOString(), error: '', instagram: { url: 'https://instagram.com', megusta: 9, comentarios: 0, vistas: null, alcance: null }, youtube: { url: 'https://youtube.com', vistas: 540, megusta: 12, comentarios: 1 } },
    { id: 'youtube-abc', tipo: 'suelto', clave: '', estado: 'suelto', caption: 'Primer vídeo de prueba #Shorts', creado: new Date(Date.now() - 2 * 864e5).toISOString(), error: '', instagram: null, youtube: { url: 'https://youtube.com', vistas: 37, megusta: 2, comentarios: 0 } },
    { id: '2026-12-22-0', tipo: 'hoy', clave: 'veterinarios/vacuna', estado: 'error', caption: 'Vacuna del perro: lo que se paga en España', creado: new Date(Date.now() - 1.2 * 864e5).toISOString(), error: 'media_publish: Fatal', instagram: null, youtube: { url: 'https://youtube.com', vistas: 98, megusta: 3, comentarios: 0 } },
  ] },
  panelAgente: { modo: 'propone', pausa: false, ultima: null, pasadas: [
    { fecha: new Date().toISOString(), modo: 'propone', origen: 'programado', revisadas: 2, aprobadas: 0, rechazadas: 0, dudas: 1, propuestas: 1, marcadas: 1, retiradas: 0, detalle: [
      { id: 'demo1', decision: 'aprobar', confianza: 0.91, motivo: 'Factura real de taller; el total incluye IVA y cuadra con las líneas', aplicado: false },
      { id: 'demo2', decision: 'dudar', confianza: 0.55, motivo: 'Autoescuelas es un sector nuevo: decide tú si se abre', aplicado: false },
      { id: 'pub1', decision: 'marcada', motivo: '«Cambio de aceite» a 980 € está muy fuera de lo normal (45–160 €)' }] },
  ] },
  panelRetirar: { estado: 'retirado' },
  panelPublicadas: [{ id: 'pub1', sector: 'veterinarios', provincia: '41', total: 197.23, mes: 12, anio: 2026, revisado: new Date().toISOString(), trabajos: [{ nombre: 'Consulta general veterinaria', precio: 45.98 }, { nombre: 'Vacuna polivalente', precio: 50.82 }] }, { id: 'pub2', sector: 'dentistas', provincia: '28', total: 145, mes: 12, anio: 2026, revisado: new Date(Date.now() - 864e5).toISOString(), trabajos: [{ nombre: 'Limpieza dental', precio: 60 }, { nombre: 'Empaste', precio: 85 }] }],
  panelSectores: { desde: new Date(Date.now() - 365 * 864e5).toISOString(), recortado: false, lista: [
    { k: 'autoescuela', texto: 'autoescuelas', busquedas: 64, sugerencias: 9, facturas: 3, puntos: 121, ultimo: new Date().toISOString(), ejemplos: [{ nombre: 'Pack de 20 clases prácticas', precio: 640, provincia: '28' }, { nombre: 'Matrícula y teórico', precio: 290, provincia: '28' }] },
    { k: 'optica', texto: 'ópticas', busquedas: 31, sugerencias: 4, facturas: 1, puntos: 53, ultimo: new Date(Date.now() - 3 * 864e5).toISOString(), ejemplos: [{ nombre: 'Gafas progresivas', precio: 420, provincia: '46' }] },
    { k: 'fisioterapia', texto: 'fisioterapia', busquedas: 22, sugerencias: 2, facturas: 0, puntos: 28, ultimo: new Date(Date.now() - 9 * 864e5).toISOString(), ejemplos: [] },
    { k: 'abogado', texto: 'abogado', busquedas: 12, sugerencias: 1, facturas: 0, puntos: 15, ultimo: new Date(Date.now() - 20 * 864e5).toISOString(), ejemplos: [] },
  ] },
}
const fn = <A, R>(nombre: string) => (a: A): Promise<R> => DEMO ? new Promise(ok => setTimeout(() => ok(EJEMPLO[nombre] as R), 400)) : httpsCallable<A, R>(getFunctions(appFirebase(), 'europe-west1'), nombre)(a).then(r => r.data)
const eur = (v: number) => `${v.toLocaleString('es-ES', { maximumFractionDigits: 2 })} €`
const errorTexto = (e: unknown) => {
  const x = e as { code?: string; message?: string }
  if (x?.code === 'functions/permission-denied') return `${x.message || 'Esta cuenta no tiene acceso al panel'}. Sal (botón de arriba a la derecha) y entra con la cuenta de Google de administración.`
  if (x?.code === 'functions/unauthenticated') return 'La sesión ha caducado. Sal y vuelve a entrar con Google.'
  if (x?.code === 'functions/not-found' || x?.code === 'functions/internal') return `El servidor no responde (${x.code.replace('functions/', '')}). Puede que falte hacer el deploy de las funciones.`
  return `No se ha podido cargar (${x?.code?.replace('functions/', '') || 'sin código'}: ${x?.message || 'error desconocido'}). Inténtalo de nuevo.`
}

export function Panel() {
  const [usuario, setUsuario] = useState<User | null | undefined>(undefined)
  const [fallo, setFallo] = useState('')
  const [pestana, setPestana] = useState<'revision' | 'cifras' | 'sectores' | 'videos' | 'agente' | 'tiktok'>(() => /tiktok=/.test(location.search) ? 'tiktok' : 'revision')
  useEffect(() => DEMO ? setUsuario({ email: 'demo@ejemplo.com' } as User) : onAuthStateChanged(getAuth(appFirebase()), setUsuario), [])
  if (usuario === undefined) return <div className="min-h-screen bg-suave" />
  if (!usuario) return (
    <main className="grid min-h-screen place-items-center bg-[#131a2e] px-5 text-suave">
      <div className="w-full max-w-sm text-center">
        <Logo grande className="justify-center" />
        <h1 className="display mt-10 text-[34px]">Panel privado</h1>
        <p className="mt-3 text-[15px] text-white/60">Entra con tu cuenta de Google para revisar facturas y ver las cifras.</p>
        <button onClick={() => { setFallo(''); const g = new GoogleAuthProvider(); g.setCustomParameters({ prompt: 'select_account' }); signInWithPopup(getAuth(appFirebase()), g).catch((e: { code?: string; message?: string }) => { if (/popup-blocked|cancelled-popup|operation-not-supported/.test(e?.code ?? '')) signInWithRedirect(getAuth(appFirebase()), g).catch(r => setFallo(String(r?.code || r))); else if (e?.code !== 'auth/popup-closed-by-user') setFallo(`${e?.code || 'error'}${e?.code === 'auth/unauthorized-domain' ? ': añade este dominio en Firebase → Authentication → Configuración → Dominios autorizados' : ''}`) }) }} className="pildora mt-8 h-12 w-full bg-melocoton px-6 text-[15px] font-semibold text-azul hover:bg-[#f4b98f]">Entrar con Google</button>
        {fallo && <p role="alert" className="mt-4 rounded-[12px] bg-white/10 px-3 py-2 text-[13.5px] text-melocoton">No se ha podido entrar ({fallo}).</p>}
      </div>
    </main>
  )
  return (
    <div className="min-h-screen bg-suave text-azul">
      <header className="sticky top-0 z-20 border-b border-azul/10 bg-[#F6F0E6]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-5">
          <a href="/" aria-label="Ir a la web"><span className="sm:hidden"><Logo claro={false} texto={0} /></span><span className="hidden sm:inline"><Logo claro={false} /></span></a>
          <nav role="tablist" className="ml-auto flex sm:ml-4 gap-0.5 sm:gap-1 rounded-full bg-azul/[.06] p-1">
            {([['revision', Inbox, 'Revisión'], ['agente', Bot, 'Agente'], ['cifras', BarChart3, 'Cifras'], ['videos', Clapperboard, 'Vídeos'], ['tiktok', Music2, 'Redes'], ['sectores', SquarePlus, 'Sectores']] as const).map(([k, I, t]) => (
              <button key={k} role="tab" aria-label={t} aria-selected={pestana === k} onClick={() => setPestana(k)} className={cn('inline-flex h-9 items-center gap-2 rounded-full px-3 text-[14px] font-medium lg:px-4', pestana === k ? 'bg-azul text-white' : 'hover:bg-white')}><I className="h-4 w-4" /><span className="hidden sm:inline">{t}</span></button>))}
          </nav>
          <span className="ml-auto hidden max-w-[30vw] truncate text-[13px] text-[#8a7f6e] sm:block">{usuario.email}</span>
          <BotonTema className="h-9 w-9" />
          <button onClick={() => signOut(getAuth(appFirebase()))} aria-label="Salir" className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-azul/20 hover:bg-white"><LogOut className="h-4 w-4" /></button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-8">{pestana === 'revision' ? <Revision /> : pestana === 'cifras' ? <CifrasVista /> : pestana === 'videos' ? <VideosVista /> : pestana === 'agente' ? <AgenteVista /> : pestana === 'tiktok' ? <TikTokVista /> : <SectoresVista />}</main>
    </div>
  )
}

function Revision() {
  const [lista, setLista] = useState<Envio[] | null>(null), [error, setError] = useState(''), [ocupado, setOcupado] = useState(''), [seguro, setSeguro] = useState(''), [motivo, setMotivo] = useState('')
  const cargar = useCallback(() => { setError(''); setLista(null); fn<object, Envio[]>('panelRevision')({}).then(setLista).catch(e => setError(errorTexto(e))) }, [])
  useEffect(cargar, [cargar])
  const decidir = async (id: string, accion: 'publicar' | 'rechazar' | 'mover', extra: { sector?: string; claves?: string[] } = {}) => {
    if (accion === 'rechazar' && seguro !== id) { setSeguro(id); setMotivo(lista?.find(x => x.id === id)?.agente?.mensaje || ''); return }
    setOcupado(id + accion)
    try { await fn<{ id: string; accion: string; sector?: string; claves?: string[]; motivo?: string }, { estado: string }>('panelDecidir')({ id, accion, ...extra, ...(accion === 'rechazar' && motivo.trim() ? { motivo: motivo.trim() } : {}) }); setLista(l => l?.filter(x => x.id !== id) ?? null) }
    catch (e) { setError((e as Error).message || 'No se ha podido.') } finally { setOcupado(''); setSeguro(''); setMotivo('') }
  }
  return (
    <section>
      <div className="flex items-end justify-between gap-4">
        <div><h1 className="display text-[34px]">Por revisar</h1><p className="mt-1 text-[15px] text-[#6b6455]">Aquí llegan las facturas que no se han publicado solas: algo no cuadraba o traen algo nuevo (un sector o un trabajo que aún no está en la web). El agente deja su propuesta; tú decides.</p></div>
        <button onClick={cargar} className="pildora h-10 gap-2 px-4 text-[14px] ring-1 ring-azul/20 hover:bg-white"><RefreshCw className="h-4 w-4" />Actualizar</button>
      </div>
      {error && <p role="alert" className="mt-6 rounded-[14px] bg-[#E2774A]/10 px-4 py-3 text-[14.5px] text-[#9b3b14]">{error}</p>}
      {!lista && !error && <div className="mt-6 space-y-3">{[0, 1].map(i => <div key={i} className="h-40 animate-pulse rounded-[22px] bg-white/70" />)}</div>}
      {lista?.length === 0 && <div className="mt-8 rounded-[22px] bg-white p-10 text-center"><Check className="mx-auto h-8 w-8 text-[#4f7d63]" /><p className="mt-3 text-[17px] font-semibold">No hay nada pendiente</p><p className="mt-1 text-[14.5px] text-[#6b6455]">Todo lo que ha llegado se ha publicado solo.</p></div>}
      <ul className="mt-6 space-y-4">
        {lista?.map(e => (
          <li key={e.id} className="rounded-[22px] bg-white p-5 ring-1 ring-[#eadfce] sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[13px] text-[#8a7f6e]">{e.creado ? new Date(e.creado).toLocaleString('es-ES') : ''}{e.ticket ? ` · ticket nº ${e.ticket}` : ''}</p>
                <p className="mt-1 text-[18px] font-semibold">{e.sector === 'otro' ? `Sector nuevo: ${e.sectorLibre || 'sin decir'}` : nombreSector(e.sector)}{e.provincia ? ` · ${nombreProvincia(e.provincia)}` : ''}{e.zona ? ` (${e.zona})` : ''}</p>
                {e.negocio && <p className="text-[14px] text-[#6b6455]">{e.negocio}</p>}
              </div>
              <span className={cn('rounded-full px-3 py-1 text-[12.5px] font-semibold', e.estado === 'revision' ? 'bg-melocoton/35 text-[#8f4517]' : 'bg-[#efe5d4]')}>{e.estado === 'revision' ? 'En revisión' : 'Atascada en pendiente'}</span>
            </div>
            {e.motivos.filter(m => !m.startsWith('Revisión manual')).length > 0 && <ul className="mt-4 space-y-1.5 rounded-[14px] bg-[#fbf3e6] p-3.5 text-[14px]">{e.motivos.filter(m => !m.startsWith('Revisión manual')).map((m, i) => <li key={i} className="flex gap-2"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#c0703e]" />{m}</li>)}</ul>}
            {e.comentario && <p className="mt-3 text-[14px] italic text-[#5f594d]">«{e.comentario}»</p>}
            {e.agente && <div className={cn('mt-3 flex gap-3 rounded-[14px] p-3.5 text-[14px]', e.agente.decision === 'aprobar' ? 'bg-[#e6f0e8]' : e.agente.decision === 'rechazar' ? 'bg-[#E2774A]/10' : 'bg-[#efe9f7]')}>
              <Bot className="mt-0.5 h-4 w-4 shrink-0" />
              <p><b>El agente propone {e.agente.decision === 'aprobar' ? 'publicarla' : e.agente.decision === 'rechazar' ? 'rechazarla' : 'que la mires tú'}</b> <span className="text-[#6b6455]">· {Math.round(e.agente.confianza * 100)} % de seguridad</span><br />{e.agente.motivo}{e.agente.mensaje && <span className="mt-1 block text-[13px] text-[#6b6455]">Le diría: «{e.agente.mensaje}»</span>}</p>
            </div>}
            <table className="mt-4 w-full text-[14.5px]"><tbody>
              {e.trabajos.map((t, i) => <tr key={i} className="border-b border-dashed border-[#eadfce]"><td className="py-2 pr-3">{t.nombre}<span className="ml-2 text-[12px] text-[#9a9283]">{t.clave}</span></td><td className="whitespace-nowrap py-2 text-right font-semibold tabular-nums">{t.precio ? eur(t.precio) : '—'}</td></tr>)}
              <tr><td className="pt-2 font-semibold">Total</td><td className="whitespace-nowrap pt-2 text-right font-semibold tabular-nums">{eur(e.total)}</td></tr>
            </tbody></table>
            {e.sector === 'otro' && <Mover e={e} ocupado={ocupado === e.id + 'mover'} mover={(sector, claves) => decidir(e.id, 'mover', { sector, claves })} />}
            <div className="mt-5 flex flex-wrap gap-2">
              {e.factura ? <a href={e.factura} target="_blank" rel="noreferrer" className="pildora h-10 gap-2 px-4 text-[14px] ring-1 ring-azul/20 hover:bg-suave"><ExternalLink className="h-4 w-4" />Ver factura</a> : <span className="inline-flex h-10 items-center px-2 text-[13.5px] text-[#9a9283]">Sin factura (escrita a mano o ya borrada)</span>}
              {e.sector === 'otro' ? null : <button onClick={() => decidir(e.id, 'publicar')} disabled={!!ocupado} className="pildora h-10 gap-2 bg-azul px-4 text-[14px] text-white hover:bg-noche disabled:opacity-50"><Check className="h-4 w-4" />{ocupado === e.id + 'publicar' ? 'Publicando…' : 'Publicar'}</button>}
              <button onClick={() => decidir(e.id, 'rechazar')} disabled={!!ocupado} className={cn('pildora h-10 gap-2 px-4 text-[14px] disabled:opacity-50', seguro === e.id ? 'bg-[#E2774A] text-white' : 'ring-1 ring-azul/20 hover:bg-suave')}><X className="h-4 w-4" />{seguro === e.id ? 'Sí, rechazar' : 'Rechazar'}</button>
            </div>
            {seguro === e.id && <label className="mt-3 block text-[13.5px] text-[#6b6455]">Motivo que le llegará por email a quien la sigue (opcional)
              <input value={motivo} onChange={ev => setMotivo(ev.target.value)} maxLength={300} placeholder="Por ejemplo: la foto no es una factura" className="mt-1.5 h-11 w-full rounded-[12px] bg-suave px-3 text-[14.5px] text-azul outline-none ring-1 ring-azul/15 focus:ring-2 focus:ring-melocoton" />
              <span className="mt-1 block text-[12.5px]">La factura no se borra: queda guardada como rechazada.</span></label>}
          </li>))}
      </ul>
      <Publicadas />
    </section>
  )
}

// Últimas publicadas: por si hay que retirar alguna (una prueba, un error)
type Publicada = { id: string; sector: string; provincia: string; total: number; mes: number; anio: number; revisado: string; trabajos: { nombre: string; precio: number }[] }
function Publicadas() {
  const [lista, setLista] = useState<Publicada[] | null>(null), [error, setError] = useState(''), [seguro, setSeguro] = useState(''), [ocupado, setOcupado] = useState('')
  useEffect(() => { fn<object, Publicada[]>('panelPublicadas')({}).then(setLista).catch(e => setError(errorTexto(e))) }, [])
  const retirar = async (id: string) => {
    if (seguro !== id) { setSeguro(id); return }
    setOcupado(id)
    try { await fn<{ id: string }, { estado: string }>('panelRetirar')({ id }); setLista(l => l?.filter(x => x.id !== id) ?? null) }
    catch (e) { setError((e as Error).message || 'No se ha podido.') } finally { setOcupado(''); setSeguro('') }
  }
  return (
    <div className="mt-12">
      <h2 className="display text-[26px]">Publicadas hace poco</h2>
      <p className="mt-1 text-[15px] text-[#6b6455]">Si alguna es una prueba o tiene un error, retírala: sus precios desaparecen de la web.</p>
      {error && <p className="mt-3 text-[14px] text-[#b3412a]">{error}</p>}
      {!lista ? <p className="mt-4 text-[14px] text-[#8a7f6e]">Cargando…</p> : !lista.length ? <p className="mt-4 text-[14px] text-[#8a7f6e]">Todavía no hay ninguna.</p> :
        <ul className="mt-4 divide-y divide-[#eadfce] overflow-hidden rounded-[22px] bg-white ring-1 ring-[#eadfce]">
          {lista.map(p => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <p className="text-[15px] font-semibold">{p.trabajos.map(t => t.nombre).slice(0, 2).join(' · ')}{p.trabajos.length > 2 ? ` y ${p.trabajos.length - 2} más` : ''}</p>
                <p className="text-[13px] text-[#8a7f6e]">{p.sector} · {p.total?.toLocaleString('es-ES', { maximumFractionDigits: 2 })} € · {p.mes}/{p.anio} · publicada {p.revisado ? new Date(p.revisado).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) : ''}</p>
              </div>
              <button onClick={() => retirar(p.id)} disabled={!!ocupado} className={cn('pildora h-10 px-4 text-[14px] disabled:opacity-50', seguro === p.id ? 'bg-[#E2774A] text-white' : 'ring-1 ring-azul/20 hover:bg-suave')}>{ocupado === p.id ? 'Retirando…' : seguro === p.id ? '¿Seguro? Retirar' : 'Retirar'}</button>
            </li>))}
        </ul>}
    </div>
  )
}

function Barras({ datos }: { datos: Cifras['porDia'] }) {
  const max = Math.max(1, ...datos.map(d => Math.max(d.visitas, d.comprobar, d.productos ?? 0)))
  return (
    <div className="flex h-44 items-end gap-[3px]" role="img" aria-label="Visitas por día">
      {datos.map(d => (
        <div key={d.dia} className="group relative flex h-full flex-1 flex-col justify-end">
          <div className="flex h-full items-end gap-[2px]">
            <div className="flex-1 rounded-t-[3px] bg-azul/80 transition-colors group-hover:bg-azul" style={{ height: `${(d.visitas / max) * 100}%` }} />
            <div className="flex-1 rounded-t-[3px] bg-melocoton" style={{ height: `${(d.comprobar / max) * 100}%` }} />
            <div className="flex-1 rounded-t-[3px] bg-[#6E9E83]" style={{ height: `${((d.productos ?? 0) / max) * 100}%` }} />
          </div>
          <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-[8px] bg-azul px-2 py-1 text-[12px] text-white group-hover:block">{new Date(d.dia).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}: {d.visitas} visitas · {d.comprobar} comprobaciones · {d.productos ?? 0} seguros y banco · {d.subidas} facturas</span>
        </div>))}
    </div>
  )
}

function Lista({ titulo, filas }: { titulo: string; filas: { k: string; v: number }[] }) {
  const max = Math.max(1, ...filas.map(f => f.v))
  return (
    <div className="rounded-[22px] bg-white p-5 ring-1 ring-[#eadfce]">
      <h2 className="text-[16px] font-semibold">{titulo}</h2>
      {!filas.length && <p className="mt-3 text-[14px] text-[#8a7f6e]">Todavía nada.</p>}
      <ul className="mt-3 space-y-2">{filas.map(f => (
        <li key={f.k} className="relative overflow-hidden rounded-[8px] px-2.5 py-1.5 text-[14px]">
          <span className="absolute inset-y-0 left-0 rounded-[8px] bg-melocoton/25" style={{ width: `${(f.v / max) * 100}%` }} />
          <span className="relative flex justify-between gap-3"><span className="min-w-0 truncate">{f.k}</span><b className="tabular-nums">{f.v}</b></span>
        </li>))}</ul>
    </div>
  )
}

// Embudo de facturas: de la visita a la factura subida, con lo que responde la gente en cada paso
function Embudo({ c }: { c: Cifras }) {
  const r = c.respuestas ?? {}, t = c.tipos
  const pasos: { k: string; v: number; d?: string; sub?: boolean }[] = [
    { k: 'Visitas', v: c.visitas },
    { k: 'Comprueban un precio', v: t.comprobar ?? 0 },
    { k: '«¿Ya lo has pagado?» → Sí, subir', v: r['ya_pagado:subir'] ?? 0, sub: true },
    { k: '«Aún no»', v: r['ya_pagado:luego'] ?? 0, d: `${r['ya_pagado:recordar_aqui'] ?? 0} recordar al volver · ${t.recordatorio ?? 0} por email`, sub: true },
    { k: 'Vuelven y ven la tarjeta', v: r['pendiente_factura:visto'] ?? 0, d: `${r['pendiente_factura:subir'] ?? 0} suben · ${r['pendiente_factura:luego'] ?? 0} todavía no · ${r['pendiente_factura:no'] ?? 0} no lo hicieron`, sub: true },
    { k: 'Facturas enviadas', v: t.subir_enviado ?? 0, d: c.lotes?.n ? `${c.lotes.n} veces subieron varias a la vez (${c.lotes.facturas} facturas)` : 'Aún nadie ha subido varias a la vez' },
  ]
  const max = Math.max(1, ...pasos.map(p => p.v))
  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="rounded-[22px] bg-white p-5 ring-1 ring-[#eadfce]">
        <h2 className="text-[16px] font-semibold">De la visita a la factura</h2>
        <p className="mt-1 text-[13px] text-[#8a7f6e]">Cada barra es frente a la más larga. El porcentaje, frente a las comprobaciones.</p>
        <ul className="mt-4 space-y-3">{pasos.map(p => (
          <li key={p.k} className={cn(p.sub && 'pl-4')}>
            <div className="flex items-baseline justify-between gap-3 text-[14px]"><span className="min-w-0 truncate">{p.k}</span><span className="shrink-0 tabular-nums"><b>{p.v.toLocaleString('es-ES')}</b>{p.sub && (t.comprobar ?? 0) > 0 && <span className="ml-2 text-[12.5px] text-[#8a7f6e]">{Math.round(p.v / (t.comprobar ?? 1) * 100)} %</span>}</span></div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#F1EBE1]"><div className="h-full rounded-full bg-azul/80 transition-[width] duration-700" style={{ width: `${Math.max(p.v ? 2 : 0, p.v / max * 100)}%` }} /></div>
            {p.d && <p className="mt-1 text-[12.5px] text-[#8a7f6e]">{p.d}</p>}
          </li>))}</ul>
      </div>
      <Lista titulo="De dónde llegan las facturas" filas={c.subidasOrigen ?? []} />
    </div>
  )
}

function CifrasVista() {
  const [dias, setDias] = useState(30), [c, setC] = useState<Cifras | null>(null), [error, setError] = useState('')
  useEffect(() => { setC(null); setError(''); fn<{ dias: number }, Cifras>('panelCifras')({ dias }).then(setC).catch(e => setError(errorTexto(e))) }, [dias])
  const tiles = useMemo(() => c ? [
    ['Visitas', c.visitas, `${c.visitas ? Math.round((c.movil / c.visitas) * 100) : 0} % desde el móvil`],
    ['Comprobaciones', c.tipos.comprobar ?? 0, `${c.visitas ? ((c.tipos.comprobar ?? 0) / c.visitas).toFixed(1).replace('.', ',') : 0} por visita`],
    ['Facturas enviadas', c.tipos.subir_enviado ?? 0, `${c.totales.publicados} publicadas · ${c.tipos.seguir_factura ?? 0} seguidas por email`],
    ['Presupuestos revisados', c.tipos.presupuesto ?? 0, 'con foto o PDF'],
    ['Resultados compartidos', c.tipos.compartir ?? 0, `${c.tipos.abrir_compartido ?? 0} abiertos desde un enlace`],
    ['Avisos pedidos', (c.tipos.alerta ?? 0) + (c.tipos.avisame ?? 0) + (c.tipos.recordatorio ?? 0), `${c.tipos.recordatorio ?? 0} para recordar subir la factura`],
    ['Precios publicados', c.totales.precios, 'desde facturas de usuarios'],
    ['Por revisar', c.totales.enRevision, 'facturas esperando'],
  ] as const : [], [c])
  const veredictos = c ? Object.entries(c.veredictos).map(([k, v]) => ({ k: ({ bien: 'Buen precio', normal: 'Lo habitual', caro: 'Caro', pocos: 'Pocos casos', sin_precio: 'Sin precio escrito' } as Record<string, string>)[k] ?? k, v })).sort((a, b) => b.v - a.v) : []
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="display text-[34px]">Cifras</h1><p className="mt-1 text-[15px] text-[#6b6455]">De la medición anónima, sin cookies. Se actualiza cada 5 minutos.</p></div>
        <div role="radiogroup" aria-label="Periodo" className="flex gap-1 rounded-full bg-azul/[.06] p-1">
          {[7, 30, 90].map(d => <button key={d} role="radio" aria-checked={dias === d} onClick={() => setDias(d)} className={cn('h-9 rounded-full px-4 text-[14px] font-medium', dias === d ? 'bg-azul text-white' : 'hover:bg-white')}>{d} días</button>)}
        </div>
      </div>
      {error && <p role="alert" className="mt-6 rounded-[14px] bg-[#E2774A]/10 px-4 py-3 text-[14.5px] text-[#9b3b14]">{error}</p>}
      {!c && !error && <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <div key={i} className="h-28 animate-pulse rounded-[20px] bg-white/70" />)}</div>}
      {c && <>
        <ul className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{tiles.map(([t, v, d]) => (
          <li key={t} className="rounded-[20px] bg-[#131a2e] p-4 text-suave sm:p-5">
            <p className="text-[13px] text-white/60">{t}</p>
            <p className="mt-2 text-[40px] leading-none text-melocoton" style={LED_FUENTE}>{v.toLocaleString('es-ES')}</p>
            <p className="mt-2 text-[12.5px] text-white/50">{d}</p>
          </li>))}</ul>
        <Embudo c={c} />
        <div className="mt-4 rounded-[22px] bg-white p-5 ring-1 ring-[#eadfce]">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-[16px] font-semibold">Cada día</h2>
            <p className="flex gap-4 text-[13px] text-[#6b6455]"><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-azul/80" />Visitas</span><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-melocoton" />Comprobaciones</span><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#6E9E83]" />Seguros y banco</span></p></div>
          <div className="mt-5">{c.porDia.length ? <Barras datos={c.porDia} /> : <p className="text-[14px] text-[#8a7f6e]">Todavía no hay visitas en este periodo.</p>}</div>
        </div>
        <div className="mt-4 rounded-[22px] bg-azul p-5 text-suave">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h2 className="text-[16px] font-semibold">Visitas desde IA</h2><p className="mt-1 text-[13px] text-suave/60">Gente que llega desde ChatGPT, Perplexity, Gemini, Copilot o Claude: señal de que nos citan.</p></div>
            <p className="text-[40px] leading-none text-melocoton" style={LED_FUENTE}>{(c.ia?.total ?? 0).toLocaleString('es-ES')}</p>
          </div>
          {c.ia?.total ? <div className="mt-4 grid gap-4 text-azul sm:grid-cols-2"><Lista titulo="Desde qué IA" filas={c.ia.fuentes} /><Lista titulo="A qué página llegan" filas={c.ia.paginas} /></div>
            : <p className="mt-3 text-[14px] text-suave/70">Todavía ninguna en este periodo.</p>}
        </div>
        <div className="mt-4 rounded-[22px] bg-white p-5 ring-1 ring-[#eadfce]">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h2 className="text-[16px] font-semibold">Calculadoras</h2><p className="mt-1 text-[13px] text-[#8a7f6e]">Veces que alguien cambia algún dato (uso), que comparte el resultado y que se abre metida en otra web.</p></div>
            <p className="text-[32px] leading-none" style={LED_FUENTE}>{(c.calculadoras ?? []).reduce((a, x) => a + x.uso, 0).toLocaleString('es-ES')}</p>
          </div>
          {(c.calculadoras ?? []).length ? <table className="mt-3 w-full text-[14px]"><thead><tr className="text-left text-[12.5px] text-[#8a7f6e]"><th className="py-1.5 font-medium">Calculadora</th><th className="py-1.5 text-right font-medium">Uso</th><th className="py-1.5 text-right font-medium">Compartida</th><th className="py-1.5 text-right font-medium">En otras webs</th></tr></thead>
            <tbody className="divide-y divide-[#efe6d8]">{c.calculadoras!.map(x => <tr key={x.k}><td className="py-2">{CALCULADORAS.find(y => y.slug === x.k)?.corto ?? x.k}</td><td className="py-2 text-right tabular-nums">{x.uso}</td><td className="py-2 text-right tabular-nums">{x.compartir}</td><td className="py-2 text-right tabular-nums">{x.insertada ?? 0}</td></tr>)}</tbody></table>
            : <p className="mt-3 text-[14px] text-[#8a7f6e]">Todavía nadie las ha usado en este periodo.</p>}
          {(c.calculadorasWebs ?? []).length > 0 && <p className="mt-3 text-[13px] text-[#6b6455]">Webs que las tienen insertadas: {c.calculadorasWebs!.map(w => `${w.k} (${w.v})`).join(' · ')}</p>}
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <Lista titulo="De dónde llegan" filas={c.origen} />
          <Lista titulo="Lo que más se comprueba" filas={c.buscados.map(b => ({ k: b.nombre, v: b.v }))} />
          <Lista titulo="Qué veredicto sale" filas={veredictos} />
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Lista titulo="Tus seguros: importes sumados" filas={Object.entries(c.primas ?? {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ k: k === 'total' ? 'Total' : k, v }))} />
          <Lista titulo="Lo que viene: votos" filas={Object.entries(c.ideas ?? {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ k: NOMBRE_IDEA[k] ?? k, v }))} />
          <div className="rounded-[22px] bg-white p-5 ring-1 ring-[#eadfce]"><h2 className="text-[16px] font-semibold">Ideas que nos escriben</h2>
            {(c.sugerencias ?? []).length ? <ul className="mt-3 divide-y divide-[#efe6d8] text-[14px]">{c.sugerencias!.map((x, i) => <li key={i} className="flex justify-between gap-3 py-2"><span className="min-w-0">{x.texto}</span><span className="shrink-0 text-[12.5px] text-[#8a7f6e]">{x.fecha ? new Date(x.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) : ''}</span></li>)}</ul> : <p className="mt-3 text-[14px] text-[#8a7f6e]">Todavía ninguna.</p>}
          </div>
        </div>
        {c.recortado && <p className="mt-4 text-[13px] text-[#8a7f6e]">Hay más de 20.000 eventos en el periodo: las cifras por día y las listas cuentan los más recientes.</p>}
      </>}
      <BloqueGA dias={dias} />
      <IndicePanel />
    </section>
  )
}

// Google Analytics: solo cuenta a quien acepta las cookies, así que sale por debajo de las visitas de arriba
type GA = { configurado: boolean; cuentaServicio?: string; error?: string; dias?: number
  totales?: { usuarios: number; sesiones: number; vistas: number; duracion: number; rebote: number }
  porDia?: { dia: string; usuarios: number; sesiones: number; vistas: number }[]; paginas?: { k: string; v: number }[]; fuentes?: { k: string; v: number }[] }
function BloqueGA({ dias }: { dias: number }) {
  const [g, setG] = useState<GA | null>(null), [error, setError] = useState('')
  useEffect(() => { if (DEMO) { setG({ configurado: false, cuentaServicio: '557633244019-compute@developer.gserviceaccount.com' }); return } setG(null); setError(''); fn<{ dias: number }, GA>('panelGA')({ dias }).then(setG).catch(e => setError(errorTexto(e))) }, [dias])
  const max = Math.max(1, ...(g?.porDia ?? []).map(d => d.usuarios))
  return (
    <div className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="display text-[28px]">Google Analytics</h2><p className="mt-1 text-[14px] text-[#6b6455]">Solo cuenta a quien acepta las cookies, así que sale por debajo de las visitas de arriba. Se actualiza cada 10 minutos.</p></div>
        <a href="https://analytics.google.com" target="_blank" rel="noopener" className="text-[14px] font-medium underline underline-offset-4">Abrir Google Analytics</a>
      </div>
      {error && <p role="alert" className="mt-4 rounded-[14px] bg-[#E2774A]/10 px-4 py-3 text-[14.5px] text-[#9b3b14]">{error}</p>}
      {!g && !error && <div className="mt-4 h-40 animate-pulse rounded-[22px] bg-white/70" />}
      {g && (!g.configurado || g.error) && <div className="mt-4 rounded-[22px] bg-white p-5 text-[14.5px] leading-relaxed ring-1 ring-[#eadfce]">
        <p className="font-semibold">{g.error ? 'No se han podido leer los datos de Google Analytics' : 'Falta conectar Google Analytics con el panel'}</p>
        {g.error && <p className="mt-1 text-[13.5px] text-[#9b3b14]">{g.error}</p>}
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[#4f4a40]">
          <li>En Google Analytics, entra en Administrar → Gestión de acceso a la propiedad y añade como <b>Lector</b> a: <code className="rounded bg-suave px-1.5 py-0.5 text-[13px]">{g.cuentaServicio || 'la cuenta de servicio de las funciones'}</code></li>
          <li>En Google Cloud (proyecto preciopagado-bc090), activa la API <b>Google Analytics Data API</b>.</li>
          <li>Copia el <b>ID de la propiedad</b> (Administrar → Detalles de la propiedad; es un número) para ponerlo en las funciones.</li>
        </ol>
      </div>}
      {g?.configurado && !g.error && g.totales && <>
        <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">{([
          ['Usuarios', g.totales.usuarios, 'que aceptaron cookies'], ['Sesiones', g.totales.sesiones, `${g.totales.rebote} % de rebote`],
          ['Páginas vistas', g.totales.vistas, `${g.totales.sesiones ? (g.totales.vistas / g.totales.sesiones).toFixed(1).replace('.', ',') : 0} por sesión`],
          ['Tiempo por sesión', g.totales.duracion, 'segundos de media'],
        ] as const).map(([t, v, d]) => (
          <li key={t} className="rounded-[20px] bg-white p-4 ring-1 ring-[#eadfce] sm:p-5"><p className="text-[13px] text-[#6b6455]">{t}</p><p className="mt-2 text-[36px] leading-none text-azul" style={LED_FUENTE}>{v.toLocaleString('es-ES')}</p><p className="mt-2 text-[12.5px] text-[#8a7f6e]">{d}</p></li>))}</ul>
        <div className="mt-4 rounded-[22px] bg-white p-5 ring-1 ring-[#eadfce]">
          <h3 className="text-[16px] font-semibold">Usuarios cada día</h3>
          <div className="mt-5 flex h-36 items-end gap-[3px]" role="img" aria-label="Usuarios por día">
            {(g.porDia ?? []).map(d => <div key={d.dia} className="group relative flex h-full flex-1 items-end">
              <div className="w-full rounded-t-[3px] bg-azul/70 group-hover:bg-azul" style={{ height: `${(d.usuarios / max) * 100}%` }} />
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-[8px] bg-azul px-2 py-1 text-[12px] text-white group-hover:block">{new Date(d.dia).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}: {d.usuarios} usuarios · {d.vistas} páginas</span>
            </div>)}
          </div>
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Lista titulo="Páginas más vistas" filas={g.paginas ?? []} />
          <Lista titulo="De dónde llegan (Analytics)" filas={g.fuentes ?? []} />
        </div>
      </>}
    </div>
  )
}

// Qué sectores pide la gente: búsquedas sin resultado, sugerencias y facturas de "otra cosa"
function SectoresVista() {
  const [d, setD] = useState<{ lista: Pedido[]; desde: string; recortado: boolean } | null>(null), [error, setError] = useState('')
  useEffect(() => { fn<object, { lista: Pedido[]; desde: string; recortado: boolean }>('panelSectores')({}).then(setD).catch(e => setError(errorTexto(e))) }, [])
  const max = Math.max(1, ...(d?.lista ?? []).map(x => x.puntos))
  return (
    <section>
      <h1 className="display text-[34px]">Sectores que faltan</h1>
      <p className="mt-1 max-w-2xl text-[15px] text-[#6b6455]">Lo que la gente busca y no encuentra, lo que pide y las facturas que sube de cosas que aún no tenemos (último año). Una factura cuenta como 10 búsquedas y una sugerencia como 3.</p>
      {error && <p role="alert" className="mt-6 rounded-[14px] bg-[#E2774A]/10 px-4 py-3 text-[14.5px] text-[#9b3b14]">{error}</p>}
      {!d && !error && <div className="mt-6 space-y-3">{[0, 1, 2].map(i => <div key={i} className="h-20 animate-pulse rounded-[18px] bg-white/70" />)}</div>}
      {d?.lista.length === 0 && <div className="mt-8 rounded-[22px] bg-white p-10 text-center"><p className="text-[17px] font-semibold">Todavía nadie ha pedido nada</p><p className="mt-1 text-[14.5px] text-[#6b6455]">Aparecerá aquí en cuanto alguien busque algo que no tenemos.</p></div>}
      <ol className="mt-6 space-y-3">
        {d?.lista.map((x, i) => {
          const listo = x.facturas >= 5 || x.puntos >= 60
          return (
            <li key={x.k} className="relative overflow-hidden rounded-[20px] bg-white p-4 ring-1 ring-[#eadfce] sm:p-5">
              <span aria-hidden className="absolute inset-y-0 left-0 bg-melocoton/15" style={{ width: `${(x.puntos / max) * 100}%` }} />
              <div className="relative flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[18px] font-semibold first-letter:uppercase"><span className="mr-2 text-[13px] font-normal text-[#9a9283] tabular-nums">{i + 1}</span>{x.texto}</p>
                  <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[13.5px] text-[#6b6455]">
                    <span className="inline-flex items-center gap-1.5"><Search className="h-3.5 w-3.5" />{x.busquedas} {x.busquedas === 1 ? 'búsqueda' : 'búsquedas'}</span>
                    <span className="inline-flex items-center gap-1.5"><MessageSquarePlus className="h-3.5 w-3.5" />{x.sugerencias} lo piden</span>
                    <span className="inline-flex items-center gap-1.5"><FileText className="h-3.5 w-3.5" />{x.facturas} {x.facturas === 1 ? 'factura guardada' : 'facturas guardadas'}</span>
                  </p>
                </div>
                <span className={cn('rounded-full px-3 py-1 text-[12.5px] font-semibold', listo ? 'bg-[#6E9E83]/20 text-[#2f5a43]' : 'bg-suave text-[#8a7f6e]')}>{listo ? 'Merece la pena abrirlo' : 'Aún pocos'}</span>
              </div>
              {x.ejemplos.length > 0 && <ul className="relative mt-3 flex flex-wrap gap-2">{x.ejemplos.map((e, j) => <li key={j} className="rounded-full bg-suave px-3 py-1 text-[13px]">{e.nombre}{e.precio ? ` · ${eur(e.precio)}` : ''}{e.provincia ? ` · ${nombreProvincia(e.provincia)}` : ''}</li>)}</ul>}
            </li>)
        })}
      </ol>
      {d && <div className="mt-8 rounded-[22px] bg-[#131a2e] p-5 text-suave sm:p-6">
        <h2 className="text-[16px] font-semibold">Cómo se abre un sector</h2>
        <p className="mt-2 text-[14.5px] leading-relaxed text-white/70">Cada sector es una ficha: su nombre, sus trabajos (con qué suele incluir cada uno y con qué palabras lo busca la gente) y unos primeros precios con su fuente. Pide a Claude «abre el sector de autoescuelas» y te prepara la ficha con tarifas públicas y estudios. Las facturas que lleguen como «otra cosa» se quedan en Revisión (con su archivo, hasta 12 meses) para publicarlas en cuanto el sector exista.</p>
      </div>}
      {d?.recortado && <p className="mt-4 text-[13px] text-[#8a7f6e]">Hay más de 10.000 búsquedas en el año: se cuentan las más recientes.</p>}
    </section>
  )
}

// Factura de un sector que aún no existía: se pasa a uno de la web, con el trabajo de cada línea, y se publica
function Mover({ e, ocupado, mover }: { e: Envio; ocupado: boolean; mover: (sector: string, claves: string[]) => void }) {
  const propuesto = SECTORES.find(x => (e.sectorLibre || '').toLowerCase().includes(x.nombre.toLowerCase().slice(0, 6)))?.k ?? ''
  const [sector, setSector] = useState(propuesto)
  const cats = sector ? categorias(sector) : []
  const adivina = (nombre: string, s: string) => { const k = sugerir(nombre, s, 1)[0]?.k; return k && categorias(s).some(c => c[0] === k) ? k : '' }
  const [claves, setClaves] = useState<string[]>(() => e.trabajos.map(t => propuesto ? adivina(t.nombre, propuesto) : ''))
  const cambiaSector = (s: string) => { setSector(s); setClaves(e.trabajos.map(t => s ? adivina(t.nombre, s) : '')) }
  const listo = !!sector && claves.every(Boolean)
  return (
    <div className="mt-4 rounded-[16px] bg-[#f3efe6] p-4">
      <p className="text-[14px] font-semibold">¿Ya existe el sector? Pásala y publícala</p>
      <p className="mt-0.5 text-[13px] text-[#6b6455]">Si aún no existe, déjala aquí: se guarda hasta 12 meses.</p>
      <label className="mt-3 block max-w-xs text-[13px] font-medium">Sector
        <select value={sector} onChange={x => cambiaSector(x.target.value)} className="mt-1 h-10 w-full rounded-[12px] bg-white px-3 text-[14.5px] ring-1 ring-[#e3d6c0]"><option value="">Elige</option>{SECTORES.map(x => <option key={x.k} value={x.k}>{x.nombre}</option>)}</select>
      </label>
      {sector && <ul className="mt-3 space-y-2">{e.trabajos.map((t, i) => (
        <li key={i} className="grid gap-2 text-[14px] sm:grid-cols-[minmax(0,1fr)_260px] sm:items-center">
          <span className="min-w-0 truncate">{t.nombre} <b className="tabular-nums">{t.precio ? eur(t.precio) : ''}</b></span>
          <select aria-label={`Trabajo de ${t.nombre}`} value={claves[i]} onChange={x => setClaves(c => c.map((v, j) => j === i ? x.target.value : v))} className={cn('h-10 rounded-[12px] bg-white px-3 text-[14px] ring-1', claves[i] ? 'ring-[#e3d6c0]' : 'ring-[#E2774A]')}><option value="">Elige el trabajo</option>{cats.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
        </li>))}</ul>}
      <button disabled={!listo || ocupado} onClick={() => mover(sector, claves)} className="pildora mt-3 h-10 gap-2 bg-azul px-4 text-[14px] text-white hover:bg-noche disabled:opacity-40"><Check className="h-4 w-4" />{ocupado ? 'Publicando…' : `Pasar a ${SECTORES.find(x => x.k === sector)?.nombre ?? 'un sector'} y publicar`}</button>
    </div>
  )
}

// Vídeos publicados con sus visualizaciones en YouTube e Instagram
type Red = { url: string; vistas?: number | null; megusta?: number | null; comentarios?: number | null; alcance?: number | null }
type Tot = { vistas: number; megusta: number; n: number }
type Video = { serie?: string; numero?: number; porque?: string; x?: string; id: string; tipo: string; clave: string; estado: string; caption: string; creado: string | null; error: string; instagram: Red | null; youtube: Red | null }
const num = (v?: number | null) => v == null ? '—' : v.toLocaleString('es-ES')
const TIPOS_VIDEO: Record<string, string> = { hoy: 'Factura de hoy', rango: 'Rango de precios', extremos: 'Del más barato al más caro', comparar: 'Comparación', temporada: 'De temporada', funcion: 'Función de la web', adivina: '¿Caro o barato? (serie diaria)', quiz: '¿Qué es más caro?', ranking: 'Top precios', provincia: '¿Dónde se paga más?', consejos: 'Antes de pagar', factura: 'Factura real', trio: 'La barata, la normal y la cara', anuncio: 'Lo que anuncian y lo que se paga', antes: 'Antes y ahora', par: 'Dos trabajos', suelto: 'Pruebas o a mano' }
const nombreTipo = (t: string) => TIPOS_VIDEO[t] || t
type Plataforma = 'todas' | 'youtube' | 'instagram'
type Estrategia = { pesos?: Record<string, number>; sectores?: Record<string, number>; consejos?: string[]; horas?: string; resumen?: string; n?: number; fecha?: string | null; saltado?: string }
// Lo que decidió el repaso semanal de la IA (cada lunes) y un botón para repasar ya
function RepasoVideos({ inicial }: { inicial?: Estrategia | null }) {
  const [e, setE] = useState<Estrategia | null>(inicial ?? null), [cargando, setCargando] = useState(false), [nota, setNota] = useState('')
  const repasar = () => { setCargando(true); setNota(''); fn<object, Estrategia>('repasoVideosAhora')({}).then(r => { if (r.saltado) setNota(r.saltado); else setE(r) }).catch(x => setNota(errorTexto(x))).finally(() => setCargando(false)) }
  const pesos = Object.entries(e?.pesos ?? {}).sort((a, b) => b[1] - a[1])
  const sectores = Object.entries(e?.sectores ?? {}).sort((a, b) => b[1] - a[1])
  const chip = ([t, v]: [string, number], nombre: string) => <li key={t} className={cn('rounded-full px-3 py-1 text-[13px]', v >= 1.15 ? 'bg-[#e6f0e8] text-[#2f5d43]' : v <= 0.85 ? 'bg-[#fbe9d9] text-[#9b3b14]' : 'bg-[#f3ede3] text-[#6b6455]')}>{nombre} ×{v.toFixed(1).replace('.', ',')}</li>
  return (
    <div className="mt-3 rounded-[20px] bg-white p-5 ring-1 ring-[#eadfce]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-[15px] font-semibold">Lo que ha aprendido la IA</h2>
          <p className="mt-0.5 text-[13px] text-[#6b6455]">{e?.fecha ? `Repaso del ${new Date(e.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })} con ${e.n ?? '?'} vídeos. Se aplica solo al elegir tema y al escribir el guion.` : 'Cada lunes mira cómo le ha ido a cada vídeo y ajusta qué hacer más. Necesita 8 vídeos medidos.'}</p></div>
        <button onClick={repasar} disabled={cargando} className="pildora h-9 gap-2 px-3.5 text-[13.5px] ring-1 ring-azul/20 hover:bg-[#fbf7f0] disabled:opacity-60"><RefreshCw className={cn('h-4 w-4', cargando && 'animate-spin')} />{cargando ? 'Repasando…' : 'Repasar ahora'}</button>
      </div>
      {nota && <p className="mt-3 text-[14px] text-[#6b6455]">{nota}</p>}
      {e?.resumen && <p className="mt-3 text-[14.5px] leading-relaxed">{e.resumen}</p>}
      {pesos.length > 0 && <><p className="mt-4 text-[13px] font-medium text-[#6b6455]">Tipos de vídeo</p><ul className="mt-1.5 flex flex-wrap gap-1.5">{pesos.map(x => chip(x, nombreTipo(x[0])))}</ul></>}
      {sectores.length > 0 && <><p className="mt-3 text-[13px] font-medium text-[#6b6455]">Sectores</p><ul className="mt-1.5 flex flex-wrap gap-1.5">{sectores.map(x => chip(x, x[0].replace(/_/g, ' ')))}</ul></>}
      {!!e?.consejos?.length && <><p className="mt-3 text-[13px] font-medium text-[#6b6455]">Consejos para los guiones</p><ul className="mt-1.5 space-y-1 text-[14px]">{e.consejos.map(c => <li key={c}>· {c}</li>)}</ul></>}
      {e?.horas && <p className="mt-3 text-[13.5px] text-[#6b6455]"><b>Horas:</b> {e.horas}</p>}
    </div>
  )
}
function VideosVista() {
  type Datos = { avisos: string[]; canal?: { vistas: number; suscriptores: number; videos: number } | null; estrategia?: Estrategia | null; rendimiento?: Record<string, number>; totales?: { youtube: Tot; instagram: Tot }; videos: Video[] }
  const [d, setD] = useState<Datos | null>(null), [error, setError] = useState('')
  const [red, setRed] = useState<Plataforma>('todas'), [tipo, setTipo] = useState('todos'), [dias, setDias] = useState(30), [orden, setOrden] = useState<'recientes' | 'vistas'>('recientes')
  const cargar = useCallback(() => { setError(''); setD(null); fn<object, Datos>('panelVideos')({}).then(setD).catch(e => setError(errorTexto(e))) }, [])
  useEffect(cargar, [cargar])
  const redes = (v: Video) => (red === 'todas' ? [v.youtube, v.instagram] : [v[red]]).filter((r): r is Red => !!r)
  const vistasDe = (v: Video) => redes(v).reduce((a, r) => a + (r.vistas ?? 0), 0)
  const lista = useMemo(() => {
    if (!d) return []
    const desde = dias ? Date.now() - dias * 864e5 : 0
    return d.videos
      .filter(v => (tipo === 'todos' || v.tipo === tipo) && (!v.creado || Date.parse(v.creado) >= desde) && (red === 'todas' || v[red] || v.estado === 'error'))
      .sort((a, b) => orden === 'vistas' ? vistasDe(b) - vistasDe(a) : Date.parse(b.creado || '0') - Date.parse(a.creado || '0'))
  }, [d, red, tipo, dias, orden]) // eslint-disable-line react-hooks/exhaustive-deps
  const publicados = lista.filter(v => redes(v).length)
  const vistas = publicados.reduce((a, v) => a + vistasDe(v), 0)
  const megusta = publicados.reduce((a, v) => a + redes(v).reduce((x, r) => x + (r.megusta ?? 0), 0), 0)
  const coment = publicados.reduce((a, v) => a + redes(v).reduce((x, r) => x + (r.comentarios ?? 0), 0), 0)
  // Vistas por día, separadas por red
  const nDias = Math.min(dias || 30, 30)
  const porDia = Array.from({ length: nDias }, (_, k) => { const f = new Date(Date.now() - (nDias - 1 - k) * 864e5); return { f, yt: 0, ig: 0 } })
  for (const v of publicados) {
    if (!v.creado) continue
    const k = nDias - 1 - Math.floor((new Date().setHours(23, 59, 59) - Date.parse(v.creado)) / 864e5)
    if (k < 0 || k >= nDias) continue
    if (red !== 'instagram') porDia[k].yt += v.youtube?.vistas ?? 0
    if (red !== 'youtube') porDia[k].ig += v.instagram?.vistas ?? 0
  }
  const maxDia = Math.max(1, ...porDia.map(x => x.yt + x.ig))
  // Media de vistas por tipo de vídeo
  const grupos = new Map<string, number[]>()
  for (const v of publicados) grupos.set(v.tipo, [...(grupos.get(v.tipo) ?? []), vistasDe(v)])
  const porTipo = [...grupos].map(([t, xs]) => ({ t, n: xs.length, media: Math.round(xs.reduce((a, x) => a + x, 0) / xs.length) })).sort((a, b) => b.media - a.media)
  const maxTipo = Math.max(1, ...porTipo.map(x => x.media))
  const mejor = porTipo.filter(x => x.t !== 'suelto' && x.n >= 2)[0]
  const tiposHay = d ? [...new Set(d.videos.map(v => v.tipo))] : []
  const pastilla = (activo: boolean) => cn('h-9 rounded-full px-3.5 text-[13.5px] font-medium', activo ? 'bg-azul text-white' : 'bg-white ring-1 ring-[#eadfce] hover:ring-azul/30')
  const selector = 'h-9 rounded-full bg-white px-3 text-[13.5px] ring-1 ring-[#eadfce] outline-none focus:ring-2 focus:ring-melocoton'
  return (
    <section>
      <div className="flex items-end justify-between gap-4">
        <div><h1 className="display text-[34px]">Vídeos</h1><p className="mt-1 text-[15px] text-[#6b6455]">Lo publicado en YouTube e Instagram y qué funciona mejor.</p></div>
        <button onClick={cargar} className="pildora h-10 gap-2 px-4 text-[14px] ring-1 ring-azul/20 hover:bg-white"><RefreshCw className="h-4 w-4" />Actualizar</button>
      </div>
      {error && <p role="alert" className="mt-6 rounded-[14px] bg-[#E2774A]/10 px-4 py-3 text-[14.5px] text-[#9b3b14]">{error}</p>}
      {!d && !error && <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map(i => <div key={i} className="h-28 animate-pulse rounded-[20px] bg-white/70" />)}</div>}
      {d && <>
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Plataforma" className="flex gap-1.5">{([['todas', 'Todas'], ['youtube', 'YouTube'], ['instagram', 'Instagram']] as const).map(([k, t]) => <button key={k} aria-pressed={red === k} onClick={() => setRed(k)} className={pastilla(red === k)}>{t}</button>)}</div>
          <select aria-label="Tipo de vídeo" value={tipo} onChange={e => setTipo(e.target.value)} className={selector}><option value="todos">Todos los tipos</option>{tiposHay.map(t => <option key={t} value={t}>{nombreTipo(t)}</option>)}</select>
          <select aria-label="Periodo" value={dias} onChange={e => setDias(+e.target.value)} className={selector}><option value={7}>Últimos 7 días</option><option value={30}>Últimos 30 días</option><option value={0}>Desde el principio</option></select>
          <select aria-label="Orden" value={orden} onChange={e => setOrden(e.target.value as 'recientes' | 'vistas')} className={selector}><option value="recientes">Más recientes</option><option value="vistas">Más vistos</option></select>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">{([
          ['Vistas', vistas, red === 'instagram' ? 'en Instagram' : red === 'youtube' ? 'en YouTube' : 'YouTube + Instagram'],
          ['Media por vídeo', publicados.length ? Math.round(vistas / publicados.length) : 0, `${publicados.length} ${publicados.length === 1 ? 'vídeo publicado' : 'vídeos publicados'}`],
          ['Interacción', vistas ? Math.round((megusta + coment) / vistas * 1000) / 10 : 0, `% · ${megusta} me gusta · ${coment} comentarios`],
          ['Suscriptores', d.canal?.suscriptores ?? 0, `en YouTube · ${lista.filter(v => v.estado === 'error').length} con error`],
        ] as const).map(([t, v, x]) => (
          <li key={t} className="rounded-[20px] bg-[#131a2e] p-4 text-suave sm:p-5">
            <p className="text-[13px] text-white/60">{t}</p>
            <p className="mt-2 text-[40px] leading-none text-melocoton" style={LED_FUENTE}>{v.toLocaleString('es-ES')}</p>
            <p className="mt-2 text-[12.5px] text-white/50">{x}</p>
          </li>))}</ul>
        {mejor && <p className="mt-3 rounded-[14px] bg-[#e6f0e8] px-4 py-3 text-[14.5px] text-[#2f5d43]"><b>Lo que mejor funciona:</b> {nombreTipo(mejor.t).toLowerCase()}, con {mejor.media.toLocaleString('es-ES')} vistas de media en {mejor.n} vídeos.{d.rendimiento?.[mejor.t] ? ` El sistema ya le da ${d.rendimiento[mejor.t] >= 1 ? 'más' : 'menos'} peso al elegir tema.` : ' El sistema empieza a ajustar los temas a partir de 6 vídeos medidos.'}</p>}
        <RepasoVideos inicial={d.estrategia} />
        {d.avisos.map(a => <p key={a} className="mt-3 rounded-[14px] bg-[#fbf3e6] px-4 py-3 text-[14px]"><TriangleAlert className="mr-2 inline h-4 w-4 text-[#c0702f]" />{a}</p>)}
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          <div className="rounded-[20px] bg-white p-5 ring-1 ring-[#eadfce]">
            <div className="flex items-center justify-between gap-2"><h2 className="text-[15px] font-semibold">Vistas según el día de publicación</h2>
              <p className="flex gap-3 text-[12.5px] text-[#6b6455]">{red !== 'instagram' && <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-azul" />YouTube</span>}{red !== 'youtube' && <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-melocoton" />Instagram</span>}</p></div>
            <div className="mt-4 flex h-40 items-end gap-[3px]" role="img" aria-label="Vistas por día de publicación">{porDia.map((x, k) => (
              <div key={k} className="flex h-full flex-1 flex-col justify-end" title={`${x.f.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}: ${x.yt + x.ig} vistas`}>
                {x.ig > 0 && <div className="rounded-t-[3px] bg-melocoton" style={{ height: `${x.ig / maxDia * 100}%` }} />}
                {x.yt > 0 && <div className={cn('bg-azul', !x.ig && 'rounded-t-[3px]')} style={{ height: `${x.yt / maxDia * 100}%` }} />}
                {!x.yt && !x.ig && <div className="h-[2px] bg-[#eadfce]" />}
              </div>))}</div>
            <div className="mt-2 flex justify-between text-[12px] text-[#8a7f6e]"><span>{porDia[0].f.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</span><span>hoy</span></div>
          </div>
          <div className="rounded-[20px] bg-white p-5 ring-1 ring-[#eadfce]">
            <h2 className="text-[15px] font-semibold">Media de vistas por tipo de vídeo</h2>
            {porTipo.length === 0 ? <p className="mt-4 text-[14px] text-[#6b6455]">Sin vídeos en este filtro.</p> : <ul className="mt-4 space-y-3">{porTipo.map(x => (
              <li key={x.t}>
                <div className="flex justify-between gap-2 text-[13.5px]"><span>{nombreTipo(x.t)} <span className="text-[#8a7f6e]">· {x.n} {x.n === 1 ? 'vídeo' : 'vídeos'}{d.rendimiento?.[x.t] ? ` · peso ×${d.rendimiento[x.t].toFixed(1).replace('.', ',')}` : ''}</span></span><b className="tabular-nums">{x.media.toLocaleString('es-ES')}</b></div>
                <div className="mt-1 h-2.5 rounded-full bg-suave"><div className="h-full rounded-full bg-azul" style={{ width: `${Math.max(2, x.media / maxTipo * 100)}%` }} /></div>
              </li>))}</ul>}
          </div>
        </div>
        {lista.length === 0 && <p className="mt-6 rounded-[22px] bg-white p-8 text-center text-[15px] text-[#6b6455]">No hay vídeos con estos filtros.</p>}
        <ul className="mt-6 space-y-3">{lista.map(v => (
          <li key={v.id} className="rounded-[20px] bg-white p-4 ring-1 ring-[#eadfce] sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0"><p className="text-[13px] text-[#8a7f6e]">{v.creado ? new Date(v.creado).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' }) : v.id} · {nombreTipo(v.tipo)}{v.clave ? ` · ${v.clave.replace(/^[a-z]+:/, '').replace(/:.*$/, '')}` : ''}</p>
                <p className="mt-1 text-[16px] font-semibold">{v.serie && v.numero ? <span className="mr-1.5 text-[#c0702f]">{v.serie} #{v.numero} ·</span> : null}{v.caption || 'Sin texto'}</p></div>
              <div className="flex items-center gap-2">
                {redes(v).length > 0 && <span className="text-[13.5px] font-semibold tabular-nums"><Play className="mr-1 inline h-3.5 w-3.5" />{vistasDe(v).toLocaleString('es-ES')}</span>}
                <span className={cn('rounded-full px-3 py-1 text-[12.5px] font-semibold', v.estado === 'error' ? 'bg-[#E2774A]/15 text-[#9b3b14]' : v.estado === 'publicado' ? 'bg-[#e6f0e8] text-[#2f5d43]' : v.estado === 'suelto' ? 'bg-[#efe9f7] text-[#4b3f75]' : 'bg-[#efe5d4]')}>{({ error: 'Error', publicado: 'Publicado', guion: 'Preparándose', subido: 'Subido, sin Instagram', listo: 'Listo, sin Instagram', suelto: v.youtube ? 'Solo en YouTube' : 'Solo en Instagram' } as Record<string, string>)[v.estado] || v.estado}</span>
              </div>
            </div>
            {v.x && <a href={v.x} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-[13.5px] font-medium underline decoration-azul/30 underline-offset-4">Ver en X<ExternalLink className="h-3.5 w-3.5" /></a>}
            {v.porque && <p className="mt-2 text-[13.5px] text-[#6b6455]"><Bot className="mr-1.5 inline h-3.5 w-3.5" />La IA lo eligió porque: {v.porque}</p>}
            {v.error && <p className="mt-2 text-[13.5px] text-[#9b3b14]">{v.error}</p>}
            <div className="mt-3 grid gap-2 sm:grid-cols-2">{([['YouTube', v.youtube, 'youtube'], ['Instagram', v.instagram, 'instagram']] as const).filter(([, , k]) => red === 'todas' || red === k).map(([n, r]) => (
              <div key={n} className="flex items-center justify-between gap-3 rounded-[14px] bg-suave px-3.5 py-2.5 text-[14px]">
                <span className="font-semibold">{n}</span>
                {r ? <span className="flex items-center gap-3 tabular-nums"><span title="Visualizaciones"><Play className="mr-1 inline h-3.5 w-3.5" />{num(r.vistas)}</span><span title="Me gusta">♥ {num(r.megusta)}</span><span title="Comentarios">💬 {num(r.comentarios)}</span>{r.url && <a href={r.url} target="_blank" rel="noreferrer" aria-label={`Abrir en ${n}`} className="hover:text-[#c0702f]"><ExternalLink className="h-4 w-4" /></a>}</span> : <span className="text-[#9a9283]">No subido</span>}
              </div>))}</div>
          </li>))}</ul>
      </>}
    </section>
  )
}

// Agente de revisión: modo, pasadas y lanzarlo a mano
type Pasada = { fecha: string | null; modo: string; origen: string; revisadas: number; aprobadas: number; rechazadas: number; dudas: number; propuestas: number; marcadas: number; retiradas: number; detalle: { id: string; decision: string; confianza?: number; motivo: string; aplicado?: boolean }[] }
type EstadoAgente = { modo: 'propone' | 'decide'; pausa: boolean; pasadas: Pasada[]; ultima: Pasada | null }
function AgenteVista() {
  const [d, setD] = useState<EstadoAgente | null>(null), [error, setError] = useState(''), [ocupado, setOcupado] = useState('')
  const llamar = useCallback((datos: object, que = '') => { setError(''); setOcupado(que); return fn<object, EstadoAgente>('panelAgente')(datos).then(r => setD(DEMO && que === 'modo' ? { ...r, ...datos } as EstadoAgente : r)).catch(e => setError(errorTexto(e))).finally(() => setOcupado('')) }, [])
  useEffect(() => { llamar({}) }, [llamar])
  const etiqueta: Record<string, string> = { aprobar: 'Publicar', rechazar: 'Rechazar', dudar: 'Dudas', marcada: 'Para mirar', retirada: 'Retirada' }
  return (
    <section>
      <h1 className="display text-[34px]">Agente de revisión</h1>
      <p className="mt-1 max-w-3xl text-[15px] text-[#6b6455]">Cada día a las 8:30 revisa con IA las facturas pendientes (mirando la foto o el PDF) y repasa lo publicado en las últimas 24 horas buscando textos ofensivos y precios imposibles. Nunca borra nada y te manda un resumen por email.</p>
      {error && <p role="alert" className="mt-6 rounded-[14px] bg-[#E2774A]/10 px-4 py-3 text-[14.5px] text-[#9b3b14]">{error}</p>}
      {!d && !error && <div className="mt-6 h-40 animate-pulse rounded-[22px] bg-white/70" />}
      {d && <>
        <div className="mt-6 grid gap-3 md:grid-cols-2">{([
          ['propone', 'Solo propone', 'Deja su propuesta en cada factura y tú la confirmas en Revisión. Recomendado al principio.'],
          ['decide', 'Decide solo', 'Publica o rechaza lo que tiene claro (90 % o más de seguridad). Lo dudoso, lo nuevo y lo que lleve datos personales sigue esperándote.'],
        ] as const).map(([k, t, x]) => (
          <button key={k} onClick={() => d.modo !== k && llamar({ modo: k }, 'modo')} disabled={!!ocupado} aria-pressed={d.modo === k} className={cn('rounded-[20px] p-5 text-left ring-1 transition disabled:opacity-60', d.modo === k ? 'bg-azul text-white ring-azul' : 'bg-white ring-[#eadfce] hover:ring-azul/40')}>
            <p className="text-[16px] font-semibold">{t}{d.modo === k && ' · activo'}</p><p className={cn('mt-1 text-[14px]', d.modo === k ? 'text-white/70' : 'text-[#6b6455]')}>{x}</p>
          </button>))}</div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={() => llamar({ ejecutar: true }, 'ejecutar')} disabled={!!ocupado} className="pildora h-11 gap-2 bg-melocoton px-5 text-[14.5px] font-semibold text-azul hover:bg-[#f4b98f] disabled:opacity-60"><Play className="h-4 w-4" />{ocupado === 'ejecutar' ? 'Revisando… (puede tardar un par de minutos)' : 'Ejecutar ahora'}</button>
          <button onClick={() => llamar({ pausa: !d.pausa }, 'pausa')} disabled={!!ocupado} className="pildora h-11 px-5 text-[14.5px] ring-1 ring-azul/20 hover:bg-white disabled:opacity-60">{d.pausa ? 'Reanudar el agente' : 'Pausar el agente'}</button>
          {d.pausa && <span className="inline-flex items-center text-[14px] text-[#9b3b14]">En pausa: no se ejecuta por la mañana.</span>}
        </div>
        <h2 className="mt-8 text-[16px] font-semibold">Últimas pasadas</h2>
        {d.pasadas.length === 0 && <p className="mt-3 rounded-[20px] bg-white p-6 text-[14.5px] text-[#6b6455]">Aún no se ha ejecutado. Pulsa «Ejecutar ahora» para probarlo.</p>}
        <ul className="mt-3 space-y-3">{d.pasadas.map((p, i) => (
          <li key={i} className="rounded-[20px] bg-white p-4 ring-1 ring-[#eadfce] sm:p-5">
            <p className="text-[13px] text-[#8a7f6e]">{p.fecha ? new Date(p.fecha).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' }) : ''} · {p.origen === 'manual' ? 'a mano' : 'programada'} · {p.modo === 'decide' ? 'decide solo' : 'solo propone'}</p>
            <p className="mt-1 text-[15px] font-semibold">{p.revisadas} revisadas · {p.aprobadas} publicadas · {p.rechazadas} rechazadas · {p.dudas + p.propuestas} para ti · {p.marcadas} publicadas marcadas{p.retiradas ? ` · ${p.retiradas} retiradas` : ''}</p>
            {p.detalle.length > 0 && <ul className="mt-2 space-y-1 text-[14px]">{p.detalle.map((x, j) => <li key={j}><b>{etiqueta[x.decision] || x.decision}</b>{x.aplicado ? ' ✓' : ''}{x.confianza != null ? <span className="text-[#8a7f6e]"> · {Math.round(x.confianza * 100)} %</span> : null} — {x.motivo}</li>)}</ul>}
          </li>))}</ul>
      </>}
    </section>
  )
}

// Índice mensual: se publica y se envía solo el día 1; aquí se puede generar antes para verlo o mandarlo a mano
function IndicePanel() {
  type E = { suscriptores: number; pendientes: number; id: string | null; titulo: string | null; enviados: number | null }
  const [d, setD] = useState<E | null>(null), [ocupado, setOcupado] = useState(''), [seguro, setSeguro] = useState(false), [error, setError] = useState('')
  const llamar = (datos: object, que = '') => { setOcupado(que); setError(''); fn<object, E>('panelIndice')(datos).then(setD).catch(e => setError(errorTexto(e))).finally(() => { setOcupado(''); setSeguro(false) }) }
  useEffect(() => { llamar({}) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="mt-8 rounded-[22px] bg-white p-5 ring-1 ring-[#eadfce] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-[18px] font-semibold">Índice mensual y boletín</h2><p className="mt-1 text-[14px] text-[#6b6455]">Se publica en /indice y se manda solo el día 1 a las 9:05 con los datos del mes anterior.</p></div>
        <a href="/indice" target="_blank" rel="noreferrer" className="pildora h-10 gap-2 px-4 text-[14px] ring-1 ring-azul/20 hover:bg-suave">Ver el índice<ExternalLink className="h-4 w-4" /></a>
      </div>
      {error && <p role="alert" className="mt-3 rounded-[12px] bg-[#E2774A]/10 px-3 py-2 text-[14px] text-[#9b3b14]">{error}</p>}
      {d && <>
        <p className="mt-4 text-[15px]"><b>{d.suscriptores}</b> suscriptores confirmados · {d.pendientes} sin confirmar</p>
        <p className="mt-1 text-[14px] text-[#6b6455]">{d.id ? <>Último: <b className="text-azul">{d.titulo}</b> ({d.id}){d.enviados != null ? ` · enviado a ${d.enviados}` : ' · sin enviar'}</> : 'Aún no se ha generado ninguno.'}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button disabled={!!ocupado} onClick={() => llamar({ accion: 'generar' }, 'generar')} className="pildora h-11 gap-2 bg-azul px-5 text-[14.5px] text-white hover:bg-noche disabled:opacity-60">{ocupado === 'generar' ? 'Generando… (un minuto)' : 'Generar el de este mes (sin enviar)'}</button>
          <button disabled={!!ocupado} onClick={() => seguro ? llamar({ accion: 'generar', enviar: true }, 'enviar') : setSeguro(true)} className={cn('pildora h-11 gap-2 px-5 text-[14.5px] disabled:opacity-60', seguro ? 'bg-[#E2774A] text-white' : 'ring-1 ring-azul/20 hover:bg-suave')}>{ocupado === 'enviar' ? 'Enviando…' : seguro ? `Sí, enviarlo a ${d.suscriptores}` : 'Generar y enviar a los suscriptores'}</button>
        </div>
      </>}
    </div>
  )
}

// TikTok y Facebook automáticos con Buffer (plan gratis): estado de cada red y de cada vídeo, pausar y reintentar
type EnvioRed = { estado: string; post?: string; error?: string; fecha?: string } | null
type VideoBuffer = { id: string; caption: string; url: string; tiktok: EnvioRed; facebook?: EnvioRed }
type RedBuffer = { conectada: boolean; canal?: string; pausada?: boolean; tipo?: string }
type EstadoBuffer = { conectado: boolean; motivo?: string; canal?: string; pausado?: boolean; ia?: boolean; uso?: number; limite?: number; redes?: { tiktok: RedBuffer; facebook: RedBuffer }; videos?: VideoBuffer[] }
const REDES = [['tiktok', 'TikTok'], ['facebook', 'Facebook']] as const
const ESTADO_ENVIO: Record<string, [string, string]> = { publicado: ['Publicado', 'bg-[#e6f0e8] text-[#2f5d43]'], enviado: ['Publicándose', 'bg-[#fbf0dc] text-[#8a5a12]'], error: ['No se publicó', 'bg-[#E2774A]/10 text-[#9b3b14]'] }
function BufferTarjeta() {
  const [d, setD] = useState<EstadoBuffer | null>(null), [error, setError] = useState(''), [ocupado, setOcupado] = useState('')
  const llamar = (datos: object) => fn<object, EstadoBuffer>('panelBuffer')(datos)
  const cargar = useCallback((accion = 'estado', red = 'tiktok') => { setError(''); setOcupado(accion + red); llamar({ accion, red }).then(setD).catch(e => setError(errorTexto(e))).finally(() => setOcupado('')) }, [])
  useEffect(() => { cargar() }, [cargar])
  const reintentar = async (id: string, red: string) => { setOcupado(id + red); setError(''); try { await llamar({ accion: 'reintentar', id, red }); cargar() } catch (e) { setError(errorTexto(e)); setOcupado('') } }
  // Compatibilidad con funciones aún sin desplegar (solo TikTok)
  const redes = d?.redes ?? { tiktok: { conectada: !!d?.conectado, canal: d?.canal, pausada: d?.pausado }, facebook: { conectada: false } }
  const activas = REDES.filter(([k]) => redes[k].conectada)
  return (
    <div className="mt-6 rounded-[22px] bg-white p-5 ring-1 ring-[#eadfce] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[17px] font-semibold">{!d ? 'Comprobando Buffer…' : d.conectado ? 'Publicación automática con Buffer' : 'Buffer sin conectar'}</p>
          <p className="mt-1 text-[14px] text-[#6b6455]">{d?.conectado ? `Cada vídeo del día sale solo, en público, en ${activas.map(([, n]) => n).join(' y ')}${d.ia && redes.tiktok.conectada ? ' (en TikTok, marcado como contenido hecho con IA)' : ''}.` : 'Con el plan gratis de Buffer, los vídeos se publican solos en TikTok y en la página de Facebook.'}</p>
        </div>
        {d?.conectado && <button onClick={() => cargar('refrescar')} disabled={!!ocupado} className="pildora h-10 gap-2 px-4 text-[14px] ring-1 ring-azul/20 hover:bg-suave disabled:opacity-60"><RefreshCw className={cn('h-4 w-4', ocupado === 'refrescartiktok' && 'animate-spin')} />Actualizar</button>}
      </div>
      {error && <p role="alert" className="mt-4 rounded-[14px] bg-[#E2774A]/10 px-4 py-3 text-[14px] text-[#9b3b14]">{error}</p>}
      {d?.conectado && <ul className="mt-4 divide-y divide-[#f0e8dc] rounded-[16px] bg-suave/60 ring-1 ring-[#f0e8dc]">
        {REDES.map(([k, n]) => { const r = redes[k]; return (
          <li key={k} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
            <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', !r.conectada ? 'bg-[#d8cbb3]' : r.pausada ? 'bg-[#E0A43A]' : 'bg-[#2E8B64]')} />
            <span className="min-w-0 flex-1 text-[14.5px]"><b>{n}</b>{r.canal ? <span className="text-[#6b6455]"> · {r.canal}</span> : null}
              <span className="block text-[13px] text-[#6b6455]">{!r.conectada ? (k === 'facebook' ? 'Sin conectar: en Buffer, añade la página de Facebook y pulsa «Actualizar».' : 'Sin conectar: en Buffer, añade la cuenta de TikTok y pulsa «Actualizar».') : r.pausada ? 'En pausa: los vídeos nuevos no se publican aquí.' : k === 'facebook' ? `Activa: cada vídeo sale como ${r.tipo || 'reel'}, con el enlace a la web.` : 'Activa.'}</span>
            </span>
            {r.conectada && <button onClick={() => cargar(r.pausada ? 'reanudar' : 'pausar', k)} disabled={!!ocupado} className="pildora h-9 px-3.5 text-[13px] ring-1 ring-azul/20 hover:bg-white disabled:opacity-60">{r.pausada ? 'Reanudar' : 'Pausar'}</button>}
          </li>) })}
      </ul>}
      {d?.conectado && d.limite ? <div className="mt-4">
        <div className="flex justify-between text-[12.5px] text-[#6b6455]"><span>Llamadas a Buffer en los últimos 30 días</span><b className="tabular-nums">{d.uso ?? 0} de {d.limite.toLocaleString('es-ES', { useGrouping: 'always' } as Intl.NumberFormatOptions)}</b></div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#f3ece0]"><div className={cn('h-full rounded-full', (d.uso ?? 0) > 600 ? 'bg-[#E0A43A]' : 'bg-[#2E8B64]')} style={{ width: `${Math.min(100, ((d.uso ?? 0) / d.limite) * 100)}%` }} /></div>
        <p className="mt-1 text-[12px] text-[#8a7f6e]">Cada vídeo gasta 1 o 2 por red. Abrir esta pestaña no gasta; «Actualizar» comprueba en Buffer los vídeos en camino y si has conectado otra red.</p>
      </div> : null}
      {d && !d.conectado && <div className="mt-4 rounded-[16px] bg-suave p-4 text-[14px] leading-relaxed">
        {d.motivo && <p className="mb-2 font-medium text-[#9b3b14]">{d.motivo}</p>}
        <ol className="list-decimal space-y-1 pl-5">
          <li>Crea una cuenta gratis en buffer.com y conecta ahí la cuenta de TikTok y la página de Facebook de Precio Pagado.</li>
          <li>En Buffer, Ajustes → API, crea una clave con permisos de publicaciones y de archivos (lectura y escritura).</li>
          <li>En tu ordenador: <code className="rounded bg-white px-1.5 py-0.5 text-[13px]">firebase functions:secrets:set BUFFER_API_KEY</code> y pega la clave allí.</li>
          <li>Despliega las funciones y vuelve aquí.</li>
        </ol>
      </div>}
      {d?.conectado && (d.videos ?? []).length > 0 && <ul className="mt-5 divide-y divide-[#f0e8dc] rounded-[16px] ring-1 ring-[#f0e8dc]">
        {(d.videos ?? []).map(v => (
          <li key={v.id} className="px-4 py-3">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="w-[112px] shrink-0 whitespace-nowrap text-[12.5px] tabular-nums text-[#8a7f6e]">{v.id.slice(8, 10)}/{v.id.slice(5, 7)} · turno {v.id.slice(11)}</span>
              <span className="min-w-0 flex-1 truncate text-[14.5px]">{v.caption.split('\n')[0]}</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {activas.map(([k, n]) => { const x = v[k] ?? null, e = x ? ESTADO_ENVIO[x.estado] : null; return (
                <span key={k} className="flex items-center gap-1.5">
                  <span className={cn('rounded-full px-2.5 py-1 text-[12px] font-semibold', e?.[1] ?? 'bg-[#f3ece0] text-[#6b6455]')} title={x?.error || ''}>{n}: {e?.[0] ?? 'sin enviar'}</span>
                  {(!x || x.estado === 'error') && v.url && <button onClick={() => reintentar(v.id, k)} disabled={!!ocupado} className="pildora h-8 px-3 text-[12.5px] ring-1 ring-azul/20 hover:bg-suave disabled:opacity-60">{ocupado === v.id + k ? 'Enviando…' : x ? 'Reintentar' : 'Enviar'}</button>}
                </span>) })}
            </div>
            {activas.map(([k, n]) => { const x = v[k]; return x?.estado === 'error' && x.error ? <p key={k} className="mt-1.5 text-[12.5px] text-[#9b3b14]">{n}: {x.error}</p> : null })}
          </li>))}
      </ul>}
    </div>
  )
}

// TikTok: conectar la cuenta y publicar cada vídeo con la pantalla que exige TikTok (Content Posting API)
type Creador = { creator_nickname?: string; creator_username?: string; creator_avatar_url?: string; privacy_level_options?: string[]; comment_disabled?: boolean; duet_disabled?: boolean; stitch_disabled?: boolean; max_video_post_duration_sec?: number; error?: string }
type VideoTT = { id: string; url: string; caption: string; serie: string; numero: number | null; creado: string | null; tiktok: { modo: string; publish_id?: string } | null }
type EstadoTT = { conectado: boolean; scope?: string; creador?: Creador; videos?: VideoTT[] }
const PRIVACIDAD: Record<string, string> = { PUBLIC_TO_EVERYONE: 'Todo el mundo', MUTUAL_FOLLOW_FRIENDS: 'Amigos (os seguís mutuamente)', FOLLOWER_OF_CREATOR: 'Seguidores', SELF_ONLY: 'Solo yo' }
function TikTokVista() {
  const [d, setD] = useState<EstadoTT | null>(null), [error, setError] = useState(''), [ocupado, setOcupado] = useState(''), [aviso, setAviso] = useState('')
  const [form, setForm] = useState<VideoTT | null>(null)
  const llamar = (datos: object) => fn<object, EstadoTT & { url?: string; publish_id?: string; modo?: string; estado?: string; motivo?: string }>('panelTikTok')(datos)
  const cargar = useCallback(() => { setError(''); llamar({ accion: 'estado' }).then(setD).catch(e => setError(errorTexto(e))) }, [])
  useEffect(() => {
    cargar()
    const q = new URLSearchParams(location.search).get('tiktok')
    if (q) { setAviso(q === 'ok' ? 'Cuenta de TikTok conectada.' : 'No se pudo conectar TikTok. Inténtalo otra vez.'); history.replaceState(null, '', location.pathname) }
  }, [cargar])
  const conectar = async () => { setOcupado('conectar'); try { const r = await llamar({ accion: 'conectar' }); if (r.url) location.href = r.url } catch (e) { setError(errorTexto(e)); setOcupado('') } }
  const borrador = async (v: VideoTT) => { setOcupado(v.id); setError(''); try { await llamar({ accion: 'borrador', id: v.id }); setAviso('Enviado a TikTok. Abre la app: te llegará una notificación para terminar y publicar el vídeo.'); cargar() } catch (e) { setError(errorTexto(e)) } finally { setOcupado('') } }
  const c = d?.creador
  return (
    <section>
      <div className="flex items-end justify-between gap-4">
        <div><h1 className="display text-[34px]">TikTok y Facebook</h1><p className="mt-1 max-w-2xl text-[15px] text-[#6b6455]">Los vídeos del día se publican solos en TikTok y en la página de Facebook a través de Buffer. Aquí ves cómo ha ido cada uno.</p></div>
      </div>
      <BufferTarjeta />
      <details className="group mt-8">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-[16px] px-1 py-2 text-[15px] font-semibold">
        <span>Publicar a mano con la app propia de TikTok <span className="font-normal text-[#8a7f6e]">(sale en privado mientras TikTok no apruebe la app)</span></span>
        {d?.conectado && <button onClick={e => { e.preventDefault(); cargar() }} className="pildora h-9 gap-2 px-3.5 text-[13px] ring-1 ring-azul/20 hover:bg-white"><RefreshCw className="h-4 w-4" />Actualizar</button>}
      </summary>
      {aviso && <p role="status" className="mt-5 rounded-[14px] bg-[#e6f0e8] px-4 py-3 text-[14.5px] text-[#2f5d43]">{aviso}</p>}
      {error && <p role="alert" className="mt-5 rounded-[14px] bg-[#E2774A]/10 px-4 py-3 text-[14.5px] text-[#9b3b14]">{error}</p>}
      {!d && !error && <div className="mt-6 h-40 animate-pulse rounded-[22px] bg-white/70" />}
      {d && !d.conectado && <div className="mt-6 rounded-[22px] bg-white p-6 ring-1 ring-[#eadfce]">
        <p className="text-[17px] font-semibold">Conecta la cuenta de TikTok de Precio Pagado</p>
        <p className="mt-1 text-[14.5px] text-[#6b6455]">Te llevará a TikTok para dar permiso. Solo se usa para publicar los vídeos que elijas aquí.</p>
        <button onClick={conectar} disabled={ocupado === 'conectar'} className="pildora mt-4 h-12 gap-2 bg-azul px-6 text-[15px] text-white hover:bg-noche disabled:opacity-60"><Music2 className="h-4 w-4" />{ocupado === 'conectar' ? 'Abriendo TikTok…' : 'Conectar TikTok'}</button>
      </div>}
      {d?.conectado && <>
        <div className="mt-6 flex flex-wrap items-center gap-4 rounded-[22px] bg-white p-5 ring-1 ring-[#eadfce]">
          {c?.creator_avatar_url && <img src={c.creator_avatar_url} alt="" className="h-14 w-14 rounded-full object-cover" />}
          <div className="min-w-0 flex-1"><p className="text-[17px] font-semibold">{c?.creator_nickname || 'Cuenta conectada'}</p><p className="text-[14px] text-[#6b6455]">{c?.creator_username ? `@${c.creator_username}` : ''}{c?.error ? ` · ${c.error}` : ''}</p></div>
          <button onClick={async () => { await llamar({ accion: 'desconectar' }); cargar() }} className="pildora h-10 px-4 text-[14px] ring-1 ring-azul/20 hover:bg-suave">Desconectar</button>
        </div>
        <ul className="mt-5 grid gap-4 md:grid-cols-2">{(d.videos ?? []).map(v => (
          <li key={v.id} className="flex gap-4 rounded-[22px] bg-white p-4 ring-1 ring-[#eadfce]">
            <video src={v.url || undefined} className="aspect-[9/16] w-[110px] shrink-0 rounded-[14px] bg-[#131a2e] object-cover" controls muted playsInline preload="metadata" />
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="text-[12.5px] text-[#8a7f6e]">{v.creado ? new Date(v.creado).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' }) : v.id}{v.serie ? ` · ${v.serie}${v.numero ? ` #${v.numero}` : ''}` : ''}</p>
              <p className="mt-1 line-clamp-3 text-[14.5px] font-medium">{v.caption.split('\n')[0]}</p>
              {v.tiktok && <p className="mt-2 text-[13px] font-semibold text-[#2f5d43]">{v.tiktok.modo === 'borrador' ? '✓ Enviado como borrador' : '✓ Publicado en TikTok'}</p>}
              <div className="mt-auto flex flex-wrap gap-2 pt-3">
                <button onClick={() => setForm(v)} className="pildora h-10 gap-2 bg-azul px-4 text-[14px] text-white hover:bg-noche">Publicar en TikTok</button>
                <button onClick={() => borrador(v)} disabled={ocupado === v.id} className="pildora h-10 px-4 text-[14px] ring-1 ring-azul/20 hover:bg-suave disabled:opacity-60">{ocupado === v.id ? 'Enviando…' : 'Enviar como borrador'}</button>
              </div>
            </div>
          </li>))}</ul>
        {(d.videos ?? []).length === 0 && <p className="mt-5 rounded-[20px] bg-white p-6 text-[14.5px] text-[#6b6455]">No hay vídeos de los últimos 7 días.</p>}
      </>}
      </details>
      {form && c && <PublicarTikTok v={form} c={c} cerrar={() => setForm(null)} listo={(m: string) => { setForm(null); setAviso(m); cargar() }} llamar={llamar} />}
    </section>
  )
}

// La pantalla de publicar que pide TikTok: cuenta, título editable, privacidad sin valor por defecto,
// interacciones apagadas de inicio, aviso de contenido comercial y consentimiento antes de enviar nada
function PublicarTikTok({ v, c, cerrar, listo, llamar }: { v: VideoTT; c: Creador; cerrar: () => void; listo: (m: string) => void; llamar: (d: object) => Promise<{ publish_id?: string }> }) {
  const [titulo, setTitulo] = useState(v.caption), [priv, setPriv] = useState(''), [com, setCom] = useState(false), [duo, setDuo] = useState(false), [sti, setSti] = useState(false)
  const [comercial, setComercial] = useState(false), [tuMarca, setTuMarca] = useState(false), [deMarca, setDeMarca] = useState(false), [acepta, setAcepta] = useState(false)
  const [dur, setDur] = useState(0), [enviando, setEnviando] = useState(false), [error, setError] = useState('')
  const opciones = (c.privacy_level_options ?? []).filter(o => !(deMarca && o === 'SELF_ONLY'))
  const largo = !!c.max_video_post_duration_sec && dur > c.max_video_post_duration_sec
  const falta = !priv ? 'Elige quién puede ver el vídeo.' : comercial && !tuMarca && !deMarca ? 'Indica si es tu marca, contenido de marca o ambos.' : !acepta ? 'Acepta la confirmación para publicar.' : largo ? 'El vídeo es más largo de lo que permite tu cuenta.' : ''
  const publicar = async () => {
    if (falta) { setError(falta); return }
    setEnviando(true); setError('')
    try { await llamar({ accion: 'publicar', id: v.id, titulo, privacidad: priv, comentarios: com, duo, stitch: sti, tuMarca, contenidoMarca: deMarca, acepta }); listo('Enviado a TikTok. Puede tardar unos minutos en procesarse y aparecer en tu perfil.') }
    catch (e) { setError(errorTexto(e)) } finally { setEnviando(false) }
  }
  const check = (txt: string, v2: boolean, set: (x: boolean) => void, off?: boolean) => (
    <label className={cn('flex items-center gap-2.5 text-[14.5px]', off && 'opacity-50')}><input type="checkbox" checked={v2} disabled={off} onChange={e => set(e.target.checked)} className="h-5 w-5 accent-[#1F2A48]" />{txt}{off && <span className="text-[12.5px] text-[#8a7f6e]">(desactivado en tu cuenta)</span>}</label>)
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-[#1F2A48]/55 sm:items-center sm:p-6" onClick={cerrar}>
      <div role="dialog" aria-modal="true" aria-label="Publicar en TikTok" onClick={e => e.stopPropagation()} className="max-h-[94svh] w-full max-w-[760px] overflow-y-auto rounded-t-[28px] bg-[#FBF7F0] p-5 text-azul sm:rounded-[28px] sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">{c.creator_avatar_url && <img src={c.creator_avatar_url} alt="" className="h-11 w-11 rounded-full object-cover" />}<div><h2 className="text-[22px] font-semibold leading-tight">Publicar en TikTok</h2><p className="text-[14px] text-[#6b6455]">Se publicará en <b>{c.creator_nickname}</b>{c.creator_username ? ` (@${c.creator_username})` : ''}</p></div></div>
          <button onClick={cerrar} aria-label="Cerrar" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white ring-1 ring-[#eadfce]"><X className="h-5 w-5" /></button>
        </div>
        <div className="mt-5 grid gap-5 sm:grid-cols-[170px_1fr]">
          <video src={v.url || undefined} onLoadedMetadata={e => setDur(e.currentTarget.duration)} className="aspect-[9/16] w-full rounded-[16px] bg-[#131a2e] object-cover" controls muted playsInline />
          <div className="space-y-4">
            <label className="block text-[14px] font-semibold">Título<textarea value={titulo} onChange={e => setTitulo(e.target.value.slice(0, 2200))} rows={4} className="mt-1.5 w-full rounded-[14px] bg-white p-3 text-[14.5px] font-normal ring-1 ring-[#eadfce] outline-none focus:ring-2 focus:ring-azul" /></label>
            <label className="block text-[14px] font-semibold">¿Quién puede verlo?
              <select value={priv} onChange={e => setPriv(e.target.value)} className="mt-1.5 h-11 w-full rounded-[12px] bg-white px-3 text-[14.5px] font-normal ring-1 ring-[#eadfce] outline-none focus:ring-2 focus:ring-azul">
                <option value="" disabled>Elige una opción</option>
                {opciones.map(o => <option key={o} value={o}>{PRIVACIDAD[o] || o}</option>)}
              </select></label>
            <fieldset><legend className="text-[14px] font-semibold">Permitir a los usuarios</legend>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">{check('Comentar', com, setCom, c.comment_disabled)}{check('Dúo', duo, setDuo, c.duet_disabled)}{check('Stitch', sti, setSti, c.stitch_disabled)}</div></fieldset>
            <fieldset className="rounded-[14px] bg-white p-3.5 ring-1 ring-[#eadfce]">
              <label className="flex items-center justify-between gap-3 text-[14.5px] font-semibold">Revelar contenido comercial<input type="checkbox" role="switch" checked={comercial} onChange={e => { setComercial(e.target.checked); if (!e.target.checked) { setTuMarca(false); setDeMarca(false) } }} className="h-5 w-5 accent-[#1F2A48]" /></label>
              <p className="mt-1 text-[13px] text-[#6b6455]">Indica si el vídeo promociona una marca, un producto o un servicio.</p>
              {comercial && <div className="mt-3 space-y-2">
                {check('Tu marca: promocionas tu propio negocio', tuMarca, setTuMarca)}
                {check('Contenido de marca: colaboración pagada con otra marca', deMarca, v2 => { setDeMarca(v2); if (v2 && priv === 'SELF_ONLY') setPriv('') })}
                {(tuMarca || deMarca) && <p className="text-[13px] text-[#6b6455]">Tu vídeo se etiquetará como «{deMarca ? 'Colaboración pagada' : 'Contenido promocional'}».</p>}
              </div>}
            </fieldset>
            <label className="flex items-start gap-2.5 text-[14px]"><input type="checkbox" checked={acepta} onChange={e => setAcepta(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#1F2A48]" />
              <span>Al publicar, aceptas la <a href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en" target="_blank" rel="noreferrer" className="underline">Confirmación de uso de música</a> de TikTok{deMarca && <> y su <a href="https://www.tiktok.com/legal/page/global/bc-policy/en" target="_blank" rel="noreferrer" className="underline">Política de contenido de marca</a></>}.</span></label>
            <p className="text-[12.5px] text-[#8a7f6e]">Después de publicar, puede tardar unos minutos en procesarse y aparecer en tu perfil.</p>
            {error && <p role="alert" className="rounded-[12px] bg-[#E2774A]/10 px-3 py-2 text-[14px] text-[#9b3b14]">{error}</p>}
            <button onClick={publicar} disabled={enviando} className="pildora h-12 w-full gap-2 bg-azul px-6 text-[15px] font-semibold text-white hover:bg-noche disabled:opacity-60">{enviando ? 'Publicando…' : 'Publicar'}</button>
          </div>
        </div>
      </div>
    </div>, document.body)
}
