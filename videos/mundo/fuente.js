// Mundos 3D de Precio Pagado (three.js). Código fuente: `npm run mundo` lo empaqueta en mundo/mundo.js,
// que es lo que carga plantilla.html (así funciona desde file:// sin servidor).
//   nucleo.js   utilidades, materiales, personajes
//   objetos.js  presupuesto, móvil, bocadillo, torre de precios, notas, sellos, rótulo
//   motor.js    preparar, director de tomas y pintar(t)
//   mundos/     un módulo por decorado (sus anclas, su animación y sus tomas propias)
import { registrar, puede, preparar, pintar, sonidos, principal } from './motor.js'
import { R, POSES, posar, cabeza } from './nucleo.js'
import calle from './mundos/calle.js'
import interiores from './mundos/interiores.js'
import platos from './mundos/platos.js'
import especiales from './mundos/especiales.js'

for (const m of [calle, interiores, platos, especiales]) registrar(m)

window.MUNDO = { puede, preparar, pintar, sonidos, principal, _R: () => R, POSES, posar, cabeza }
