import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { iniciarTema } from './lib/tema'

iniciarTema()

// La web vive en preciopagado.es: quien entre por la dirección antigua de Firebase pasa al dominio
// (menos el panel). Solo si el dominio ya responde: mientras no esté conectado, la web sigue aquí.
const antigua = /(^|\.)preciopagado-bc090\.(web\.app|firebaseapp\.com)$/.test(location.hostname) && !location.pathname.startsWith('/panel')
if (antigua) {
  const ctrl = new AbortController(); setTimeout(() => ctrl.abort(), 4000)
  fetch('https://preciopagado.es/dominio.txt', { cache: 'no-store', signal: ctrl.signal })
    .then(r => r.text()).then(t => { if (t.trim() === 'precio-pagado-ok') location.replace('https://preciopagado.es' + location.pathname + location.search + location.hash) })
    .catch(() => { /* el dominio aún no está listo */ })
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Pantalla de carga (está en el HTML): se levanta cuando la web ya está pintada, con un mínimo para que se vea entera
const carga = document.getElementById('pp-carga')
if (carga) {
  const t0 = (window as unknown as { __ppCarga?: number }).__ppCarga ?? Date.now()
  setTimeout(() => {
    carga.classList.add('sale'); document.documentElement.classList.remove('cargando')
    setTimeout(() => carga.remove(), 1400)
  }, Math.max(200, 2300 - (Date.now() - t0)))
}
