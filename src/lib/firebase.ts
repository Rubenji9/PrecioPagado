import { initializeApp, getApps, type FirebaseApp } from 'firebase/app'
import { getFirestore, doc, collection, setDoc, serverTimestamp, getDocs, getDoc, query, limit } from 'firebase/firestore/lite'
import { getStorage, ref as refFichero, uploadBytes } from 'firebase/storage'
import { getFunctions, httpsCallable } from 'firebase/functions'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'

// Configuración pública de la app web (no es secreta: la seguridad la ponen las reglas).
const CONFIG = {
  apiKey: 'AIzaSyBU0ud330cOIyvPI_y7iEpMpqDOHmEeynY',
  authDomain: 'preciopagado-bc090.firebaseapp.com',
  projectId: 'preciopagado-bc090',
  storageBucket: 'preciopagado-bc090.firebasestorage.app',
  messagingSenderId: '557633244019',
  appId: '1:557633244019:web:ea5e7d5bf8602737489306',
}

export const firebaseActivo = Boolean(CONFIG.apiKey && CONFIG.projectId)
// App Check: demuestra que las llamadas vienen de nuestra web y no de un programa. Solo en la web publicada
// (en la vista previa o en localhost no hay dominio registrado). La clave del sitio es pública.
const APP_CHECK = '6LdYzkYuAAAAAPbMNMcgPOtMIVq9g9lU-5JmbI7d'
const enWebPublicada = () => location.protocol === 'https:' && /(^|\.)(preciopagado-bc090\.(web\.app|firebaseapp\.com)|preciopagado\.es)$/.test(location.hostname)
// App Check solo se activa si el script de reCAPTCHA carga de verdad. Si un bloqueador de anuncios o la red lo
// impiden, Firebase se quedaría esperando el token para siempre y la web dejaría de leer facturas o buscar:
// en ese caso se sigue sin App Check (mientras no se obligue en la consola, todo funciona igual).
function prepararAppCheck(a: FirebaseApp) {
  const activar = () => { try { initializeAppCheck(a, { provider: new ReCaptchaEnterpriseProvider(APP_CHECK), isTokenAutoRefreshEnabled: true }) } catch { /* sin App Check */ } }
  const w = window as unknown as { grecaptcha?: { enterprise?: unknown } }
  if (w.grecaptcha?.enterprise) { activar(); return }
  const sc = document.createElement('script')
  sc.src = `https://www.google.com/recaptcha/enterprise.js?render=${APP_CHECK}`
  sc.async = true
  sc.onload = activar
  document.head.appendChild(sc)
}
const app = (): FirebaseApp => {
  const existente = getApps()[0]
  if (existente) return existente
  const a = initializeApp(CONFIG)
  if (enWebPublicada()) prepararAppCheck(a)
  return a
}
export const appFirebase = app

export type Linea = { concepto: string; importe: number; tipo: 'pieza' | 'mano_obra' | 'otro' }

// Cada trabajo de la factura se guarda por separado y se publicará como un precio independiente
export type TrabajoEnvio = { clave: string; subtipo: string; nombre: string; unidades: number | null; lineas: Linea[]; precio: number }

export type Envio = {
  sector: string
  sectorLibre?: string // solo si sector es "otro": de qué es la factura (aún no tenemos ese sector)
  trabajos: TrabajoEnvio[]
  comunes: { concepto: string; importe: number }[] // gastos generales repartidos entre trabajos
  detalle: string // coche o detalle general
  zona: string // municipio
  provincia: string // código INE de la provincia
  tipoTaller: string
  negocio: string
  total: number
  mes: number // 1-12
  anio: number
  ticket: string
  ia: boolean // si se usó la lectura automática
  revision?: { pedida: boolean; comentario: string } // la persona pide que lo revisemos a mano
}

