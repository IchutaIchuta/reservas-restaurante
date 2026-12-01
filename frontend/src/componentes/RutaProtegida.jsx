import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexto/AuthContext.jsx'

// Solo deja ver la página si hay sesión (y, si se indica, si el rol está permitido)
export default function RutaProtegida({ children, roles }) {
  const { usuario } = useAuth()

  if (!usuario) return <Navigate to="/login" replace />
  if (roles && !roles.includes(usuario.rol)) return <Navigate to="/" replace />

  return children
}
