// Sube un vídeo a YouTube como Short con la API de datos de YouTube (videos.insert, subida reanudable).
// Necesita YT_CLIENT_ID, YT_CLIENT_SECRET y YT_REFRESH_TOKEN (se consiguen una vez con youtube-token.mjs).
import { readFileSync, statSync } from 'node:fs'

export const youtubeListo = () => !!(process.env.YT_CLIENT_ID && process.env.YT_CLIENT_SECRET && process.env.YT_REFRESH_TOKEN)

async function acceso() {
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: process.env.YT_CLIENT_ID, client_secret: process.env.YT_CLIENT_SECRET, refresh_token: process.env.YT_REFRESH_TOKEN, grant_type: 'refresh_token' }) })
  const j = await r.json()
  if (!j.access_token) throw new Error(`YouTube: no se pudo renovar el permiso (${j.error_description || j.error || r.status}). Vuelve a ejecutar youtube-token.mjs.`)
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
