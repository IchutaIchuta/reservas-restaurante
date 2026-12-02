import { useState } from 'react'
import api, { mensajeError } from '../../../api/cliente.js'
import Modal from '../../../componentes/Modal.jsx'
import Alerta from '../../../componentes/Alerta.jsx'

const MOTIVOS_RAPIDOS = ['Sin mesas disponibles', 'Evento privado', 'Horario no disponible']

// Rechazar una reserva PENDIENTE: motivos rápidos o texto libre (5 a 200 caracteres)
export default function ModalRechazar({ reserva, onHecho, onCerrar }) {
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const largo = motivo.trim().length
  const errorMotivo = largo > 0 && largo < 5 ? 'El motivo debe tener al menos 5 caracteres' : ''

  async function enviar(e) {
    e.preventDefault()
    setError('')
    setEnviando(true)
    try {
      const { data } = await api.patch(`/reservas/${reserva.id}/rechazar`, { motivo: motivo.trim() })
      onHecho(data.mensaje)
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal abierto titulo={`Rechazar ${reserva.codigo}`} onCerrar={onCerrar}>
      <form onSubmit={enviar}>
        <p className="mb-4 text-sm text-texto-suave">
          {reserva.nombreContacto}, {reserva.horaInicio}.{' '}
          {reserva.origen === 'ONLINE' ? 'El cliente verá este motivo en Mis reservas.' : 'Avísale al cliente por teléfono.'}
        </p>
        <Alerta>{error}</Alerta>

        <p className="etiqueta">Motivos frecuentes</p>
        <div className="mb-4 flex flex-wrap gap-2">
          {MOTIVOS_RAPIDOS.map((texto) => (
            <button
              key={texto}
              type="button"
              onClick={() => setMotivo(texto)}
              aria-pressed={motivo === texto}
              className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                motivo === texto ? 'border-texto bg-texto text-white' : 'border-borde bg-white hover:border-acento hover:text-acento'
              }`}
            >
              {texto}
            </button>
          ))}
        </div>

        <label className="etiqueta" htmlFor="motivo-rechazo">
          Motivo
        </label>
        <textarea
          id="motivo-rechazo"
          rows={3}
          maxLength={200}
          className="campo resize-y"
          placeholder="Escribe el motivo o elige uno de arriba"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          aria-invalid={Boolean(errorMotivo)}
        />
        <div className="flex justify-between gap-2">
          <p className="error-campo">{errorMotivo}</p>
          <p className="ayuda-campo tabular-nums">{motivo.length}/200</p>
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCerrar} className="boton-secundario">
            Cancelar
          </button>
          <button type="submit" disabled={largo < 5 || enviando} className="boton-peligro">
            {enviando ? 'Rechazando...' : 'Rechazar reserva'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
