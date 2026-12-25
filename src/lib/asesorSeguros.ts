// Tus seguros, según tu vida: interruptor y el texto que llega desde la portada o el buscador.
// La lógica está en planSeguros.ts y la página en components/pp/TusSeguros.tsx.
export const ASESOR_ACTIVO = true
// Texto escrito en la portada o el buscador: /seguros lo recoge y lo lee al abrirse
export const pendienteSeguros: { texto: string; renovacion: { tipo?: string; antes?: number; ahora?: number } | null } = { texto: '', renovacion: null }
