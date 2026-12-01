import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexto/AuthContext.jsx'

// Solo deja ver la página si hay sesión y, si se indica, si el rol está permitido
export default function RutaProtegida({ children, roles }) {
  const { usuario, verificando } = useAuth()

  if (verificando) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-texto-suave">
        Verificando sesión...
      </div>
    )
  }
  if (!usuario) return <Navigate to="/login" replace />
  if (roles && !roles.includes(usuario.rol)) return <Navigate to="/inicio" replace />

  return children
}
