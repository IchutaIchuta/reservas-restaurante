import { useState } from 'react'
import { ArrowLeftRight, Check, MessageSquareText, Phone, UserRound, Users, X } from 'lucide-react'
import { ESTADOS_RESERVA } from '../../../utils/reservas.js'
import { formatearPersonas } from '../../../utils/formato.js'
import BotonComprobante from '../../../componentes/BotonComprobante.jsx'

// Botón que se puede tocar aunque la acción todavía no esté permitida:
// en ese caso muestra el motivo (por ejemplo "No asistió se puede marcar desde las 19:15")
function BotonAccion({ permitido, motivo, onClick, onMotivo, className, children }) {
  return (
    <button
      type="button"
      aria-disabled={!permitido}
      title={permitido ? undefined : motivo}
      onClick={() => (permitido ? onClick() : onMotivo(motivo))}
      className={`${className} ${permitido ? '' : 'cursor-help opacity-50'}`}
    >
      {children}
    </button>
  )
}

// Una reserva en la bandeja de Recepción: hora, datos, mesa, estado y acciones según el estado
export default function FilaReserva({ reserva, onConfirmar, onRechazar, onCambiarMesa, onAsistencia, procesando }) {
  const [motivo, setMotivo] = useState('')
  const estado = ESTADOS_RESERVA[reserva.estado]
  const cerrada = !['PENDIENTE', 'CONFIRMADA'].includes(reserva.estado)

  return (
    <li className={`tarjeta flex flex-col gap-3 p-4 sm:flex-row sm:gap-5 ${cerrada ? 'bg-slate-50/60' : ''}`}>
      {/* Hora: es lo primero que busca Recepción */}
      <div className="flex items-baseline gap-2 sm:w-20 sm:shrink-0 sm:flex-col sm:gap-0">
        <span className={`text-xl font-semibold tabular-nums ${cerrada ? 'text-texto-suave' : ''}`}>{reserva.horaInicio}</span>
        <span className="text-xs text-texto-suave tabular-nums">hasta {reserva.horaFin}</span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm tabular-nums text-texto-suave">{reserva.codigo}</span>
          <span className={estado.badge}>{estado.texto}</span>
          {reserva.origen === 'TELEFONO' && (
            <span className="badge-gris inline-flex items-center gap-1">
              <Phone size={12} strokeWidth={2} /> Teléfono
            </span>
          )}
        </div>

        <p className={`mt-1 font-medium ${cerrada ? 'text-texto-suave' : ''}`}>
          {reserva.nombreContacto}
          {reserva.celularContacto && <span className="ml-2 font-normal text-texto-suave tabular-nums">{reserva.celularContacto}</span>}
        </p>

        <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-texto-suave">
          <span className="inline-flex items-center gap-1.5">
            <Users size={16} strokeWidth={1.75} /> {formatearPersonas(reserva.personas)}
          </span>
          <span className={`inline-flex items-center gap-1.5 ${reserva.mesa ? 'font-medium text-texto' : ''}`}>
            {reserva.mesa ? `Mesa ${reserva.mesa.numero}, ${reserva.mesa.ubicacion}` : 'Sin mesa asignada'}
          </span>
          {reserva.registradoPor && (
            <span className="inline-flex items-center gap-1.5">
              <UserRound size={16} strokeWidth={1.75} /> Registró {reserva.registradoPor.nombreCompleto}
            </span>
          )}
        </p>

        {reserva.observacion && (
          <p className="mt-2 flex gap-2 rounded-md bg-acento-suave px-3 py-2 text-sm">
            <MessageSquareText size={16} strokeWidth={1.75} className="mt-0.5 shrink-0 text-acento" />
            {reserva.observacion}
          </p>
        )}
        {reserva.estado === 'RECHAZADA' && reserva.motivoRechazo && (
          <p className="mt-2 text-sm text-texto-suave">Motivo del rechazo: {reserva.motivoRechazo}</p>
        )}
        {motivo && (
          <p className="mt-2 text-sm text-amber-700" aria-live="polite">
            {motivo}
          </p>
        )}
      </div>

      {/* Acciones */}
      {reserva.estado === 'PENDIENTE' && (
        <div className="flex gap-2 sm:flex-col sm:justify-center">
          <button onClick={onConfirmar} disabled={procesando} className="boton-primario flex-1 sm:w-36 sm:flex-none">
            <Check size={18} strokeWidth={1.75} /> Confirmar
          </button>
          <button onClick={onRechazar} disabled={procesando} className="boton-secundario flex-1 sm:w-36 sm:flex-none">
            <X size={18} strokeWidth={1.75} /> Rechazar
          </button>
        </div>
      )}
      {reserva.estado === 'CONFIRMADA' && (
        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-col sm:justify-center">
          <BotonAccion
            permitido={reserva.puedeMarcarAsistio && !procesando}
            motivo={reserva.motivoNoMarcarAsistio}
            onClick={() => onAsistencia(true)}
            onMotivo={setMotivo}
            className="boton-secundario px-2 sm:w-36"
          >
            <Check size={18} strokeWidth={1.75} className="text-green-600" /> Asistió
          </BotonAccion>
          <BotonAccion
            permitido={reserva.puedeMarcarNoAsistio && !procesando}
            motivo={reserva.motivoNoMarcarNoAsistio}
            onClick={() => onAsistencia(false)}
            onMotivo={setMotivo}
            className="boton-secundario px-2 sm:w-36"
          >
            <X size={18} strokeWidth={1.75} className="text-red-600" /> No asistió
          </BotonAccion>
          <BotonAccion
            permitido={reserva.puedeCambiarMesa && !procesando}
            motivo={reserva.motivoNoCambiarMesa}
            onClick={onCambiarMesa}
            onMotivo={setMotivo}
            className="boton-secundario px-2 sm:w-36"
          >
            <ArrowLeftRight size={18} strokeWidth={1.75} /> <span className="whitespace-nowrap">Cambiar mesa</span>
          </BotonAccion>
          <div className="col-span-3 sm:col-span-1">
            <BotonComprobante reserva={reserva} texto="Comprobante" className="w-full px-2 sm:w-36" />
          </div>
        </div>
      )}
    </li>
  )
}
