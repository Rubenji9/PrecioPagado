// Borrador de la subida de factura: vive fuera del componente para que, si la persona se va a otra
// página (privacidad, preguntas…) y vuelve, siga todo como lo dejó. También si la IA aún estaba
// leyendo la factura: el resultado llega aquí aunque la página no esté abierta, sin volver a leerla.
import { useCallback, useSyncExternalStore, type Dispatch, type SetStateAction } from 'react'

const datos = new Map<string, unknown>()
const avisos = new Set<() => void>()
const suscribir = (f: () => void) => { avisos.add(f); return () => { avisos.delete(f) } }

export function useBorrador<T>(clave: string, inicial: T | (() => T)): [T, Dispatch<SetStateAction<T>>] {
  if (!datos.has(clave)) datos.set(clave, typeof inicial === 'function' ? (inicial as () => T)() : inicial)
  const v = useSyncExternalStore(suscribir, () => datos.get(clave) as T)
  const poner = useCallback((x: SetStateAction<T>) => {
    const antes = datos.get(clave) as T
    const nuevo = typeof x === 'function' ? (x as (p: T) => T)(antes) : x
    if (nuevo !== antes) { datos.set(clave, nuevo); avisos.forEach(f => f()) }
  }, [clave])
  return [v, poner]
}

// ¿Hay algo empezado? (para ofrecer "empezar de nuevo")
export const hayBorrador = () => !!datos.get('fich') || !!datos.get('subida') || (datos.get('trabajos') as { nombre?: string; clave?: string }[] | undefined)?.some(t => t.nombre || t.clave) || false
export function borrarBorrador() { datos.clear(); avisos.forEach(f => f()) }

// ¿Hay una factura leída a medias (sin enviar)? Para ofrecer volver a ella desde cualquier página
export function useFacturaAMedias() {
  return useSyncExternalStore(suscribir, () => datos.get('lectura') === 'listo' && !datos.get('hecho'))
}
