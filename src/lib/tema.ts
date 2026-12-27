// Tema claro u oscuro de toda la web.
// - La elección se guarda en este navegador (pp-tema: 'claro' | 'oscuro'); sin elección, sigue al sistema.
// - El HTML ya trae un script que pone la clase .dark antes de pintar, para que no haya destellos.
// - Al cambiar, la nueva paleta se abre en un círculo desde el botón pulsado (View Transitions).
import { useSyncExternalStore } from 'react'

export type Tema = 'claro' | 'oscuro'
export type Preferencia = Tema | 'auto'
const CLAVE = 'pp-tema'
const EVENTO = 'pp-tema'
const FONDO = { claro: '#F4EBDD', oscuro: '#10141F' }

// El tema oscuro se genera con @scope: en navegadores sin él, la web se queda en claro
export const temaDisponible = () => typeof window !== 'undefined' && 'CSSScopeRule' in window && !/^\/(insertar|boletin)/.test(location.pathname)

const sistema = (): Tema => (typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro')

export function preferencia(): Preferencia {
  try { const v = localStorage.getItem(CLAVE); return v === 'claro' || v === 'oscuro' ? v : 'auto' } catch { return 'auto' }
}

export const temaActual = (): Tema => (typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'oscuro' : 'claro')

function pintar(t: Tema) {
  const d = document.documentElement
  d.classList.toggle('dark', t === 'oscuro')
  d.style.colorScheme = t === 'oscuro' ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', FONDO[t])
  dispatchEvent(new Event(EVENTO))
}

// Cambia el tema con la animación: un círculo que crece desde (x, y) hasta cubrir la pantalla
export function ponerTema(p: Preferencia, desde?: { x: number; y: number }) {
  try { if (p === 'auto') localStorage.removeItem(CLAVE); else localStorage.setItem(CLAVE, p) } catch { /* modo privado */ }
  const t: Tema = !temaDisponible() ? 'claro' : p === 'auto' ? sistema() : p
  dispatchEvent(new Event(EVENTO + '-pref'))
  if (t === temaActual()) return
  const d = document.documentElement
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
  const vt = (document as Document & { startViewTransition?: (f: () => void) => { ready: Promise<void>; finished: Promise<void> } }).startViewTransition
  if (quieto || !vt) {
    // Sin View Transitions: los colores se funden en medio segundo
    if (!quieto) { d.classList.add('tema-fundido'); setTimeout(() => d.classList.remove('tema-fundido'), 650) }
    pintar(t); return
  }
  const x = desde?.x ?? innerWidth - 40, y = desde?.y ?? 32
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  d.dataset.temaHacia = t
  const transicion = vt.call(document, () => pintar(t))
  transicion.ready.then(() => {
    d.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 820, easing: 'cubic-bezier(.76,0,.24,1)', pseudoElement: '::view-transition-new(root)' },
    )
    d.animate(
      { transform: ['scale(1)', 'scale(.97)'], filter: ['blur(0) brightness(1)', `blur(3px) brightness(${t === 'oscuro' ? 0.6 : 1.15})`] },
      { duration: 820, easing: 'cubic-bezier(.76,0,.24,1)', pseudoElement: '::view-transition-old(root)' },
    )
  }).catch(() => {})
  transicion.finished.finally(() => { delete d.dataset.temaHacia })
}

export const alternarTema = (desde?: { x: number; y: number }) => ponerTema(temaActual() === 'oscuro' ? 'claro' : 'oscuro', desde)

// Al imprimir, siempre en claro
let iniciado = false
export function iniciarTema() {
  if (iniciado || typeof window === 'undefined') return
  iniciado = true
  if (!temaDisponible()) { if (temaActual() === 'oscuro') pintar('claro'); return }
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (preferencia() === 'auto') pintar(sistema()) })
  let antes: Tema = 'claro'
  addEventListener('beforeprint', () => { antes = temaActual(); if (antes === 'oscuro') pintar('claro') })
  addEventListener('afterprint', () => { if (antes === 'oscuro') pintar('oscuro') })
  // Si otra pestaña cambia el tema
  addEventListener('storage', e => { if (e.key === CLAVE) { const p = preferencia(); pintar(p === 'auto' ? sistema() : p) } })
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', FONDO[temaActual()])
}

