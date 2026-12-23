// Publica el vídeo en X (Twitter) con la API v2: subida por trozos (initialize → append → finalize → status)
// y luego el post con el vídeo. Firma OAuth 1.0a con las claves de la app y el token de la cuenta de Precio Pagado.
// Necesita X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN y X_ACCESS_SECRET (secretos de GitHub).
// Coste (pago por uso): cada post ~0,015 $; con un enlace en el texto ~0,20 $, por eso el texto no lleva enlaces.
import { readFileSync } from 'node:fs'
import { createHmac, randomBytes } from 'node:crypto'

const API = 'https://api.x.com/2'
export const xListo = () => !!(process.env.X_API_KEY && process.env.X_API_SECRET && process.env.X_ACCESS_TOKEN && process.env.X_ACCESS_SECRET)

const enc = s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())
// Cabecera OAuth 1.0a (HMAC-SHA1). Con cuerpo JSON o multipart, el cuerpo no entra en la firma; los parámetros de la URL, sí.
function firma(metodo, url) {
  const u = new URL(url)
  const o = { oauth_consumer_key: process.env.X_API_KEY, oauth_nonce: randomBytes(16).toString('hex'), oauth_signature_method: 'HMAC-SHA1', oauth_timestamp: String(Math.floor(Date.now() / 1000)), oauth_token: process.env.X_ACCESS_TOKEN, oauth_version: '1.0' }
  const ps = [...Object.entries(o), ...u.searchParams.entries()].map(([k, v]) => [enc(k), enc(v)]).sort((a, b) => a[0] === b[0] ? (a[1] < b[1] ? -1 : 1) : a[0] < b[0] ? -1 : 1)
  const base = [metodo.toUpperCase(), enc(`${u.origin}${u.pathname}`), enc(ps.map(([k, v]) => `${k}=${v}`).join('&'))].join('&')
  o.oauth_signature = createHmac('sha1', `${enc(process.env.X_API_SECRET)}&${enc(process.env.X_ACCESS_SECRET)}`).update(base).digest('base64')
  return 'OAuth ' + Object.entries(o).map(([k, v]) => `${enc(k)}="${enc(v)}"`).join(', ')
}
async function llamar(metodo, url, { json, form } = {}) {
  const r = await fetch(url, { method: metodo, headers: { Authorization: firma(metodo, url), ...(json ? { 'Content-Type': 'application/json' } : {}) }, body: json ? JSON.stringify(json) : form })
  const t = await r.text(); let j = {}; try { j = t ? JSON.parse(t) : {} } catch { /* sin JSON */ }
  if (!r.ok) throw new Error(`X ${metodo} ${new URL(url).pathname}: ${r.status} ${t.slice(0, 300)}${r.status === 402 ? ' (sin créditos: recarga en console.x.com)' : r.status === 401 ? ' (claves o token incorrectos)' : r.status === 403 ? ' (la app necesita permiso de lectura y escritura; regenera el token después de cambiarlo)' : ''}`)
  return j
}

// texto ≤ 280 caracteres. Devuelve { id, url }
export async function publicarX(ruta, texto) {
  const video = readFileSync(ruta)
  const ini = await llamar('POST', `${API}/media/upload/initialize`, { json: { media_type: 'video/mp4', total_bytes: video.length, media_category: 'tweet_video' } })
  const id = ini.data?.id || ini.data?.media_id || ini.id
  if (!id) throw new Error(`X: no se pudo empezar la subida (${JSON.stringify(ini).slice(0, 200)})`)
  const TROZO = 4 * 1024 * 1024
  for (let i = 0, n = 0; i < video.length; i += TROZO, n++) {
    const f = new FormData()
    f.append('segment_index', String(n))
    f.append('media', new Blob([video.subarray(i, i + TROZO)], { type: 'application/octet-stream' }), 'trozo')
    await llamar('POST', `${API}/media/upload/${id}/append`, { form: f })
  }
  let est = (await llamar('POST', `${API}/media/upload/${id}/finalize`)).data?.processing_info
  // X procesa el vídeo; hay que esperar a que acabe antes de publicar
  for (let k = 0; est && est.state !== 'succeeded' && k < 40; k++) {
    if (est.state === 'failed') throw new Error(`X: no pudo procesar el vídeo (${JSON.stringify(est.error || est).slice(0, 200)})`)
    await new Promise(r => setTimeout(r, Math.min(15, Math.max(2, est.check_after_secs || 3)) * 1000))
    est = (await llamar('GET', `${API}/media/upload?command=STATUS&media_id=${id}`)).data?.processing_info
  }
  const p = await llamar('POST', `${API}/tweets`, { json: { text: texto.slice(0, 280), media: { media_ids: [String(id)] } } })
  const pid = p.data?.id
  if (!pid) throw new Error(`X: el post no se creó (${JSON.stringify(p).slice(0, 200)})`)
  return { id: pid, url: `https://x.com/i/status/${pid}` }
}

// Texto del post: el gancho y la primera frase del caption, sin enlaces (cuestan 13 veces más) y con 2 o 3 hashtags
export function textoX(guion) {
  // Fuera las frases que llevan la web o el enlace: en X irían como enlace y cuestan más (ya lo dice el pie)
  const frases = String(guion.caption || '').replace(/\n\n#.*$/s, '').replace(/https?:\/\/\S+|\b[\w-]+\.(es|com)\b/gi, ' ⟨web⟩ ').replace(/\s+/g, ' ').trim().match(/[^.!?…]+[.!?…]*/g) ?? []
  const cuerpo = frases.filter(f => !/⟨web⟩|preciopagado|precio pagado punto|enlace en el perfil/i.test(f)).join('').trim()
  const tags = [...String(guion.caption || '').matchAll(/#([\p{L}\d]+)/gu)].map(m => m[1]).filter(t => t !== 'preciopagado').slice(0, 2)
  const pie = `\n\nCompara tu presupuesto gratis: enlace en el perfil.\n#PrecioPagado ${tags.map(t => '#' + t).join(' ')}`.trimEnd()
  const max = 280 - pie.length
  return (cuerpo.length > max ? cuerpo.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : cuerpo) + pie
}
