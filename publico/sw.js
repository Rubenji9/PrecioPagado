// Precio Pagado: recibe fotos o PDF compartidos desde otras apps (WhatsApp, Galería, Archivos…).
// Android envía el archivo aquí; lo guardamos un momento y abrimos la web para preguntar qué es.
// No guarda nada más ni hace caché de la web: todo lo demás va directo a la red.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'POST' || u.origin !== location.origin || u.pathname !== '/recibir') return
  e.respondWith((async () => {
    try {
      const datos = await e.request.formData()
      const f = datos.get('archivo')
      const c = await caches.open('pp-compartido')
      await c.delete('/compartido')
      if (f && typeof f !== 'string' && f.size) await c.put('/compartido', new Response(f, { headers: { 'content-type': f.type || 'application/octet-stream', 'x-nombre': encodeURIComponent(f.name || 'documento') } }))
    } catch (_) { /* si falla, la web dice que no ha llegado nada */ }
    return Response.redirect('/?compartido=1', 303)
  })())
})