// Lo que devuelve la lectura automática (ver functions/index.js)
export type Zona = { tipo: 'linea' | 'total' | 'fecha'; caja: [number, number, number, number] }
export type Lectura = {
  zonas?: Zona[]
  es_valido: boolean
  tipo_documento: 'factura' | 'presupuesto' | 'ticket' | 'estado_comisiones' | 'otro'
  sector: string
  sector_libre?: string
  detalle?: string
  ciudad?: string
  provincia?: string
  tipo_negocio?: string
  negocio?: string
  fecha?: string
  base?: number
  iva?: number
  total: number
  trabajos: { clave: string; subtipo?: string; nombre: string; unidades?: number; lineas: { concepto: string; cantidad?: number; importe: number; tipo: Linea['tipo'] }[] }[]
  comunes?: { concepto: string; importe: number }[]
  dudas: string[]
  seguro?: { tipo: string; prima_nueva: number | null; prima_anterior: number | null; vencimiento: string | null } | null // carta de renovación o recibo de seguro
  banco?: LecturaBanco // si era el documento de comisiones de un banco (el archivo ya se ha borrado)
}

const TIPOS = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
export const MAX_MB = 10

export function validarFichero(f: File): string {
  if (!TIPOS.includes(f.type)) return 'Sube un PDF o una foto en JPG, PNG o WEBP.'
  if (f.size > MAX_MB * 1024 * 1024) return `El archivo pesa más de ${MAX_MB} MB.`
  return ''
}

// Crea el identificador del envío y sube la factura. Devuelve id y ruta en Storage.
// Las fotos se ponen derechas (los móviles a veces las guardan giradas con una etiqueta EXIF) y se vuelven a guardar
// sin metadatos (fuera la ubicación GPS y el modelo del móvil). Así la IA ve lo mismo que la persona.
async function enderezar(f: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(f.type) || typeof createImageBitmap !== 'function') return f
  try {
    const bm = await createImageBitmap(f, { imageOrientation: 'from-image' })
    const k = Math.min(1, 2200 / Math.max(bm.width, bm.height))
    const c = document.createElement('canvas'); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k)
    c.getContext('2d')!.drawImage(bm, 0, 0, c.width, c.height); bm.close?.()
    const b = await new Promise<Blob | null>(ok => c.toBlob(ok, 'image/jpeg', 0.88))
    return b && b.size > 0 ? new File([b], f.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : f
  } catch { return f }
}

