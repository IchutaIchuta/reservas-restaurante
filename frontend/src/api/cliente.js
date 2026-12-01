import axios from 'axios'

// Claves propias en localStorage (con prefijo, para no chocar con otros
// proyectos que también usen http://localhost:5173)
export const CLAVE_TOKEN = 'reservas_token'
export const CLAVE_USUARIO = 'reservas_usuario'

export function borrarSesionGuardada() {
  localStorage.removeItem(CLAVE_TOKEN)
  localStorage.removeItem(CLAVE_USUARIO)
}

// Cliente Axios con la URL de la API definida en .env (VITE_API_URL)
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
})

// Antes de cada petición: si hay token guardado, se envía en la cabecera
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(CLAVE_TOKEN)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Después de cada respuesta: si el token venció o no es válido (401), se va al login
api.interceptors.response.use(
  (respuesta) => respuesta,
  (error) => {
    const enviabaToken = Boolean(error.config?.headers?.Authorization)
    if (error.response?.status === 401 && enviabaToken) {
      borrarSesionGuardada()
      window.location.href = '/login'
    }
    return Promise.reject(error)
  },
)

// Saca un mensaje legible de un error de la API
export function mensajeError(error) {
  const mensaje = error.response?.data?.message
  if (Array.isArray(mensaje)) return mensaje.join('. ')
  if (mensaje) return mensaje
  if (!error.response) return 'No se pudo conectar con el servidor'
  return 'Ocurrió un error inesperado'
}

export default api
