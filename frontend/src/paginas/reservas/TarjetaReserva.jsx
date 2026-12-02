import { Armchair, Clock, MessageSquareText, Users } from 'lucide-react'
import BloqueFecha from '../../componentes/BloqueFecha.jsx'
import { ESTADOS_RESERVA } from '../../utils/reservas.js'
import { formatearFechaLarga, formatearPersonas } from '../../utils/formato.js'

// Tarjeta de una reserva del cliente. "acciones" se muestra al pie (botón Cancelar, enlaces...)
export default function TarjetaReserva({ reserva, destacada = false, acciones }) {
  const estado = ESTADOS_RESERVA[reserva.estado]
  const detalle = 'flex items-center gap-2 text-sm text-texto-suave'

  return (
    <article className={`tarjeta p-4 sm:p-5 ${destacada ? 'border-acento/30' : ''}`} aria-label={`Reserva ${reserva.codigo}`}>
      <div className="flex gap-4">
        <BloqueFecha fecha={reserva.fecha} destacada={destacada} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold tabular-nums">{reserva.codigo}</p>
            <span className={estado.badge}>{estado.texto}</span>
          </div>
          <p className="mb-2 text-sm first-letter:uppercase">{formatearFechaLarga(reserva.fecha)}</p>
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            <span className={detalle}>
              <Clock size={16} strokeWidth={1.75} />
              <span className="tabular-nums">{reserva.horaInicio} a {reserva.horaFin}</span>
            </span>
            <span className={detalle}>
              <Users size={16} strokeWidth={1.75} />
              {formatearPersonas(reserva.personas)}
            </span>
            {reserva.mesa && (
              <span className={`${detalle} text-texto`}>
                <Armchair size={16} strokeWidth={1.75} />
                Mesa {reserva.mesa.numero}, {reserva.mesa.ubicacion}
              </span>
            )}
          </div>
          {reserva.observacion && (
            <p className={`${detalle} mt-2 items-start`}>
              <MessageSquareText size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" />
              <span className="break-words">{reserva.observacion}</span>
            </p>
          )}
          {reserva.estado === 'PENDIENTE' && (
            <p className="mt-2 text-sm text-amber-800">Esperando que el restaurante la confirme y te asigne una mesa.</p>
          )}
          {reserva.estado === 'RECHAZADA' && reserva.motivoRechazo && (
            <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">Motivo: {reserva.motivoRechazo}</p>
          )}
        </div>
      </div>
      {acciones && <div className="mt-4 border-t border-borde pt-3">{acciones}</div>}
    </article>
  )
}
