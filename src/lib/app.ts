// Precio Pagado como app del móvil: se puede instalar y aparece en el menú "Compartir" de Android
// (WhatsApp, Galería, Archivos…). El service worker (public/sw.js) recibe el archivo y abre /?compartido=1.
import { useSyncExternalStore } from 'react'
import { conRutas } from './ruta'

type Aviso = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let aviso: Aviso | null = null
const oyentes = new Set<() => void>()
const avisar = () => oyentes.forEach(f => f())

if (typeof window !== 'undefined' && conRutas && 'serviceWorker' in navigator) {
  addEventListener('load', () => { const sw = '/sw' + '.js'; navigator.serviceWorker.register(sw).catch(() => {}) })
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); aviso = e as Aviso; avisar() })
  addEventListener('appinstalled', () => { aviso = null; avisar() })
}

// ¿Se puede ofrecer "Instalar la app"? (solo navegadores que lo permiten y si aún no está instalada)
export function useInstalable() {
  return useSyncExternalStore(f => { oyentes.add(f); return () => { oyentes.delete(f) } }, () => !!aviso, () => false)
}
export async function instalar() {
  if (!aviso) return false
  await aviso.prompt()
  const r = await aviso.userChoice.catch(() => ({ outcome: 'dismissed' }))
  aviso = null; avisar()
  return r.outcome === 'accepted'
}
export const esApp = () => typeof matchMedia !== 'undefined' && matchMedia('(display-mode: standalone)').matches

// El archivo que llegó al compartir desde otra app (se lee una vez y se borra)
export async function archivoCompartido(): Promise<File | null> {
  if (!('caches' in window)) return null
  try {
    const c = await caches.open('pp-compartido')
    const r = await c.match('/compartido'); if (!r) return null
    await c.delete('/compartido')
    const b = await r.blob()
    return new File([b], decodeURIComponent(r.headers.get('x-nombre') || 'documento'), { type: b.type || r.headers.get('content-type') || '' })
  } catch { return null }
}
