import { createContext, useContext, useState } from 'react'
import api from '../api/cliente.js'

const AuthContext = createContext(null)

// Guarda el usuario logueado y lo comparte con toda la aplicación
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    const guardado = localStorage.getItem('usuario')
    return guardado ? JSON.parse(guardado) : null
  })

  function iniciarSesion(token, datosUsuario) {
    localStorage.setItem('token', token)
    localStorage.setItem('usuario', JSON.stringify(datosUsuario))
    setUsuario(datosUsuario)
  }

  async function cerrarSesion() {
    try {
      await api.post('/auth/logout') // registra SALIDA en el log de accesos
    } catch {
      // aunque falle (token vencido, sin conexión), se cierra la sesión igual
    }
    localStorage.removeItem('token')
    localStorage.removeItem('usuario')
    setUsuario(null)
  }

  return (
    <AuthContext.Provider value={{ usuario, iniciarSesion, cerrarSesion }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
