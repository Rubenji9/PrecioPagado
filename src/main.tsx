import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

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
