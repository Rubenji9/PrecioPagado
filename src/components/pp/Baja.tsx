// Baja de un aviso o una alerta desde el enlace del email
import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { darDeBaja } from '@/lib/firebase'
import { ir } from '@/lib/ruta'

export function Baja({ id }: { id: string }) {
  const [estado, setEstado] = useState<'' | 'hecho' | 'error'>('')
  useEffect(() => { darDeBaja(id).then(() => setEstado('hecho')).catch(() => setEstado('error')) }, [id])
  return (
    <main className="grid min-h-[60vh] place-items-center bg-suave px-5 py-20 text-center text-azul">
      <div className="max-w-md">
        {estado === 'hecho' && <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#6E9E83]/15"><Check className="h-7 w-7 text-[#4f7d63]" /></span>}
        <h1 className="display mt-5 text-[34px]">{estado === 'hecho' ? 'Te hemos dado de baja' : estado === 'error' ? 'No hemos podido darte de baja' : 'Dándote de baja…'}</h1>
        <p className="mt-3 text-[16px] text-[#5f594d]">{estado === 'hecho' ? 'No te llegará ningún email más de este aviso y hemos borrado tu dirección.' : estado === 'error' ? 'Vuelve a abrir el enlace en un momento o escríbenos a hola@preciopagado.es.' : ''}</p>
        <button onClick={() => ir('')} className="pildora mt-8 h-12 bg-azul px-6 text-[15px] text-white hover:bg-noche">Ir al inicio</button>
      </div>
    </main>
  )
}
