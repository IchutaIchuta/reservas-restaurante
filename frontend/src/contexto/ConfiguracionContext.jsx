import { createContext, useContext, useEffect, useState } from 'react'
import api from '../api/cliente.js'

const ConfiguracionContext = createContext(null)

// Mientras carga (o si falla) se usan estos valores
const VALORES_POR_DEFECTO = {
  nombreRestaurante: 'Reservas Restaurante',
  horaApertura: '',
  horaCierre: '',
}

// Carga la configuración pública una sola vez y la comparte con toda la app
// (nombre del restaurante en el menú y el login, horario de atención, etc.)
export function ConfiguracionProvider({ children }) {
  const [configuracion, setConfiguracion] = useState(VALORES_POR_DEFECTO)

  useEffect(() => {
    api
      .get('/configuracion')
      .then(({ data }) => setConfiguracion(data))
      .catch(() => {}) // sin conexión: se quedan los valores por defecto
  }, [])

  return (
    <ConfiguracionContext.Provider value={{ configuracion, setConfiguracion }}>
      {children}
    </ConfiguracionContext.Provider>
  )
}

export function useConfiguracion() {
  return useContext(ConfiguracionContext)
}
