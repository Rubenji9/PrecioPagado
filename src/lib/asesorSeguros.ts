// Tus seguros, según tu vida: interruptor y el texto que llega desde la portada o el buscador.
// La lógica está en planSeguros.ts y la página en components/pp/TusSeguros.tsx.
export const ASESOR_ACTIVO = true
// Texto escrito en la portada o el buscador: /seguros lo recoge y lo lee al abrirse
// directo: viene de la portada, así que se enseña el plan sin pasar por las preguntas
export const pendienteSeguros: { texto: string; directo?: boolean; renovacion: { tipo?: string; antes?: number; ahora?: number } | null } = { texto: '', directo: false, renovacion: null }
