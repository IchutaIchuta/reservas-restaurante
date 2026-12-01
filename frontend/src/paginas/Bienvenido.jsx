import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexto/AuthContext.jsx'

// Página temporal: el menú completo por rol se hace en el Módulo 2
export default function Bienvenido() {
  const { usuario, cerrarSesion } = useAuth()
  const navigate = useNavigate()

  async function salir() {
    await cerrarSesion()
    navigate('/login')
  }

  return (
    <main className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow p-6 sm:p-8 text-center">
        <h1 className="text-2xl font-bold text-gray-800">
          Bienvenido, {usuario.nombreCompleto} ({usuario.rol})
        </h1>
        <p className="text-gray-500 mt-2 mb-6">{usuario.correo}</p>
        <button onClick={salir} className="boton-primario">
          Cerrar sesión
        </button>
      </div>
    </main>
  )
}
