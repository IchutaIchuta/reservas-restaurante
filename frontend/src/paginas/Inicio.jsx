import { Link } from 'react-router-dom'
import { useAuth } from '../contexto/AuthContext.jsx'
import { NOMBRES_ROL, paginasDelRol } from '../config/menu.js'

// Página de inicio dentro del layout: saludo y accesos rápidos según el rol
export default function Inicio() {
  const { usuario } = useAuth()
  const accesos = paginasDelRol(usuario.rol).filter((pagina) => pagina.ruta !== '/inicio')

  return (
    <div className="max-w-5xl">
      <div className="rounded-2xl bg-white p-6 shadow-sm mb-6">
        <p className="text-sm text-gray-500">Bienvenido,</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">{usuario.nombreCompleto}</h1>
        <span className="mt-2 inline-block rounded-full bg-orange-100 px-3 py-1 text-sm font-medium text-orange-700">
          {NOMBRES_ROL[usuario.rol]}
        </span>
      </div>

      <h2 className="text-lg font-semibold text-gray-700 mb-3">Accesos rápidos</h2>
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {accesos.map((pagina) => (
          <Link
            key={pagina.ruta}
            to={pagina.ruta}
            className="flex items-center gap-4 rounded-xl bg-white p-4 shadow-sm hover:shadow-md hover:ring-2 hover:ring-orange-200 transition"
          >
            <span className="text-3xl">{pagina.icono}</span>
            <span className="font-medium text-gray-700">{pagina.texto}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
