import axios from 'axios'

// Cliente Axios con la URL de la API definida en .env (VITE_API_URL)
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
})

// Antes de cada petición: si hay token guardado, se envía en la cabecera
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Después de cada respuesta: si el token venció (401), se cierra la sesión
api.interceptors.response.use(
  (respuesta) => respuesta,
  (error) => {
    const enviabaToken = Boolean(error.config?.headers?.Authorization)
    if (error.response?.status === 401 && enviabaToken) {
      localStorage.removeItem('token')
      localStorage.removeItem('usuario')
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
