import { useState } from 'react'
import { UtensilsCrossed } from 'lucide-react'

// Imagen del plato. Si no tiene, o la URL no carga, muestra un recuadro gris con cubiertos.
export default function ImagenPlato({ url, nombre, className = '', tamanoIcono = 24 }) {
  const [fallo, setFallo] = useState(false)

  if (!url || fallo) {
    return (
      <div className={`flex items-center justify-center bg-slate-100 text-slate-400 ${className}`} aria-hidden="true">
        <UtensilsCrossed size={tamanoIcono} strokeWidth={1.5} />
      </div>
    )
  }
  return (
    <img
      src={url}
      alt={nombre}
      loading="lazy"
      onError={() => setFallo(true)}
      className={`object-cover ${className}`}
    />
  )
}