const suscribir = (f: () => void) => { addEventListener(EVENTO, f); return () => removeEventListener(EVENTO, f) }
export const useTema = (): Tema => useSyncExternalStore(suscribir, temaActual, () => 'claro')
const suscribirPref = (f: () => void) => { addEventListener(EVENTO + '-pref', f); addEventListener('storage', f); return () => { removeEventListener(EVENTO + '-pref', f); removeEventListener('storage', f) } }
export const usePreferenciaTema = (): Preferencia => useSyncExternalStore(suscribirPref, preferencia, () => 'auto')

// Versión oscura de un color escrito a mano (mapas, gráficos, estilos en línea).
// Es la misma cuenta que hace scripts/oscuro.py con las clases de Tailwind.
type Rol = 'fondo' | 'texto' | 'borde'
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const gam = (c: number) => { c = Math.min(Math.max(c, 0), 1); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055 }
function aOklch(r: number, g: number, b: number): [number, number, number] {
  r = lin(r / 255); g = lin(g / 255); b = lin(b / 255)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360]
}
function crudo(L: number, C: number, H: number) {
  const A = C * Math.cos((H * Math.PI) / 180), B = C * Math.sin((H * Math.PI) / 180)
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
}
function deOklch(L: number, C: number, H: number) {
  L = Math.min(Math.max(L, 0), 1)
  for (let i = 0; i < 30; i++) { if (crudo(L, C, H).every(v => v >= -0.0005 && v <= 1.0005)) break; C *= 0.9 }
  return '#' + crudo(L, C, H).map(v => Math.round(gam(v) * 255).toString(16).padStart(2, '0')).join('')
}
const TONO_NOCHE = aOklch(31, 42, 72)[2]
function texto([L, C, H]: number[], hex: string) {
  if (L >= 0.86) return hex
  if (C < 0.075) return deOklch(Math.min(Math.max(0.935 - 0.8 * (L - 0.29), 0.56), 0.955), C > 0.04 ? Math.min(C, 0.022) : Math.min(C * 0.6, 0.016), C < 0.04 ? TONO_NOCHE : H)
  return deOklch(L < 0.8 ? 0.8 + Math.max(0, 0.6 - L) * 0.12 : L, C, H)
}
function fondo([L, C, H]: number[]) {
  if (L >= 0.86) return C < 0.04 ? deOklch(0.212 + (1 - L) * 0.55, 0.024 + (1 - L) * 0.05, TONO_NOCHE) : deOklch(0.27 + (1 - L) * 0.5, Math.min(C * 0.7, 0.055), H)
  if (L <= 0.38) return L >= 0.27 ? deOklch(L + 0.115, Math.min(C * 1.3, 0.12), H) : deOklch(0.155 + (L - 0.2) * 0.3, Math.min(C * 0.75, 0.035), H)
  if (C < 0.04) return deOklch(0.34 + (0.86 - L) * 0.25, 0.02, TONO_NOCHE)
  return deOklch(L - 0.02, C * 0.96, H)
}
function borde(o: number[], hex: string) {
  const [L, C, H] = o
  if (L >= 0.8) return C < 0.05 ? deOklch(0.29 + (1 - L) * 0.35, 0.025, TONO_NOCHE) : deOklch(0.36 + (1 - L) * 0.4, Math.min(C * 0.8, 0.07), H)
  return texto(o, hex)
}
const cache = new Map<string, string>()
export function enOscuro(hex: string, rol: Rol = 'fondo'): string {
  const k = rol + hex, ya = cache.get(k); if (ya) return ya
  let h = hex.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join('')
  if (!/^[0-9a-f]{6}$/i.test(h)) return hex
  const o = aOklch(parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16))
  const r = rol === 'texto' ? texto(o, hex) : rol === 'borde' ? borde(o, hex) : fondo(o)
  cache.set(k, r); return r
}
// Atajo para componentes: c('#1F2A48', 'texto') devuelve el color que toca según el tema
export function useColor() {
  const t = useTema()
  return (hex: string, rol: Rol = 'fondo') => (t === 'oscuro' ? enOscuro(hex, rol) : hex)
}

// Colores de las fuentes de un precio (puntos y etiquetas): el azul de la marca se aclara en oscuro
export const colorGrupo = (c: string, t: Tema) => (t === 'oscuro' && c.toUpperCase() === '#1F2A48' ? '#9FB2EA' : c)
