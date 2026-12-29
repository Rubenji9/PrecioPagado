// Consigue el permiso para subir vídeos a tu canal de YouTube, darles like y comentar en ellos (se hace UNA vez, en tu ordenador;
// si ya lo hiciste solo con permiso de subir, vuelve a hacerlo para que el canal pueda dar like y comentar).
//   node youtube-token.mjs ID_DE_CLIENTE SECRETO_DE_CLIENTE
// Abre el navegador, eliges el canal de Precio Pagado, aceptas y te enseña el YT_REFRESH_TOKEN para GitHub.
import http from 'node:http'
import { exec } from 'node:child_process'
const [id, secreto] = process.argv.slice(2)
if (!id || !secreto) { console.log('Uso: node youtube-token.mjs ID_DE_CLIENTE SECRETO_DE_CLIENTE'); process.exit(1) }
const PUERTO = 53682, vuelta = `http://127.0.0.1:${PUERTO}`
const url = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: id, redirect_uri: vuelta, response_type: 'code', scope: 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.force-ssl', access_type: 'offline', prompt: 'consent' })
http.createServer(async (req, res) => {
  const code = new URL(req.url, vuelta).searchParams.get('code')
  if (!code) { res.end('Esperando…'); return }
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code, client_id: id, client_secret: secreto, redirect_uri: vuelta, grant_type: 'authorization_code' }) })
  const j = await r.json()
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
  if (j.refresh_token) {
    res.end('<h2>Listo. Vuelve a la terminal: ahí está el token.</h2>')
    console.log('\nYT_REFRESH_TOKEN (guárdalo como secreto en GitHub):\n\n' + j.refresh_token + '\n')
  } else { res.end('No ha llegado el token. Mira la terminal.'); console.log('Error:', j) }
  process.exit(0)
}).listen(PUERTO, () => {
  console.log('Abriendo el navegador… Si no se abre, copia esta dirección:\n\n' + url + '\n')
  exec(`${process.platform === 'win32' ? 'start ""' : process.platform === 'darwin' ? 'open' : 'xdg-open'} "${url}"`)
})
