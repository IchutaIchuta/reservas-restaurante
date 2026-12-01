import { useEffect, useState } from 'react'
import api from '../api/cliente.js'
import Alerta from '../componentes/Alerta.jsx'

// Página técnica: comprueba que la API y la base de datos respondan
export default function EstadoSistema() {
  const [estado, setEstado] = useState(null)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    api
      .get('/estado')
      .then((respuesta) => setEstado(respuesta.data))
      .catch(() => setError('No se pudo conectar con la API. Revisa que el backend esté levantado.'))
      .finally(() => setCargando(false))
  }, [])

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="tarjeta w-full max-w-md p-6">
        <h1 className="text-lg font-semibold">Estado del sistema</h1>
        <p className="mb-6 text-sm text-texto-suave">Conexión con la API y la base de datos.</p>

        {cargando && <p className="text-sm text-texto-suave">Verificando...</p>}
        <Alerta>{error}</Alerta>

        {estado && (
          <ul className="divide-y divide-borde text-sm">
            <Fila etiqueta="API" valor={estado.api} />
            <Fila etiqueta="Base de datos" valor={estado.baseDatos} />
          </ul>
        )}
      </div>
    </main>
  )
}

function Fila({ etiqueta, valor }) {
  return (
    <li className="flex items-center justify-between py-3">
      <span>{etiqueta}</span>
      {valor === 'ok' ? <span className="badge-verde">Funcionando</span> : <span className="badge-rojo">Con error</span>}
    </li>
  )
}
