import { useCallback, useEffect, useState } from 'react'
import api, { mensajeError } from '../../../api/cliente.js'
import Modal from '../../../componentes/Modal.jsx'
import Alerta from '../../../componentes/Alerta.jsx'
import SelectorMesas from '../../../componentes/SelectorMesas.jsx'
import { formatearFechaLarga, formatearPersonas } from '../../../utils/formato.js'

// Confirmar una reserva PENDIENTE (modo "confirmar") o cambiar la mesa de una CONFIRMADA (modo "cambiar"):
// resumen de la reserva + cuadrícula de mesas con su estado para ese horario.
export default function ModalElegirMesa({ reserva, modo, onHecho, onCerrar }) {
  const [mesas, setMesas] = useState(null)
  const [elegida, setElegida] = useState(null)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const cambiando = modo === 'cambiar'

  const cargar = useCallback(async () => {
    try {
      const { data } = await api.get(`/reservas/${reserva.id}/mesas`)
      setMesas(data)
    } catch (e) {
      setError(mensajeError(e))
    }
  }, [reserva.id])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function enviar() {
    setError('')
    setEnviando(true)
    try {
      const ruta = cambiando ? 'cambiar-mesa' : 'confirmar'
      const { data } = await api.patch(`/reservas/${reserva.id}/${ruta}`, { mesaId: elegida })
      onHecho(data.mensaje)
    } catch (e) {
      setError(mensajeError(e))
      // Otra persona pudo ocupar la mesa mientras tanto: se recargan los estados
      if (e.response?.status === 409) {
        setElegida(null)
        cargar()
      }
    } finally {
      setEnviando(false)
    }
  }

  const mesaElegida = mesas?.find((m) => m.id === elegida)

  return (
    <Modal
      abierto
      titulo={cambiando ? `Cambiar mesa de ${reserva.codigo}` : `Confirmar ${reserva.codigo}`}
      onCerrar={onCerrar}
      ancho="max-w-3xl"
    >
      {/* Resumen de la reserva */}
      <div className="mb-5 flex flex-wrap items-baseline gap-x-6 gap-y-1 rounded-lg bg-slate-50 px-4 py-3 text-sm">
        <span className="text-lg font-semibold tabular-nums">
          {reserva.horaInicio}–{reserva.horaFin}
        </span>
        <span className="font-medium">{reserva.nombreContacto}</span>
        <span>{formatearPersonas(reserva.personas)}</span>
        <span className="text-texto-suave first-letter:uppercase">{formatearFechaLarga(reserva.fecha)}</span>
        {reserva.observacion && <span className="w-full text-texto-suave">“{reserva.observacion}”</span>}
      </div>

      <Alerta>{error}</Alerta>

      {!mesas ? (
        !error && <p className="text-sm text-texto-suave">Cargando mesas...</p>
      ) : (
        <SelectorMesas mesas={mesas} seleccionada={elegida} onElegir={setElegida} />
      )}

      <div className="sticky bottom-0 -mx-5 -mb-5 mt-5 flex flex-col-reverse gap-2 border-t border-borde bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-texto-suave" aria-live="polite">
          {mesaElegida
            ? `Mesa ${mesaElegida.numero}, ${mesaElegida.ubicacion}, para ${formatearPersonas(mesaElegida.capacidad)}`
            : 'Toca una mesa libre'}
        </p>
        <div className="flex gap-2">
          <button onClick={onCerrar} className="boton-secundario flex-1 sm:flex-none">
            Cancelar
          </button>
          <button onClick={enviar} disabled={!elegida || enviando} className="boton-primario flex-1 sm:flex-none">
            {enviando ? 'Guardando...' : cambiando ? 'Cambiar mesa' : 'Confirmar'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
