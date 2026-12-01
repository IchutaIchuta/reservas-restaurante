import { evaluarFortaleza } from '../utils/fortalezaContrasena.js'

const niveles = {
  DEBIL: { texto: 'Débil', ancho: 'w-1/3', color: 'bg-red-500', textoColor: 'text-red-600' },
  INTERMEDIA: { texto: 'Intermedia', ancho: 'w-2/3', color: 'bg-yellow-400', textoColor: 'text-yellow-700' },
  FUERTE: { texto: 'Fuerte', ancho: 'w-full', color: 'bg-green-600', textoColor: 'text-green-700' },
}

// Barra que cambia de color mientras el usuario escribe la contraseña
export default function BarraFortaleza({ password }) {
  if (!password) return null
  const nivel = niveles[evaluarFortaleza(password)]

  return (
    <div className="mt-2">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
        <div className={`h-full rounded-full transition-all duration-300 ${nivel.ancho} ${nivel.color}`} />
      </div>
      <p className={`mt-1 text-xs font-medium ${nivel.textoColor}`}>Contraseña {nivel.texto.toLowerCase()}</p>
      <p className="ayuda-campo mt-0">
        Para que sea fuerte: 10 o más caracteres con minúsculas, mayúsculas, números y símbolos.
      </p>
    </div>
  )
}
