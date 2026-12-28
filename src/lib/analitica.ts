// Google Analytics 4, solo si la persona acepta las cookies de análisis (LSSI art. 22.2 y guía de cookies de la AEPD).
// Mientras no acepte, no se carga nada de Google Analytics: ni el script ni ninguna petición.
// Las estadísticas propias y anónimas (lib/medir.ts) siguen contando todas las visitas, sin cookies.

// ID de medición de Google Analytics (G-XXXXXXXXXX). Vacío: Analytics apagado y sin aviso de cookies.
export const GA_ID: string = 'G-DCSEEK6VY1'

const CLAVE = 'pp-cookies' // 'si' | 'no': la decisión se guarda en el navegador (es técnica, no necesita permiso)
type Decision = 'si' | 'no' | null

// Solo en preciopagado.es: ni en local ni en las webs de prueba de cada cambio (…web.app)
export const analiticaActiva = () => !!GA_ID && location.protocol === 'https:' && /(^|\.)preciopagado\.es$/.test(location.hostname)
export function decision(): Decision { try { const v = localStorage.getItem(CLAVE); return v === 'si' || v === 'no' ? v : null } catch { return null } }

let cargado = false
declare global { interface Window { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void } }

function cargar() {
  if (cargado || !analiticaActiva()) return
  cargado = true
  window.dataLayer = window.dataLayer || []
  window.gtag = function () { window.dataLayer!.push(arguments) } // eslint-disable-line prefer-rest-params
  window.gtag('js', new Date())
  // Las páginas vistas se mandan a mano en cada cambio de dirección (la web no recarga al navegar)
  window.gtag('config', GA_ID, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false })
  const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`
  document.head.appendChild(s)
  paginaVista()
}

export function paginaVista() {
  if (!cargado || !window.gtag) return
  window.gtag('event', 'page_view', { page_location: location.href.split('#')[0], page_path: location.pathname, page_title: document.title })
}

// Evento con nombre (las mismas acciones que contamos en medir.ts), solo si Analytics está cargado
export function eventoGA(nombre: string, datos: Record<string, string | number | boolean | undefined> = {}) {
  if (cargado && window.gtag) window.gtag('event', nombre, datos)
}

export function decidir(v: 'si' | 'no') {
  try { localStorage.setItem(CLAVE, v) } catch { /* modo privado: no pasa nada */ }
  if (v === 'si') cargar()
  else if (cargado) {
    // Si retira el permiso: se borran las cookies de Analytics y se recarga para que no siga cargado
    for (const c of document.cookie.split(';').map(x => x.split('=')[0].trim()).filter(n => n === '_ga' || n.startsWith('_ga_'))) {
      const dominio = location.hostname.split('.').slice(-2).join('.')
      document.cookie = `${c}=; Max-Age=0; path=/`; document.cookie = `${c}=; Max-Age=0; path=/; domain=.${dominio}`
    }
    location.reload()
  }
  dispatchEvent(new Event('pp-cookies'))
}

// Al abrir la web: si ya aceptó antes, se carga
export function iniciarAnalitica() { if (decision() === 'si') cargar() }
