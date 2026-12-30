// Sube un vídeo a YouTube como Short con la API de datos de YouTube (videos.insert, subida reanudable).
// Necesita YT_CLIENT_ID, YT_CLIENT_SECRET y YT_REFRESH_TOKEN (se consiguen una vez con youtube-token.mjs).
import { readFileSync, statSync } from 'node:fs'

// Los secretos pegados a mano a veces llevan espacios, saltos de línea o comillas
const limpio = v => String(v || '').trim().replace(/^["']|["']$/g, '')
export const youtubeListo = () => !!(process.env.YT_CLIENT_ID && process.env.YT_CLIENT_SECRET && process.env.YT_REFRESH_TOKEN)

async function acceso() {
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: limpio(process.env.YT_CLIENT_ID), client_secret: limpio(process.env.YT_CLIENT_SECRET), refresh_token: limpio(process.env.YT_REFRESH_TOKEN), grant_type: 'refresh_token' }) })
  const j = await r.json()
  if (!j.access_token) throw new Error(j.error === 'invalid_client'
    ? `YouTube: Google no reconoce la app (${j.error_description || j.error}). Revisa que YT_CLIENT_ID y YT_CLIENT_SECRET de GitHub sean los del cliente OAuth que existe ahora en Google Cloud, y que el token se sacara con ese mismo cliente.`
    : `YouTube: no se pudo renovar el permiso (${j.error_description || j.error || r.status}). Vuelve a ejecutar youtube-token.mjs.`)
  return j.access_token
}

// titulo ≤ 100 caracteres; descripción ≤ 5000
export async function subirYoutube(ruta, { titulo, descripcion, etiquetas = [], publico = true }) {
  const tok = await acceso()
  const meta = {
    snippet: { title: titulo.slice(0, 100), description: descripcion.slice(0, 4900), tags: etiquetas.slice(0, 12), categoryId: '26', defaultLanguage: 'es', defaultAudioLanguage: 'es' },
    status: { privacyStatus: publico ? 'public' : 'private', selfDeclaredMadeForKids: false, embeddable: true },
  }
  const tam = statSync(ruta).size
  const ini = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
    method: 'POST', headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': String(tam) }, body: JSON.stringify(meta),
  })
  const donde = ini.headers.get('location')
  if (!ini.ok || !donde) throw new Error(`YouTube: no se pudo empezar la subida (${ini.status}: ${(await ini.text()).slice(0, 300)})`)
  const r = await fetch(donde, { method: 'PUT', headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(tam) }, body: readFileSync(ruta) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || !j.id) throw new Error(`YouTube: la subida falló (${r.status}: ${JSON.stringify(j.error || j).slice(0, 300)})`)
  return { id: j.id, url: `https://youtube.com/shorts/${j.id}`, privado: j.status?.privacyStatus }
}

// Tras publicar: el canal da like a su Short y deja el primer comentario invitando a contar lo que pagaron.
// Necesita el permiso youtube.force-ssl (youtube-token.mjs lo pide). Si el token es antiguo, avisa y sigue.
// Fijar el comentario no se puede por la API: se hace a mano desde la app si se quiere.
export const COMENTARIOS_YT = ['¿Cuánto te cobraron a ti? Cuéntalo aquí o compáralo en preciopagado.es 👇', '¿Te ha pasado? Deja aquí lo que pagaste y ayuda a la siguiente persona 👇', 'Si tienes la factura, súbela en preciopagado.es: se publica sin tus datos y ayuda a otros 🧾']
export async function interactuarYoutube(id, comentario = COMENTARIOS_YT[new Date().getDate() % COMENTARIOS_YT.length]) {
  const tok = await acceso(), out = { like: false, comentario: false }
  const r1 = await fetch(`https://www.googleapis.com/youtube/v3/videos/rate?id=${encodeURIComponent(id)}&rating=like`, { method: 'POST', headers: { Authorization: `Bearer ${tok}` } })
  out.like = r1.ok
  const r2 = await fetch('https://www.googleapis.com/youtube/v3/commentThreads?part=snippet', {
    method: 'POST', headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify({ snippet: { videoId: id, topLevelComment: { snippet: { textOriginal: comentario } } } }),
  })
  out.comentario = r2.ok
  if (!r1.ok || !r2.ok) {
    const txt = !r2.ok ? (await r2.text()).slice(0, 200) : (await r1.text()).slice(0, 200)
    out.aviso = /insufficient|scope|403/i.test(txt) ? 'El permiso de YouTube es el antiguo (solo subir): vuelve a ejecutar youtube-token.mjs y actualiza YT_REFRESH_TOKEN en GitHub.' : txt
  }
  return out
}
