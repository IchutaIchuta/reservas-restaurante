import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CircleCheck } from 'lucide-react'
import api, { mensajeError } from '../../../api/cliente.js'
import Alerta from '../../../componentes/Alerta.jsx'
import CalendarioFechas from '../../../componentes/CalendarioFechas.jsx'
import GrillaHorarios from '../../../componentes/GrillaHorarios.jsx'
import Interruptor from '../../../componentes/Interruptor.jsx'
import SelectorMesas from '../../../componentes/SelectorMesas.jsx'
import SelectorPersonas from '../../../componentes/SelectorPersonas.jsx'
import { PATRON_CELULAR } from '../../../utils/reservas.js'
import { formatearDuracion, formatearFechaLarga, formatearPersonas } from '../../../utils/formato.js'

// Sección del formulario con su título
function Seccion({ titulo, children }) {
  return (
    <section className="tarjeta p-5 sm:p-6">
      <h2 className="mb-4 text-base">{titulo}</h2>
      {children}
    </section>
  )
}

// Recepción registra una reserva que llegó por teléfono (el cliente no tiene cuenta).
// Con "Asignar mesa ahora" se crea CONFIRMADA; si no, queda PENDIENTE en la bandeja.
export default function ReservaTelefonica() {
  const [parametros, setParametros] = useState(null)
  const [error, setError] = useState('')

  const [nombre, setNombre] = useState('')
  const [celular, setCelular] = useState('')
  const [tocado, setTocado] = useState({ nombre: false, celular: false })
  const [fecha, setFecha] = useState(null)
  const [personas, setPersonas] = useState(2)
  const [hora, setHora] = useState(null)
  const [observacion, setObservacion] = useState('')
  const [asignarMesa, setAsignarMesa] = useState(false)
  const [mesaId, setMesaId] = useState(null)

  const [disponibilidad, setDisponibilidad] = useState(null)
  const [mesas, setMesas] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [creada, setCreada] = useState(null)

  useEffect(() => {
    api
      .get('/reservas/parametros')
      .then(({ data }) => setParametros(data))
      .catch((e) => setError(mensajeError(e)))
  }, [])

  // Horarios: se cargan al elegir fecha y al cambiar personas
  useEffect(() => {
    if (!fecha) return
    let vigente = true
    setHora(null)
    setDisponibilidad(null)
    api
      .get('/reservas/disponibilidad', { params: { fecha, personas } })
      .then(({ data }) => vigente && setDisponibilidad(data))
      .catch((e) => vigente && setError(mensajeError(e)))
    return () => {
      vigente = false
    }
  }, [fecha, personas])

  // Mesas: solo si se pidió asignar mesa y ya hay horario
  useEffect(() => {
    setMesaId(null)
    setMesas(null)
    if (!asignarMesa || !hora) return
    let vigente = true
    api
      .get('/reservas/mesas', { params: { fecha, horaInicio: hora.hora, personas } })
      .then(({ data }) => vigente && setMesas(data))
      .catch((e) => vigente && setError(mensajeError(e)))
    return () => {
      vigente = false
    }
  }, [asignarMesa, hora, fecha, personas])

  const errorNombre = nombre.trim().length < 2 ? 'Escribe el nombre de quien reserva' : ''
  const errorCelular = !PATRON_CELULAR.test(celular) ? 'El celular debe tener 8 dígitos y empezar con 6 o 7' : ''
  const listo = !errorNombre && !errorCelular && fecha && hora && (!asignarMesa || mesaId)

  async function enviar(e) {
    e.preventDefault()
    setTocado({ nombre: true, celular: true })
    if (!listo) return
    setError('')
    setEnviando(true)
    try {
      const { data } = await api.post('/reservas/telefonica', {
        nombreContacto: nombre.trim(),
        celular,
        fecha,
        horaInicio: hora.hora,
        personas,
        observacion: observacion.trim() || null,
        ...(asignarMesa ? { mesaId } : {}),
      })
      setCreada(data.reserva)
      window.scrollTo({ top: 0 })
    } catch (err) {
      setError(mensajeError(err))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setEnviando(false)
    }
  }

  function otraReserva() {
    setNombre('')
    setCelular('')
    setTocado({ nombre: false, celular: false })
    setFecha(null)
    setHora(null)
    setObservacion('')
    setAsignarMesa(false)
    setCreada(null)
    setError('')
  }

  // ---------- Reserva registrada ----------
  if (creada) {
    const confirmada = creada.estado === 'CONFIRMADA'
    return (
      <div className="max-w-2xl">
        <div className="tarjeta p-6 text-center sm:p-10">
          <CircleCheck size={40} strokeWidth={1.5} className="mx-auto mb-3 text-green-600" />
          <h1 className="text-xl font-semibold">
            {confirmada ? `Reserva confirmada en la mesa ${creada.mesa.numero}` : 'Reserva registrada como pendiente'}
          </h1>
          <p className="mt-1 text-sm text-texto-suave">
            {confirmada ? 'Díctale el código al cliente.' : 'Asígnale una mesa desde la bandeja de reservas.'}
          </p>
          <p className="mt-6 text-sm text-texto-suave">Código</p>
          <p className="text-3xl font-semibold tracking-wide tabular-nums">{creada.codigo}</p>
          <p className="mt-4 text-sm">
            {creada.nombreContacto}, <span className="tabular-nums">{creada.celularContacto}</span>
          </p>
          <p className="text-sm first-letter:uppercase">
            {formatearFechaLarga(creada.fecha)}, de {creada.horaInicio} a {creada.horaFin}, {formatearPersonas(creada.personas)}
          </p>
          <div className="mt-8 flex flex-col-reverse justify-center gap-2 sm:flex-row">
            <button onClick={otraReserva} className="boton-secundario">Registrar otra</button>
            <Link to="/reservas-del-dia" className="boton-primario">Ir a la bandeja</Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={enviar} className="max-w-3xl space-y-4 pb-4" noValidate>
      <div>
        <h1 className="titulo-pagina mb-1">Nueva reserva telefónica</h1>
        <p className="text-sm text-texto-suave">Para clientes que llaman al restaurante. No necesitan cuenta.</p>
      </div>

      <Alerta>{error}</Alerta>

      {!parametros ? (
        !error && <p className="text-sm text-texto-suave">Cargando...</p>
      ) : (
        <>
          <Seccion titulo="Quién reserva">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="etiqueta" htmlFor="nombre">Nombre</label>
                <input
                  id="nombre"
                  className="campo"
                  maxLength={120}
                  autoComplete="off"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  onBlur={() => setTocado((t) => ({ ...t, nombre: true }))}
                  aria-invalid={tocado.nombre && Boolean(errorNombre)}
                />
                {tocado.nombre && <p className="error-campo">{errorNombre}</p>}
              </div>
              <div>
                <label className="etiqueta" htmlFor="celular">Celular</label>
                <input
                  id="celular"
                  className="campo tabular-nums"
                  inputMode="numeric"
                  maxLength={8}
                  autoComplete="off"
                  placeholder="71234567"
                  value={celular}
                  onChange={(e) => setCelular(e.target.value.replace(/\D/g, ''))}
                  onBlur={() => setTocado((t) => ({ ...t, celular: true }))}
                  aria-invalid={tocado.celular && Boolean(errorCelular)}
                />
                {tocado.celular && celular && errorCelular ? (
                  <p className="error-campo">{errorCelular}</p>
                ) : (
                  <p className="ayuda-campo">Solo se permite una reserva por día con el mismo celular.</p>
                )}
              </div>
            </div>
          </Seccion>

          <Seccion titulo="Fecha y personas">
            <div className="grid gap-8 sm:grid-cols-[auto_1fr]">
              <CalendarioFechas minima={parametros.hoy} maxima={parametros.fechaMaxima} valor={fecha} onCambiar={setFecha} />
              <div>
                <p className="etiqueta">Personas</p>
                <SelectorPersonas valor={personas} onCambiar={setPersonas} maximo={parametros.personasMaximas} />
                <p className="ayuda-campo mt-2">Hasta {parametros.personasMaximas} personas (la mesa más grande).</p>
              </div>
            </div>
          </Seccion>

          <Seccion titulo="Horario">
            {!fecha ? (
              <p className="text-sm text-texto-suave">Elige primero la fecha.</p>
            ) : !disponibilidad ? (
              <p className="text-sm text-texto-suave">Buscando horarios...</p>
            ) : (
              <>
                <p className="mb-4 text-sm text-texto-suave first-letter:uppercase">
                  {formatearFechaLarga(fecha)}, {formatearPersonas(personas)}. La mesa queda reservada por{' '}
                  {formatearDuracion(disponibilidad.duracionTurnoMin)}.
                </p>
                <GrillaHorarios horarios={disponibilidad.horarios} hora={hora} onElegir={setHora} />
              </>
            )}
          </Seccion>

          <Seccion titulo="Mesa y observación">
            <Interruptor activo={asignarMesa} onCambiar={setAsignarMesa}>
              Asignar mesa ahora
            </Interruptor>
            <p className="ayuda-campo mt-1">
              {asignarMesa
                ? 'La reserva se registra confirmada con la mesa elegida.'
                : 'Sin mesa, la reserva queda pendiente en la bandeja.'}
            </p>

            {asignarMesa && (
              <div className="mt-4">
                {!hora ? (
                  <p className="text-sm text-texto-suave">Elige el horario para ver las mesas libres.</p>
                ) : !mesas ? (
                  <p className="text-sm text-texto-suave">Cargando mesas...</p>
                ) : (
                  <SelectorMesas mesas={mesas} seleccionada={mesaId} onElegir={setMesaId} />
                )}
              </div>
            )}

            <label className="etiqueta mt-5" htmlFor="observacion">
              Observación <span className="font-normal text-texto-suave">(opcional)</span>
            </label>
            <textarea
              id="observacion"
              rows={2}
              maxLength={200}
              className="campo resize-y"
              placeholder="Por ejemplo: llega con un bebé, prefiere terraza"
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
            />
            <p className="ayuda-campo text-right tabular-nums">{observacion.length}/200</p>
          </Seccion>

          {/* Barra de envío: queda visible al final de la pantalla */}
          <div className="tarjeta sticky bottom-3 flex flex-col gap-3 p-4 shadow-md sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-texto-suave">
              {!fecha || !hora
                ? 'Falta elegir fecha y horario.'
                : asignarMesa && !mesaId
                  ? 'Falta elegir la mesa.'
                  : `${hora.hora} a ${hora.horaFin}, ${formatearPersonas(personas)}${asignarMesa ? `, mesa ${mesas?.find((m) => m.id === mesaId)?.numero}` : ''}`}
            </p>
            <button type="submit" disabled={enviando} className="boton-primario">
              {enviando ? 'Registrando...' : asignarMesa ? 'Registrar y confirmar' : 'Registrar como pendiente'}
            </button>
          </div>
        </>
      )}
    </form>
  )
}
