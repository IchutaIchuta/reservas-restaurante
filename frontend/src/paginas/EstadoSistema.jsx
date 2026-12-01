import { useEffect, useState } from 'react'
import api from '../api/cliente.js'

export default function EstadoSistema() {
  const [estado, setEstado] = useState(null)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    api
      .get('/estado')
      .then((respuesta) => setEstado(respuesta.data))
      .catch(() => setError('No se pudo conectar con la API. ¿Está levantado el backend?'))
      .finally(() => setCargando(false))
  }, [])

  return (
    <main className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow p-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-1">Reservas Restaurante</h1>
        <p className="text-gray-500 mb-6">Estado del sistema</p>

        {cargando && <p className="text-gray-600">Verificando...</p>}

        {error && (
          <p className="rounded-lg bg-red-100 text-red-700 p-3">{error}</p>
        )}

        {estado && (
          <ul className="space-y-3">
            <Fila etiqueta="API" valor={estado.api} />
            <Fila etiqueta="Base de datos" valor={estado.baseDatos} />
            <li className="text-sm text-gray-600 pt-2">{estado.mensaje}</li>
          </ul>
        )}
      </div>
    </main>
  )
}

function Fila({ etiqueta, valor }) {
  const correcto = valor === 'ok'
  return (
    <li className="flex items-center justify-between">
      <span className="text-gray-700">{etiqueta}</span>
      <span
        className={`px-3 py-1 rounded-full text-sm font-medium ${
          correcto ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
        }`}
      >
        {correcto ? 'Funcionando' : 'Con error'}
      </span>
    </li>
  )
}
