import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Save } from 'lucide-react'
import api, { mensajeError } from '../api/cliente.js'
import { useConfiguracion } from '../contexto/ConfiguracionContext.jsx'
import Alerta from '../componentes/Alerta.jsx'

// "11:30" → 690 minutos desde la medianoche
function aMinutos(hora) {
  const [h, m] = hora.split(':').map(Number)
  return h * 60 + m
}

// Reglas de cada campo numérico (las mismas que valida el backend)
function entero(min, max) {
  return {
    valueAsNumber: true,
    required: 'Este campo es obligatorio',
    validate: (v) => Number.isInteger(v) || 'Debe ser un número entero',
    min: { value: min, message: `Mínimo ${min}` },
    max: { value: max, message: `Máximo ${max}` },
  }
}

// Bloque del formulario con título y descripción
function Seccion({ titulo, descripcion, children }) {
  return (
    <section className="tarjeta p-5 sm:p-6">
      <h2 className="text-base font-semibold">{titulo}</h2>
      <p className="mb-5 mt-1 text-sm text-texto-suave">{descripcion}</p>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  )
}

// Campo con etiqueta, ayuda y error
function Campo({ id, etiqueta, ayuda, error, className = '', children }) {
  return (
    <div className={className}>
      <label className="etiqueta" htmlFor={id}>{etiqueta}</label>
      {children}
      {error ? <p className="error-campo">{error.message}</p> : ayuda && <p className="ayuda-campo">{ayuda}</p>}
    </div>
  )
}

export default function Configuracion() {
  const { setConfiguracion } = useConfiguracion()
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const {
    register,
    handleSubmit,
    reset,
    getValues,
    formState: { errors, isSubmitting, isDirty },
  } = useForm()

  useEffect(() => {
    api
      .get('/configuracion')
      .then(({ data }) => reset(data))
      .catch((e) => setError(mensajeError(e)))
      .finally(() => setCargando(false))
  }, [reset])

  async function onSubmit(datos) {
    setError('')
    setMensaje('')
    try {
      const { id: _id, actualizadoEn: _fecha, ...cuerpo } = datos
      const { data } = await api.put('/configuracion', cuerpo)
      reset(data)
      setConfiguracion(data) // actualiza el nombre en el menú al instante
      setMensaje('Configuración guardada')
    } catch (e) {
      setError(mensajeError(e))
    }
  }

  if (cargando) return <p className="text-sm text-texto-suave">Cargando configuración...</p>

  return (
    <div className="max-w-3xl">
      <h1 className="titulo-pagina">Configuración</h1>
      <p className="mb-6 mt-1 text-sm text-texto-suave">
        Datos del restaurante y reglas que se aplican a las reservas y al inicio de sesión.
      </p>

      <Alerta tipo="exito">{mensaje}</Alerta>
      <Alerta>{error}</Alerta>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Seccion titulo="Datos del restaurante" descripcion="Se muestra en el menú y en la pantalla de inicio de sesión.">
          <Campo id="nombreRestaurante" etiqueta="Nombre del restaurante" error={errors.nombreRestaurante} className="sm:col-span-2">
            <input
              id="nombreRestaurante"
              className="campo"
              {...register('nombreRestaurante', {
                required: 'El nombre es obligatorio',
                maxLength: { value: 100, message: 'Máximo 100 caracteres' },
                validate: (v) => v.trim() !== '' || 'El nombre es obligatorio',
              })}
            />
          </Campo>
        </Seccion>

        <Seccion titulo="Horario y turnos" descripcion="Cada reserva ocupa la mesa durante un turno completo, que debe terminar antes del cierre.">
          <Campo id="horaApertura" etiqueta="Hora de apertura" error={errors.horaApertura}>
            <input id="horaApertura" type="time" className="campo" {...register('horaApertura', { required: 'Indica la hora de apertura' })} />
          </Campo>
          <Campo id="horaCierre" etiqueta="Hora de cierre" error={errors.horaCierre}>
            <input
              id="horaCierre"
              type="time"
              className="campo"
              {...register('horaCierre', {
                required: 'Indica la hora de cierre',
                validate: (cierre) =>
                  !getValues('horaApertura') ||
                  aMinutos(cierre) > aMinutos(getValues('horaApertura')) ||
                  'Debe ser posterior a la hora de apertura',
              })}
            />
          </Campo>
          <Campo id="duracionTurnoMin" etiqueta="Duración del turno (minutos)" ayuda="Entre 30 y 240." error={errors.duracionTurnoMin}>
            <input
              id="duracionTurnoMin"
              type="number"
              className="campo"
              {...register('duracionTurnoMin', {
                ...entero(30, 240),
                validate: (v) => {
                  if (!Number.isInteger(v)) return 'Debe ser un número entero'
                  const { horaApertura, horaCierre } = getValues()
                  if (!horaApertura || !horaCierre) return true
                  const horario = aMinutos(horaCierre) - aMinutos(horaApertura)
                  return horario <= 0 || v <= horario || `No cabe en el horario de atención (${horario} min)`
                },
              })}
            />
          </Campo>
        </Seccion>

        <Seccion titulo="Reglas de reserva" descripcion="Límites para crear, cancelar y atender las reservas.">
          <Campo id="diasMaximosReserva" etiqueta="Días máximos de anticipación" ayuda="Hasta cuántos días adelante se puede reservar (1 a 90)." error={errors.diasMaximosReserva}>
            <input id="diasMaximosReserva" type="number" className="campo" {...register('diasMaximosReserva', entero(1, 90))} />
          </Campo>
          <Campo id="anticipacionMinimaMin" etiqueta="Anticipación mínima (minutos)" ayuda="Para reservar el mismo día (1 a 1440)." error={errors.anticipacionMinimaMin}>
            <input id="anticipacionMinimaMin" type="number" className="campo" {...register('anticipacionMinimaMin', entero(1, 1440))} />
          </Campo>
          <Campo id="anticipacionCancelacionMin" etiqueta="Cancelación hasta (minutos antes)" ayuda="El cliente puede cancelar hasta este tiempo antes (1 a 2880)." error={errors.anticipacionCancelacionMin}>
            <input id="anticipacionCancelacionMin" type="number" className="campo" {...register('anticipacionCancelacionMin', entero(1, 2880))} />
          </Campo>
          <Campo id="toleranciaMin" etiqueta="Tolerancia de llegada (minutos)" ayuda="Después se puede marcar No asistió (1 a 60)." error={errors.toleranciaMin}>
            <input id="toleranciaMin" type="number" className="campo" {...register('toleranciaMin', entero(1, 60))} />
          </Campo>
        </Seccion>

        <Seccion titulo="Seguridad" descripcion="Se aplica cuando alguien falla 3 veces la contraseña al iniciar sesión.">
          <Campo id="minutosBloqueo" etiqueta="Minutos de bloqueo" ayuda="Entre 1 y 60." error={errors.minutosBloqueo}>
            <input id="minutosBloqueo" type="number" className="campo" {...register('minutosBloqueo', entero(1, 60))} />
          </Campo>
        </Seccion>

        <div className="flex justify-end">
          <button type="submit" className="boton-primario w-full sm:w-auto" disabled={isSubmitting || !isDirty}>
            <Save size={18} strokeWidth={1.75} />
            {isSubmitting ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </div>
  )
}
