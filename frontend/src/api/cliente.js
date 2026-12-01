import axios from 'axios'

// Cliente Axios con la URL de la API definida en .env (VITE_API_URL)
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
})

export default api
