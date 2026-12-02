import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarPlus } from 'lucide-react'
import api from '../../api/cliente.js'
import TarjetaReserva from './TarjetaReserva.jsx'

// Inicio del cliente: su próxima reserva destacada, o una invitación a reservar
export default function ProximaReserva() {
  const [estado, setEstado] = useState({ cargando: true, reserva: null, total: 0 })

  useEffect(() => {
    api
      .get('/reservas/mias', { params: { tipo: 'proximas' } })
      .then(({ data }) => setEstado({ cargando: false, reserva: data[0] ?? null, total: data.length }))
      .catch(() => setEstado({ cargando: false, reserva: null, total: 0 }))
  }, [])

  if (estado.cargando) return null

  if (!estado.reserva) {
    return (
      <div className="tarjeta mb-8 flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold">No tienes reservas próximas</h2>
          <p className="mt-1 text-sm text-texto-suave">Elige el día, la hora y cuántos son. Te confirmamos la mesa.</p>
        </div>
        <Link to="/reservas/nueva" className="boton-primario shrink-0">
          <CalendarPlus size={18} strokeWidth={1.75} />
          Reservar mesa
        </Link>
      </div>
    )
  }

  return (
    <section className="mb-8" aria-labelledby="titulo-proxima">
      <h2 id="titulo-proxima" className="mb-3 text-base font-semibold">Tu próxima reserva</h2>
      <TarjetaReserva
        reserva={estado.reserva}
        destacada
        acciones={
          <div className="flex justify-end">
            <Link to="/mis-reservas" className="enlace text-sm">
              {estado.total > 1 ? `Ver mis ${estado.total} reservas próximas` : 'Ver mis reservas'}
            </Link>
          </div>
        }
      />
    </section>
  )
}
