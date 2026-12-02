import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, CircleCheck } from 'lucide-react'
import api, { mensajeError } from '../../api/cliente.js'
import { useAuth } from '../../contexto/AuthContext.jsx'
import Alerta from '../../componentes/Alerta.jsx'
import CalendarioFechas from '../../componentes/CalendarioFechas.jsx'
import GrillaHorarios from '../../componentes/GrillaHorarios.jsx'
import SelectorPersonas from '../../componentes/SelectorPersonas.jsx'
import { formatearDuracion, formatearFechaLarga, formatearPersonas } from '../../utils/formato.js'

const PASOS = ['Fecha y personas', 'Horario', 'Confirmar']

// Indicador de pasos (es una secuencia real, por eso lleva números)
function IndicadorPasos({ paso }) {
  return (
    <ol className="mb-6 flex items-center gap-2 text-sm">
      {PASOS.map((nombre, i) => {
        const numero = i + 1
        const hecho = paso > numero
        const actual = paso === numero
        return (
          <li key={nombre} className="flex flex-1 items-center gap-2" aria-current={actual ? 'step' : undefined}>
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                hecho ? 'bg-acento text-white' : actual ? 'border-2 border-acento text-acento' : 'border border-borde bg-white text-texto-suave'
              }`}
            >
              {hecho ? <Check size={14} strokeWidth={2.5} /> : numero}
            </span>
            <span className={`hidden sm:inline ${actual ? 'font-medium text-texto' : 'text-texto-suave'}`}>{nombre}</span>
            {numero < PASOS.length && <span className="h-px flex-1 bg-borde" aria-hidden="true" />}
          </li>
        )
      })}
    </ol>
  )
}

export default function NuevaReserva() {
  const { usuario } = useAuth()
  const [paso, setPaso] = useState(1)
  const [parametros, setParametros] = useState(null)
  const [error, setError] = useState('')

  // Datos de la reserva
  const [fecha, setFecha] = useState(null)
  const [personas, setPersonas] = useState(2)
  const [hora, setHora] = useState(null)
  const [observacion, setObservacion] = useState('')

  // Paso 2
  const [disponibilidad, setDisponibilidad] = useState(null)
  const [cargandoHorarios, setCargandoHorarios] = useState(false)

  // Paso 4
  const [enviando, setEnviando] = useState(false)
  const [creada, setCreada] = useState(null)

  // Límites (hoy, fecha máxima y personas) calculados por el servidor en la hora de Bolivia
  useEffect(() => {
    api
      .get('/reservas/parametros')
      .then(({ data }) => {
        setParametros(data)
        setPersonas((p) => Math.min(p, Math.max(1, data.personasMaximas)))
      })
      .catch((e) => setError(mensajeError(e)))
  }, [])

  async function irAHorarios() {
    setError('')
    setHora(null)
    setDisponibilidad(null)
    setCargandoHorarios(true)
    setPaso(2)
    try {
      const { data } = await api.get('/reservas/disponibilidad', { params: { fecha, personas } })
      setDisponibilidad(data)
    } catch (e) {
      setError(mensajeError(e))
    } finally {
      setCargandoHorarios(false)
    }
  }

  async function enviar() {
    setError('')
    setEnviando(true)
    try {
      const { data } = await api.post('/reservas', { fecha, horaInicio: hora.hora, personas, observacion: observacion.trim() || null })
      setCreada(data)
      setPaso(4)
    } catch (e) {
      setError(mensajeError(e))
    } finally {
      setEnviando(false)
    }
  }

  function empezarDeNuevo() {
    setPaso(1)
    setFecha(null)
    setHora(null)
    setObservacion('')
    setCreada(null)
    setError('')
  }

  // ---------- Paso 4: reserva enviada ----------
  if (paso === 4 && creada) {
    return (
      <div className="max-w-2xl">
        <div className="tarjeta p-6 text-center sm:p-10">
          <CircleCheck size={40} strokeWidth={1.5} className="mx-auto mb-3 text-green-600" />
          <h1 className="text-xl font-semibold">Reserva enviada, pendiente de confirmación</h1>
          <p className="mt-1 text-sm text-texto-suave">
            El restaurante revisará tu reserva y te asignará una mesa. Puedes ver su estado en Mis reservas.
          </p>
          <p className="mt-6 text-sm text-texto-suave">Código de tu reserva</p>
          <p className="text-3xl font-semibold tracking-wide tabular-nums">{creada.codigo}</p>
          <p className="mt-4 text-sm first-letter:uppercase">
            {formatearFechaLarga(creada.fecha)}, de {creada.horaInicio} a {creada.horaFin}, {formatearPersonas(creada.personas)}
          </p>
          <div className="mt-8 flex flex-col-reverse justify-center gap-2 sm:flex-row">
            <button onClick={empezarDeNuevo} className="boton-secundario">Hacer otra reserva</button>
            <Link to="/mis-reservas" className="boton-primario">Ver mis reservas</Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl">
      <h1 className="titulo-pagina mb-1">Nueva reserva</h1>
      <p className="mb-6 text-sm text-texto-suave">Reservas la mesa; los platos se piden en el restaurante.</p>

      <IndicadorPasos paso={paso} />
      <Alerta>{error}</Alerta>

      {!parametros ? (
        !error && <p className="text-sm text-texto-suave">Cargando...</p>
      ) : paso === 1 ? (
        // ---------- Paso 1: fecha y personas ----------
        <div className="tarjeta p-5 sm:p-6">
          <div className="grid gap-8 sm:grid-cols-[auto_1fr]">
            <div>
              <h2 className="mb-3 text-base">¿Qué día?</h2>
              <CalendarioFechas minima={parametros.hoy} maxima={parametros.fechaMaxima} valor={fecha} onCambiar={setFecha} />
              <p className="ayuda-campo mt-2">Puedes reservar desde hoy hasta {parametros.diasMaximosReserva} días adelante.</p>
            </div>
            <div>
              <h2 className="mb-3 text-base">¿Cuántas personas?</h2>
              <SelectorPersonas valor={personas} onCambiar={setPersonas} maximo={parametros.personasMaximas} />
              <p className="ayuda-campo mt-2">
                Hasta {parametros.personasMaximas} personas por reserva. Para grupos más grandes, comunícate con el restaurante.
              </p>

              {fecha && (
                <p className="mt-6 rounded-lg bg-slate-50 p-3 text-sm first-letter:uppercase">
                  {formatearFechaLarga(fecha)}, {formatearPersonas(personas)}
                </p>
              )}
            </div>
          </div>
          <div className="mt-6 flex justify-end border-t border-borde pt-4">
            <button onClick={irAHorarios} disabled={!fecha} className="boton-primario">
              Ver horarios
            </button>
          </div>
        </div>
      ) : paso === 2 ? (
        // ---------- Paso 2: horario ----------
        <div className="tarjeta p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base first-letter:uppercase">
              {formatearFechaLarga(fecha)}, {formatearPersonas(personas)}
            </h2>
            <button onClick={() => setPaso(1)} className="enlace text-sm">Cambiar</button>
          </div>

          {cargandoHorarios ? (
            <p className="text-sm text-texto-suave">Buscando horarios...</p>
          ) : disponibilidad && (
            <>
              <Alerta tipo="aviso">{disponibilidad.aviso}</Alerta>
              {!disponibilidad.horarios.some((h) => h.disponible) && (
                <p className="mb-4 text-sm text-texto-suave">
                  No hay horarios disponibles ese día para {formatearPersonas(personas)}. Prueba con otra fecha.
                </p>
              )}
              <p className="mb-4 text-sm text-texto-suave">
                Elige la hora de llegada. La mesa queda reservada por {formatearDuracion(disponibilidad.duracionTurnoMin)}.
              </p>
              <GrillaHorarios
                horarios={disponibilidad.horarios}
                hora={hora}
                onElegir={setHora}
                bloqueada={Boolean(disponibilidad.aviso)}
              />
            </>
          )}

          <div className="mt-4 flex justify-between border-t border-borde pt-4">
            <button onClick={() => setPaso(1)} className="boton-secundario">Atrás</button>
            <button onClick={() => setPaso(3)} disabled={!hora} className="boton-primario">Continuar</button>
          </div>
        </div>
      ) : (
        // ---------- Paso 3: observación y resumen ----------
        <div className="tarjeta p-5 sm:p-6">
          <h2 className="mb-4 text-base">Revisa tu reserva</h2>
          <dl className="mb-6 divide-y divide-borde rounded-lg border border-borde text-sm">
            {[
              ['Fecha', <span className="inline-block first-letter:uppercase" key="f">{formatearFechaLarga(fecha)}</span>],
              ['Hora', `De ${hora.hora} a ${hora.horaFin}`],
              ['Personas', formatearPersonas(personas)],
              ['A nombre de', `${usuario.nombreCompleto}${usuario.celular ? `, ${usuario.celular}` : ''}`],
            ].map(([etiqueta, valor]) => (
              <div key={etiqueta} className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-texto-suave">{etiqueta}</dt>
                <dd className="text-right font-medium">{valor}</dd>
              </div>
            ))}
          </dl>

          <label className="etiqueta" htmlFor="observacion">
            Observación <span className="font-normal text-texto-suave">(opcional)</span>
          </label>
          <textarea
            id="observacion"
            rows={3}
            maxLength={200}
            className="campo resize-y"
            placeholder="Por ejemplo: es un cumpleaños, necesitamos una silla para bebé"
            value={observacion}
            onChange={(e) => setObservacion(e.target.value)}
          />
          <p className="ayuda-campo text-right tabular-nums">{observacion.length}/200</p>

          <p className="mt-4 text-sm text-texto-suave">
            Tu reserva quedará pendiente hasta que el restaurante la confirme y te asigne una mesa.
          </p>

          <div className="mt-4 flex justify-between border-t border-borde pt-4">
            <button onClick={() => setPaso(2)} className="boton-secundario">Atrás</button>
            <button onClick={enviar} disabled={enviando} className="boton-primario">
              {enviando ? 'Enviando...' : 'Enviar reserva'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
