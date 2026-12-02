import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CalendarPlus } from 'lucide-react'
import api, { mensajeError } from '../../api/cliente.js'
import Alerta from '../../componentes/Alerta.jsx'
import Pestanas from '../../componentes/Pestanas.jsx'
import ModalConfirmar from '../../componentes/ModalConfirmar.jsx'
import TarjetaReserva from './TarjetaReserva.jsx'
import BotonComprobante from '../../componentes/BotonComprobante.jsx'
import { formatearFechaLarga } from '../../utils/formato.js'

const PESTANAS = [
  { id: 'proximas', texto: 'Próximas' },
  { id: 'historial', texto: 'Historial' },
]

export default function MisReservas() {
  const [parametros, setParametros] = useSearchParams()
  const tipo = parametros.get('tipo') === 'historial' ? 'historial' : 'proximas'

  const [reservas, setReservas] = useState(null)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [aCancelar, setACancelar] = useState(null)
  const [cancelando, setCancelando] = useState(false)

  const cargar = useCallback(async () => {
    setError('')
    try {
      const { data } = await api.get('/reservas/mias', { params: { tipo } })
      setReservas(data)
    } catch (e) {
      setError(mensajeError(e))
    }
  }, [tipo])

  useEffect(() => {
    setReservas(null)
    cargar()
  }, [cargar])

  async function cancelar() {
    setError('')
    setCancelando(true)
    try {
      const { data } = await api.patch(`/reservas/${aCancelar.id}/cancelar`)
      setMensaje(data.mensaje)
      setTimeout(() => setMensaje(''), 4000)
      await cargar()
    } catch (e) {
      setError(mensajeError(e))
    } finally {
      setCancelando(false)
      setACancelar(null)
    }
  }

  // Comprobante (si está confirmada) y Cancelar, o el motivo por el que ya no se puede (solo en Próximas)
  function acciones(r) {
    if (tipo !== 'proximas') return null
    return (
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-texto-suave">{r.puedeCancelar ? '' : r.motivoNoCancelar}</p>
        <div className="flex flex-col-reverse gap-2 self-stretch sm:flex-row sm:self-auto">
        {r.estado === 'CONFIRMADA' && <BotonComprobante reserva={r} />}
        <button
          onClick={() => setACancelar(r)}
          disabled={!r.puedeCancelar}
          title={r.motivoNoCancelar ?? undefined}
          className="boton-secundario shrink-0 self-end whitespace-nowrap text-red-600 hover:bg-red-50 hover:text-red-700 disabled:hover:bg-white"
        >
          Cancelar reserva
        </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="titulo-pagina">Mis reservas</h1>
        <Link to="/reservas/nueva" className="boton-primario">
          <CalendarPlus size={18} strokeWidth={1.75} />
          Nueva reserva
        </Link>
      </div>

      <Pestanas
        pestanas={PESTANAS}
        activa={tipo}
        onCambiar={(id) => setParametros({ tipo: id }, { replace: true })}
        etiqueta="Mis reservas"
      />

      <Alerta tipo="exito">{mensaje}</Alerta>
      <Alerta>{error}</Alerta>

      <div role="tabpanel" id={`panel-${tipo}`} aria-labelledby={`pestana-${tipo}`}>
        {!reservas ? (
          !error && <p className="text-sm text-texto-suave">Cargando...</p>
        ) : reservas.length === 0 ? (
          <div className="tarjeta p-8 text-center">
            <p className="text-sm text-texto-suave">
              {tipo === 'proximas' ? 'No tienes reservas próximas.' : 'Todavía no tienes reservas anteriores.'}
            </p>
            {tipo === 'proximas' && (
              <Link to="/reservas/nueva" className="boton-primario mt-4">Reservar mesa</Link>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {reservas.map((r) => (
              <TarjetaReserva key={r.id} reserva={r} acciones={acciones(r)} />
            ))}
          </div>
        )}
      </div>

      <ModalConfirmar
        abierto={Boolean(aCancelar)}
        titulo="Cancelar reserva"
        mensaje={
          aCancelar
            ? `¿Cancelar la reserva ${aCancelar.codigo} del ${formatearFechaLarga(aCancelar.fecha)} a las ${aCancelar.horaInicio}? Esta acción no se puede deshacer.`
            : ''
        }
        textoConfirmar="Cancelar reserva"
        peligro
        cargando={cancelando}
        onConfirmar={cancelar}
        onCancelar={() => setACancelar(null)}
      />
    </div>
  )
}
