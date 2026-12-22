// Direcciones de la web. En la web publicada son direcciones normales (/talleres, /subir, /c/talleres.embrague.1500),
// que Google puede leer. En pruebas y vistas previas, donde no hay servidor que las entienda, se usa #.
// Los enlaces antiguos con # (los que ya se hayan compartido) siguen funcionando: se pasan a la dirección normal.
export const conRutas = location.protocol === 'https:' && !/claude|usercontent|localhost/.test(location.hostname)

// "c=talleres.embrague.1500" ⇄ "/c/talleres.embrague.1500"
export function url(h: string): string {
  if (!conRutas) return '#' + h
  if (!h) return '/'
  return h.startsWith('c=') ? '/c/' + h.slice(2) : '/' + h
}

export function rutaActual(): string {
  if (!conRutas) return decodeURIComponent(location.hash.slice(1))
  if (location.hash.length > 1) {
    const h = decodeURIComponent(location.hash.slice(1))
    history.replaceState(null, '', url(h) + location.search)
    return h
  }
  const p = decodeURIComponent(location.pathname).replace(/^\/+|\/+$/g, '').replace(/(^|\/)index\.html$/, '')
  return p.startsWith('c/') ? 'c=' + p.slice(2) : p
}

export function ir(h: string, { arriba = true, reemplazar = false } = {}) {
  if (!conRutas) { location.hash = h; if (arriba) scrollTo({ top: 0 }); return }
  const destino = url(h)
  if (destino !== location.pathname) history[reemplazar ? 'replaceState' : 'pushState'](null, '', destino)
  dispatchEvent(new Event('pp-ruta'))
  if (arriba) scrollTo({ top: 0 })
}

// Enlace completo para compartir, con un parámetro para saber de dónde viene la visita
export function enlaceCompleto(h: string, params = '') {
  return conRutas ? `${location.origin}${url(h)}${params ? '?' + params : ''}` : `${location.origin}${location.pathname}${params ? '?' + params : ''}#${h}`
}

// Escuchar cambios de dirección (atrás/adelante del navegador, enlaces y ir())
export function alCambiarRuta(f: () => void) {
  addEventListener('popstate', f); addEventListener('hashchange', f); addEventListener('pp-ruta', f)
  return () => { removeEventListener('popstate', f); removeEventListener('hashchange', f); removeEventListener('pp-ruta', f) }
}
