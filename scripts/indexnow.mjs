// Avisa a Bing (y al resto de buscadores con IndexNow) de las páginas que han cambiado.
// Se ejecuta solo al terminar «firebase deploy» (postdeploy en firebase.json).
// Guarda en .indexnow.json una huella del contenido de cada página: solo se avisa de lo nuevo o cambiado.
// Si algo falla, solo avisa: nunca rompe el deploy.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const HOST = 'preciopagado.es'
const CLAVE = 'd2f2f3e9d0fb14f1b454d19409262691'
const ESTADO = join(RAIZ, '.indexnow.json')

// En las webs de prueba de GitHub (canales de vista previa) no se avisa a nadie
if (process.env.INDEXNOW_SALTAR) { console.log('IndexNow: saltado (web de prueba)'); process.exit(0) }

try {
  const sitemap = readFileSync(join(RAIZ, 'publico', 'sitemap.xml'), 'utf8')
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1])
  const antes = existsSync(ESTADO) ? JSON.parse(readFileSync(ESTADO, 'utf8')) : {}
  const ahora = {}, cambiadas = []
  for (const u of urls) {
    const ruta = new URL(u).pathname.replace(/^\/|\/$/g, '')
    const f = join(RAIZ, 'publico', (ruta || 'index') + '.html')
    let huella = ruta
    if (ruta && existsSync(f)) {
      // Solo el contenido de la página (título, descripción y texto), no los archivos de la web que cambian en cada versión
      const h = readFileSync(f, 'utf8')
      const t = h.match(/<title>[\s\S]*?<\/title>/)?.[0] ?? '', d = h.match(/<meta name="description"[^>]*>/)?.[0] ?? ''
      const i = h.indexOf('<div id="root">'), cuerpo = i >= 0 ? h.slice(i) : h
      huella = t + d + cuerpo.replace(/app-[0-9a-f]+\.(js|css)/g, '')
    }
    ahora[u] = createHash('md5').update(huella).digest('hex')
    if (antes[u] !== ahora[u]) cambiadas.push(u)
  }
  if (!cambiadas.length) { console.log('IndexNow: ninguna página ha cambiado'); process.exit(0) }
  if (process.env.INDEXNOW_PRUEBA) { console.log(`IndexNow (prueba): avisaría de ${cambiadas.length} páginas`, cambiadas.slice(0, 3)); if (process.env.INDEXNOW_PRUEBA === 'guardar') writeFileSync(ESTADO, JSON.stringify(ahora, null, 1)); process.exit(0) }
  const r = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: CLAVE, keyLocation: `https://${HOST}/${CLAVE}.txt`, urlList: cambiadas.slice(0, 10000) }),
  })
  if (r.status === 200 || r.status === 202) {
    writeFileSync(ESTADO, JSON.stringify(ahora, null, 1))
    console.log(`IndexNow: avisado de ${cambiadas.length} páginas (${r.status})`)
  } else {
    console.warn(`IndexNow: respondió ${r.status} ${await r.text().catch(() => '')}. Se reintentará en el próximo deploy.`)
  }
} catch (e) {
  console.warn('IndexNow: no se pudo avisar (' + (e?.message ?? e) + '). Se reintentará en el próximo deploy.')
}
