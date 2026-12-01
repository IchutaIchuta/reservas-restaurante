import { createContext, useContext, useEffect, useState } from 'react'
import api, { borrarSesionGuardada, CLAVE_TOKEN, CLAVE_USUARIO } from '../api/cliente.js'

const AuthContext = createContext(null)

// Guarda el usuario logueado y lo comparte con toda la aplicación
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  // Mientras se comprueba el token guardado no se muestra ninguna página protegida
  const [verificando, setVerificando] = useState(() => Boolean(localStorage.getItem(CLAVE_TOKEN)))

  // Al abrir la app: si hay un token guardado, se le pregunta al backend quién es.
  // Así nunca se usan datos viejos o de otra aplicación del mismo localhost.
  useEffect(() => {
    if (!localStorage.getItem(CLAVE_TOKEN)) return
    api
      .get('/auth/perfil')
      .then(({ data }) => guardarUsuario(data))
      .catch(() => borrarSesionGuardada())
      .finally(() => setVerificando(false))
  }, [])

  function guardarUsuario(datos) {
    localStorage.setItem(CLAVE_USUARIO, JSON.stringify(datos))
    setUsuario(datos)
  }

  function iniciarSesion(token, datosUsuario) {
    localStorage.setItem(CLAVE_TOKEN, token)
    guardarUsuario(datosUsuario)
  }

  async function cerrarSesion() {
    try {
      await api.post('/auth/logout') // registra SALIDA en el log de accesos
    } catch {
      // aunque falle (token vencido, sin conexión), se cierra la sesión igual
    }
    borrarSesionGuardada()
    setUsuario(null)
  }

  return (
    <AuthContext.Provider
      value={{ usuario, verificando, iniciarSesion, cerrarSesion, actualizarUsuario: guardarUsuario }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
