import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Phone, Search } from 'lucide-react'
import api, { mensajeError } from '../../../api/cliente.js'
import { useAuth } from '../../../contexto/AuthContext.jsx'
import Alerta from '../../../componentes/Alerta.jsx'
import { CONTADORES_RESERVA, sumarDiasAFecha } from '../../../utils/reservas.js'
import { formatearFechaLarga } from '../../../utils/formato.js'
import FilaReserva from './FilaReserva.jsx'
import ModalElegirMesa from './ModalElegirMesa.jsx'
import ModalRechazar from './ModalRechazar.jsx'

// Bandeja de reservas de un día: "Reservas del día" (RECEPCION) y "Reservas" (ADMIN) son esta misma página
export default function BandejaReservas() {
  const { usuario } = useAuth()
  const [hoy, setHoy] = useState(null) // lo da el backend (hora de Bolivia)
  const [fecha, setFecha] = useState(null)
  const [estado, setEstado] = useState('') // filtro por contador
  const [buscar, setBuscar] = useState('')

  const [reservas, setReservas] = useState([])
  const [resumen, setResumen] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [procesando, setProcesando] = useState(false)

  // Modales: { tipo: 'confirmar' | 'cambiar' | 'rechazar', reserva }
  const [modal, setModal] = useState(null)

  useEffect(() => {
    api
      .get('/reservas/parametros')
      .then(({ data }) => {
        setHoy(data.hoy)
        setFecha(data.hoy)
      })
      .catch((e) => setError(mensajeError(e)))
  }, [])

  const cargar = useCallback(async () => {
    if (!fecha) return
    setCargando(true)
    setError('')
    try {
      const params = { fecha }
      if (estado) params.estado = estado
      if (buscar.trim()) params.buscar = buscar.trim()
      const [lista, datosResumen] = await Promise.all([
        api.get('/reservas', { params }),
        api.get('/reservas/resumen', { params: { fecha } }),
      ])
      setReservas(lista.data)
      setResumen(datosResumen.data)
    } catch (e) {
      setError(mensajeError(e))
    } finally {
      setCargando(false)
    }
  }, [fecha, estado, buscar])

  // La búsqueda espera 300 ms para no consultar en cada tecla
  useEffect(() => {
    const espera = setTimeout(cargar, 300)
    return () => clearTimeout(espera)
  }, [cargar])

  function avisar(texto) {
    setMensaje(texto)
    setTimeout(() => setMensaje(''), 4000)
  }

  function terminarModal(texto) {
    setModal(null)
    avisar(texto)
    cargar()
  }

  async function marcarAsistencia(reserva, asistio) {
    setError('')
    setProcesando(true)
    try {
      const { data } = await api.patch(`/reservas/${reserva.id}/asistencia`, { asistio })
      avisar(data.mensaje)
      await cargar()
    } catch (e) {
      setError(mensajeError(e))
    } finally {
      setProcesando(false)
    }
  }

  const titulo = usuario.rol === 'ADMIN' ? 'Reservas' : 'Reservas del día'
  const esHoy = fecha === hoy

  return (
    <div className="max-w-5xl">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="titulo-pagina">{titulo}</h1>
        <Link to="/reservas/telefonica" className="boton-primario">
          <Phone size={18} strokeWidth={1.75} /> Nueva reserva telefónica
        </Link>
      </div>

      {/* Selector de fecha */}
      {fecha && (
        <div className="tarjeta mb-4 flex items-center gap-2 p-2">
          <button
            onClick={() => setFecha(sumarDiasAFecha(fecha, -1))}
            className="rounded-lg p-2 text-texto-suave transition-colors hover:bg-slate-100 hover:text-texto"
            aria-label="Día anterior"
          >
            <ChevronLeft size={20} />
          </button>
          <label className="relative flex-1 cursor-pointer text-center">
            <span className="block font-semibold first-letter:uppercase">{formatearFechaLarga(fecha)}</span>
            <span className="block text-xs text-texto-suave">
              {esHoy ? 'Hoy' : fecha === sumarDiasAFecha(hoy, 1) ? 'Mañana' : fecha === sumarDiasAFecha(hoy, -1) ? 'Ayer' : fecha.split('-').reverse().join('/')}
            </span>
            {/* Calendario nativo para saltar a cualquier fecha */}
            <input
              type="date"
              value={fecha}
              onChange={(e) => e.target.value && setFecha(e.target.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
              aria-label="Elegir fecha"
            />
          </label>
          <button
            onClick={() => setFecha(sumarDiasAFecha(fecha, 1))}
            className="rounded-lg p-2 text-texto-suave transition-colors hover:bg-slate-100 hover:text-texto"
            aria-label="Día siguiente"
          >
            <ChevronRight size={20} />
          </button>
          <button onClick={() => setFecha(hoy)} disabled={esHoy} className="boton-secundario px-3">
            Hoy
          </button>
        </div>
      )}

      {/* Contadores por estado: también filtran */}
      {resumen && (
        <div className="mb-4 grid grid-cols-3 gap-2 sm:grid-cols-6" role="group" aria-label="Filtrar por estado">
          {CONTADORES_RESERVA.map((c) => {
            const activo = estado === c.estado
            const cantidad = resumen.contadores[c.estado]
            return (
              <button
                key={c.estado}
                onClick={() => setEstado(activo ? '' : c.estado)}
                aria-pressed={activo}
                className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  activo ? 'border-texto bg-texto text-white' : 'border-borde bg-white hover:border-acento/50'
                }`}
              >
                <span className={`block text-xl font-semibold tabular-nums ${!activo && cantidad === 0 ? 'text-slate-300' : ''}`}>
                  {cantidad}
                </span>
                <span className={`block text-xs ${activo ? 'text-slate-300' : 'text-texto-suave'}`}>{c.texto}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* Buscador */}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:w-80">
          <Search size={18} strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="campo pl-10"
            placeholder="Buscar por código, nombre o celular"
            aria-label="Buscar por código, nombre o celular"
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            maxLength={120}
          />
        </div>
        {estado && (
          <button onClick={() => setEstado('')} className="enlace self-start text-sm sm:self-auto">
            Ver todos los estados
          </button>
        )}
      </div>

      <Alerta tipo="exito">{mensaje}</Alerta>
      <Alerta>{error}</Alerta>

      {cargando && reservas.length === 0 ? (
        <p className="text-sm text-texto-suave">Cargando...</p>
      ) : reservas.length === 0 ? (
        <div className="tarjeta p-8 text-center text-sm text-texto-suave">
          {buscar.trim() || estado
            ? 'Ninguna reserva coincide con el filtro.'
            : `No hay reservas para ${esHoy ? 'hoy' : 'este día'}.`}
        </div>
      ) : (
        <ul className="space-y-3">
          {reservas.map((r) => (
            <FilaReserva
              key={r.id}
              reserva={r}
              procesando={procesando}
              onConfirmar={() => setModal({ tipo: 'confirmar', reserva: r })}
              onCambiarMesa={() => setModal({ tipo: 'cambiar', reserva: r })}
              onRechazar={() => setModal({ tipo: 'rechazar', reserva: r })}
              onAsistencia={(asistio) => marcarAsistencia(r, asistio)}
            />
          ))}
        </ul>
      )}

      {modal?.tipo === 'rechazar' && (
        <ModalRechazar reserva={modal.reserva} onHecho={terminarModal} onCerrar={() => setModal(null)} />
      )}
      {(modal?.tipo === 'confirmar' || modal?.tipo === 'cambiar') && (
        <ModalElegirMesa reserva={modal.reserva} modo={modal.tipo} onHecho={terminarModal} onCerrar={() => setModal(null)} />
      )}
    </div>
  )
}