export async function subirFactura(original: File): Promise<{ id: string; ruta: string; fichero: File }> {
  const fichero = await enderezar(original)
  const id = doc(collection(getFirestore(app()), 'envios')).id
  // La extensión sale del tipo real del archivo (las reglas de Storage solo aceptan estas cuatro)
  const ext = ({ 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as Record<string, string>)[fichero.type] ?? 'bin'
  const ruta = `facturas/${id}/factura.${ext}`
  await uploadBytes(refFichero(getStorage(app()), ruta), fichero, { contentType: fichero.type })
  return { id, ruta, fichero }
}

// Pide a la función que lea la factura ya subida.
export async function leerFactura(id: string): Promise<Lectura> {
  const leer = httpsCallable<{ id: string }, Lectura>(getFunctions(app(), 'europe-west1'), 'leerFactura', { timeout: 70000 })
  return (await leer({ id })).data
}

// Impacto de una factura enviada: estado, trabajos y cuánta gente ha comprobado esos trabajos desde entonces
export type Impacto = { estado: string; sector: string; provincia: string; mes: number | null; anio: number | null; subida: string; consultas: number
  trabajos: { nombre: string; clave: string; precio: number | null; publicado: boolean; consultas: number }[] }
export async function verImpacto(id: string): Promise<Impacto> {
  return (await httpsCallable<{ id: string }, Impacto>(getFunctions(app(), 'europe-west1'), 'impacto')({ id })).data
}
// Seguir una factura con el email (sin cuenta): aviso al publicarse y enlace para volver desde cualquier móvil
export async function seguirFactura(id: string, email: string): Promise<void> {
  await httpsCallable<{ id: string; email: string }, { ok: boolean }>(getFunctions(app(), 'europe-west1'), 'seguirFactura')({ id, email: email.trim() })
}
// Pide un email con los enlaces a todas las facturas seguidas con ese email (responde igual haya o no)
export async function pedirMisFacturas(email: string): Promise<void> {
  await httpsCallable<{ email: string }, { ok: boolean }>(getFunctions(app(), 'europe-west1'), 'misFacturas')({ email: email.trim() })
}
// Las facturas que has enviado desde este navegador (solo para poder volver a su página)
export type MiEnvio = { id: string; t: number; n: number; nombre: string }
export function misEnvios(): MiEnvio[] { try { return JSON.parse(localStorage.getItem('pp-mis') || '[]') } catch { return [] } }
export function recordarEnvio(e: MiEnvio) { try { localStorage.setItem('pp-mis', JSON.stringify([e, ...misEnvios().filter(x => x.id !== e.id)].slice(0, 20))) } catch { /* sin almacenamiento */ } }

// Guarda el envío con estado "pendiente". Si ya se subió la factura, reutiliza su id y ruta.
export async function guardarEnvio(datos: Envio, subida: { id: string; ruta: string } | null, fichero: File | null): Promise<string> {
  let s = subida
  if (!s && fichero) s = await subirFactura(fichero)
  const id = s?.id ?? doc(collection(getFirestore(app()), 'envios')).id
  await setDoc(doc(getFirestore(app()), 'envios', id), {
    ...datos,
    fichero: s?.ruta ?? '',
    estado: 'pendiente',
    creado: serverTimestamp(),
  })
  return id
}

// Precio publicado (colección pública "precios", la escribe solo el servidor)
export type Publicado = {
  sector: string; clave: string; subtipo: string; nombre: string; precio: number; unidades: number | null
  lineas: Linea[]; detalle: string; zona: string; zonaId?: string; provincia?: string; ccaa?: string; tipoTaller: string; mes: number; anio: number; deFactura: number; envio: string; origen?: string
}
// Todos los precios publicados vienen en el resumen (resumen/t0, t1…): una o dos lecturas por visita.
type Compacto = { id: string; s: string; k: string; st: string; no: string; p: number; u: number | null; li: string[]; de: string; z: string; zi?: string; pr: string; tt: string; m: number; a: number; f: number; o?: string }
export async function leerPublicados(): Promise<(Publicado & { id: string })[]> {
  const r = await getDocs(collection(getFirestore(app()), 'resumen'))
  // Mientras el servidor no haya creado el resumen (antes de la primera limpieza), se leen los precios sueltos
  if (!r.docs.some(d => d.id === 'meta')) {
    const p = await getDocs(query(collection(getFirestore(app()), 'precios'), limit(2000)))
    return p.docs.map(d => ({ id: d.id, ...(d.data() as Publicado) }))
  }
  const items = r.docs.filter(d => d.id.startsWith('t')).flatMap(d => (d.data().items ?? []) as Compacto[])
  return items.map(x => ({
    id: x.id, sector: x.s, clave: x.k, subtipo: x.st, nombre: x.no, precio: x.p, unidades: x.u,
    lineas: (x.li ?? []).map(c => ({ concepto: c, importe: 0, tipo: 'otro' as const })),
    detalle: x.de, zona: x.z, zonaId: x.zi || '', provincia: x.pr, tipoTaller: x.tt, mes: x.m, anio: x.a, deFactura: x.f, envio: x.id.split('_')[0], origen: x.o || '',
  }))
}

// Zonas aproximadas de un sector (las calcula el servidor: cada una junta al menos 3 negocios)
export async function leerZonas(sector: string): Promise<unknown[] | null> {
  const d = await getDoc(doc(getFirestore(app()), 'zonas', sector))
  return d.exists() ? ((d.data().zonas ?? []) as unknown[]) : null
}

// Alerta de precio: "avísame si alguien paga menos de X € por este trabajo (en mi provincia o en toda España)"
export async function guardarAlerta(a: { email: string; sector: string; k: string; nombre: string; umbral: number; prov: string }): Promise<void> {
  await setDoc(doc(collection(getFirestore(app()), 'alertas')), {
    email: a.email.trim().toLowerCase().slice(0, 120), sector: a.sector.slice(0, 40), k: a.k.slice(0, 40), nombre: a.nombre.slice(0, 80),
    umbral: Math.round(a.umbral * 100) / 100, prov: a.prov.slice(0, 2), activa: true, acepta: true, creado: serverTimestamp(),
  })
}
// Dar de baja un aviso o una alerta desde el enlace del email
export async function darDeBaja(id: string): Promise<void> {
  await httpsCallable<{ id: string }, { ok: boolean }>(getFunctions(app(), 'europe-west1'), 'darDeBaja')({ id })
}

// "Avísame cuando haya precios": solo el email y qué trabajo le interesa
export const emailValido = (e: string) => /^[^\s@]{1,64}@[^\s@]{1,80}\.[a-z]{2,24}$/i.test(e.trim())
export async function guardarAviso(email: string, sector: string, k: string, nombre: string): Promise<void> {
  await setDoc(doc(collection(getFirestore(app()), 'avisos')), {
    email: email.trim().toLowerCase().slice(0, 120), sector: sector.slice(0, 40), k: k.slice(0, 40), nombre: nombre.slice(0, 80), acepta: true, creado: serverTimestamp(),
  })
}

// "Recuérdame subir la factura": un único email pasados 7, 14 o 30 días (lo envía y lo borra el servidor)
export async function guardarRecordatorio(email: string, sector: string, k: string, nombre: string, dias: number): Promise<void> {
  await setDoc(doc(collection(getFirestore(app()), 'recordatorios')), {
    email: email.trim().toLowerCase().slice(0, 120), sector: sector.slice(0, 40), k: k.slice(0, 40), nombre: nombre.slice(0, 80), dias, acepta: true, creado: serverTimestamp(),
  })
}

// "Avísame antes de que renueve el seguro": un único email unas semanas antes del mes indicado (lo envía y lo borra el servidor)
export async function guardarRenovacion(email: string, tipo: string, mes: string): Promise<void> {
  await setDoc(doc(collection(getFirestore(app()), 'renovaciones')), { email: email.trim().toLowerCase().slice(0, 120), tipo: tipo.slice(0, 20), mes, acepta: true, creado: serverTimestamp() })
}

// "Avísame antes de que acabe la garantía / de la ITV": un único email un mes antes de la fecha (lo envía y lo borra el servidor)
export async function guardarFecha(email: string, tipo: 'garantia' | 'itv', fecha: string, que: string): Promise<void> {
  await setDoc(doc(collection(getFirestore(app()), 'fechas')), { email: email.trim().toLowerCase().slice(0, 120), tipo, fecha, que: que.trim().slice(0, 60), acepta: true, creado: serverTimestamp() })
}

// Buscador: cuando no está claro qué trabajo busca alguien, se lo preguntamos a la IA (solo en la web publicada)
export type Entendido = { sector: string; k: string; que: string; sectorNuevo: string; intencion?: 'precio' | 'asesor_seguros' | 'banco' }
export const iaBuscador = () => firebaseActivo && location.protocol === 'https:' && !/claude|usercontent|localhost/.test(location.hostname)
// Tus seguros: la IA convierte lo que cuenta la persona en un perfil y en los seguros que ya paga. No guardamos el texto.
type Leido = { perfil: Partial<import('./planSeguros').Perfil>; contratados: { k: string; prima: number | null; donde: string }[] }
export async function entenderPerfil(texto: string): Promise<Leido | null> {
  if (!iaBuscador()) return null
  try { return (await httpsCallable<{ texto: string }, Leido>(getFunctions(app(), 'europe-west1'), 'entenderPerfil', { timeout: 20000 })({ texto })).data } catch { return null }
}
// Reclamar: la IA entiende el caso y pregunta lo que falta. Se manda la conversación; no se guarda.
export type Reclamo = { n: string; m: string; sector: string; trabajo: string; que: string; cobrado: number | null; presupuesto: number | null; fecha: string | null; pregunta: string; opciones: string[]; explica: string; listo: boolean }
export async function entenderReclamacion(mensajes: { de: 'tu' | 'pp'; t: string }[], caso?: { n?: string; m?: string }): Promise<Reclamo | null> {
  if (!iaBuscador()) return null
  try { return (await httpsCallable<{ mensajes: typeof mensajes; caso?: typeof caso }, Reclamo>(getFunctions(app(), 'europe-west1'), 'entenderReclamacion', { timeout: 25000 })({ mensajes, caso })).data } catch { return null }
}
// Recibo o póliza: el archivo va directo a la función, se lee y se olvida (no se guarda en ningún sitio)
export type LecturaRecibo = { es_seguro: boolean; k: string; compania: string; donde: string; prima: number | null; modalidad: string; capital: number | null; personas: number | null; renovacion: string | null; coberturas: string[]; firma: string }
export async function leerRecibo(f: File): Promise<LecturaRecibo> {
  if (!iaBuscador()) throw new Error('La lectura automática funciona en la web publicada. Aquí, apúntalo a mano.')
  if (!/^(application\/pdf|image\/(jpeg|png|webp))$/.test(f.type)) throw new Error('Sube un PDF o una foto (JPG, PNG o WEBP).')
  if (f.size > MAX_MB_BANCO * 1024 * 1024) throw new Error(`El archivo pesa más de ${MAX_MB_BANCO} MB.`)
  const datos = await new Promise<string>((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => mal(new Error('No he podido abrir el archivo')); r.readAsDataURL(f) })
  try { return (await httpsCallable<{ datos: string; tipo: string }, LecturaRecibo>(getFunctions(app(), 'europe-west1'), 'leerRecibo', { timeout: 70000 })({ datos, tipo: f.type })).data }
  catch (e) { const m = (e as { message?: string })?.message || ''; throw new Error(/límite/i.test(m) ? 'Hoy hemos llegado al límite de lecturas automáticas. Apúntalo a mano o prueba mañana.' : /demasiad/i.test(m) ? 'Has subido muchos documentos seguidos. Prueba dentro de un rato.' : 'No he podido leerlo. Prueba con una foto más nítida o apúntalo a mano.') }
}
// Lo que paga la persona, si decide aportarlo (anónimo): se guarda estructurado y suma a las estadísticas públicas
export async function aportarSeguros(datos: { perfil: unknown; provincia: string; items: unknown[] }): Promise<{ guardados: number; publicados: number }> {
  if (!iaBuscador()) throw new Error('Se puede aportar desde la web publicada.')
  try { return (await httpsCallable<typeof datos, { guardados: number; publicados: number }>(getFunctions(app(), 'europe-west1'), 'aportarSeguros', { timeout: 30000 })(datos)).data }
  catch (e) { throw new Error(/demasiad/i.test((e as { message?: string })?.message || '') ? 'Has aportado muchas veces seguidas. Prueba dentro de un rato.' : 'No hemos podido guardarlo. Prueba otra vez en un rato.') }
}
// Estadísticas públicas de lo que paga la gente (solo grupos de 3 o más)
export type Resumen = { n: number; p25: number; med: number; p75: number }
export type EstadSeguros = { total: number; tipos: Record<string, Resumen & { verificados: number; porPersona: boolean; companias?: Record<string, Resumen>; banco?: Resumen; resto?: Resumen; modalidades?: Record<string, Resumen>; vida100k?: Record<string, Resumen> }> }
export async function leerEstadSeguros(): Promise<EstadSeguros | null> {
  if (!firebaseActivo || location.protocol !== 'https:') return null
  try { const d = await getDoc(doc(getFirestore(app()), 'estadisticas', 'seguros')); return d.exists() ? d.data() as EstadSeguros : null } catch { return null }
}
// Consejo: la IA explica el plan con la guía de seguros como único apoyo. Solo viajan valores cerrados y números.
export type Consejo = { resumen: string; notas: { k: string; texto: string }[]; respuesta: string; fuentes: string[] }
export async function consejoSeguros(datos: { perfil: unknown; items: unknown[]; pagas: number; razonable: number[]; ahorro: number[]; pregunta?: string }): Promise<Consejo | null> {
  if (!iaBuscador()) return null
  try { return (await httpsCallable<typeof datos, Consejo>(getFunctions(app(), 'europe-west1'), 'consejoSeguros', { timeout: 45000 })(datos)).data } catch { return null }
}

// "¿Cuánto te cobra tu banco?": la IA lee el Estado de comisiones y devuelve solo las comisiones (nunca IBAN ni nombre).
// El archivo va directo a la función y no se guarda en ningún sitio.
export type LecturaBanco = { es_estado: boolean; banco: string; cuenta: string; anio: number | null; comisiones: { concepto: string; tipo: string; veces: number | null; total: number }[]; interes_descubierto: number }
export const MAX_MB_BANCO = 6
export async function leerComisiones(f: File): Promise<LecturaBanco> {
  if (!iaBuscador()) throw new Error('La lectura automática funciona en la web publicada. Aquí, apunta las comisiones a mano o prueba el ejemplo.')
  if (!/^(application\/pdf|image\/(jpeg|png|webp))$/.test(f.type)) throw new Error('Sube un PDF o una foto (JPG, PNG o WEBP).')
  if (f.size > MAX_MB_BANCO * 1024 * 1024) throw new Error(`El archivo pesa más de ${MAX_MB_BANCO} MB. Prueba con el PDF que descargas de la banca online.`)
  const datos = await new Promise<string>((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => mal(new Error('No he podido abrir el archivo')); r.readAsDataURL(f) })
  try {
    return (await httpsCallable<{ datos: string; tipo: string }, LecturaBanco>(getFunctions(app(), 'europe-west1'), 'leerComisiones', { timeout: 70000 })({ datos, tipo: f.type })).data
  } catch (e) {
    const m = (e as { message?: string })?.message || ''
    if (/límite de lecturas/i.test(m)) throw new Error('Hoy hemos llegado al límite de lecturas automáticas. Apunta las comisiones a mano o prueba mañana.')
    throw new Error(/demasiad/i.test(m) ? 'Has leído muchos documentos seguidos. Prueba dentro de un rato.' : 'No he podido leer el documento. Prueba con otra foto más nítida o apúntalo a mano.')
  }
}

export async function entenderBusqueda(q: string): Promise<Entendido | null> {
  try { return (await httpsCallable<{ q: string }, Entendido>(getFunctions(app(), 'europe-west1'), 'entenderBusqueda', { timeout: 9000 })({ q })).data } catch { return null }
}

// «Lo que viene»: votos a las ideas (sin cuenta: un voto por persona e idea) y sugerencias
export async function leerVotos(): Promise<Record<string, number>> {
  const r = await getDocs(collection(getFirestore(app()), 'ideas'))
  return Object.fromEntries(r.docs.map(d => [d.id, Number(d.data().n) || 0]))
}
export async function votarIdea(idea: string, quitar = false): Promise<number> {
  const r = await httpsCallable<{ idea: string; quitar: boolean }, { n: number }>(getFunctions(app(), 'europe-west1'), 'votarIdea')({ idea, quitar })
  return r.data.n
}
export async function sugerirIdea(texto: string): Promise<void> {
  await httpsCallable(getFunctions(app(), 'europe-west1'), 'sugerirIdea')({ texto })
}

// ---------- Índice Precio Pagado mensual y boletín ----------
export type FilaCesta = { c: string; nombre: string; sector: string; med: number; p25: number; p75: number; n: number; variacion: number | null }
export type Indice = {
  id: string; anio: number; mes: number; etiqueta: string; titulo: string; entradilla: string; destacados: { titulo: string; texto: string }[]
  totales: { precios: number; trabajos: number; facturas: number; nuevos: number; consultas: number }
  cesta: FilaCesta[]
  buscados: { c: string; nombre: string; sector: string; consultas: number; med: number; p25: number; p75: number }[]
  extremo: { c: string; nombre: string; sector: string; min: number; max: number; med: number; n: number; veces: number } | null
  precioMes: { c: string; nombre: string; sector: string; precio: number; med: number; p25: number; p75: number; provincia: string; tono: 'barato' | 'normal' | 'caro' } | null
}
export async function leerIndices(): Promise<Indice[]> {
  const r = await getDocs(collection(getFirestore(app()), 'indices'))
  return r.docs.map(d => d.data() as Indice & { publicado?: boolean }).filter(x => x.publicado !== false).sort((a, b) => b.id.localeCompare(a.id))
}
export async function suscribirBoletin(email: string): Promise<{ ok: boolean; ya?: boolean }> {
  return (await httpsCallable<{ email: string }, { ok: boolean; ya?: boolean }>(getFunctions(app(), 'europe-west1'), 'suscribirBoletin')({ email: email.trim() })).data
}
export async function gestionarBoletin(clave: string, accion: 'confirmar' | 'baja'): Promise<string> {
  return (await httpsCallable<{ clave: string; accion: string }, { estado: string }>(getFunctions(app(), 'europe-west1'), 'gestionarBoletin')({ clave, accion })).data.estado
}
