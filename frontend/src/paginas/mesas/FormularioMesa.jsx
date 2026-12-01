import { useState } from 'react'
import { useForm } from 'react-hook-form'
import api, { mensajeError } from '../../api/cliente.js'
import Alerta from '../../componentes/Alerta.jsx'

// Reglas de los campos numéricos (las mismas que valida el backend)
function entero(nombre, min, max) {
  return {
    valueAsNumber: true,
    required: `${nombre} es obligatorio`,
    validate: (v) => Number.isInteger(v) || `${nombre} debe ser un número entero`,
    min: { value: min, message: `Mínimo ${min}` },
    max: { value: max, message: `Máximo ${max}` },
  }
}

// Formulario para crear o editar una mesa. mesa = null → crear
export default function FormularioMesa({ mesa, ubicaciones, onGuardado, onCancelar }) {
  const editando = Boolean(mesa)
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: 'onChange', // valida mientras se escribe
    defaultValues: {
      numero: mesa?.numero ?? '',
      capacidad: mesa?.capacidad ?? '',
      ubicacion: mesa?.ubicacion ?? '',
    },
  })

  async function onSubmit(datos) {
    setError('')
    const cuerpo = { ...datos, ubicacion: datos.ubicacion.trim() }
    try {
      const { data } = editando
        ? await api.patch(`/mesas/${mesa.id}`, cuerpo)
        : await api.post('/mesas', cuerpo)
      onGuardado(data)
    } catch (e) {
      setError(mensajeError(e))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <Alerta>{error}</Alerta>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="etiqueta" htmlFor="numero">Número de mesa</label>
          <input
            id="numero"
            type="number"
            inputMode="numeric"
            className="campo"
            {...register('numero', entero('El número', 1, 999))}
          />
          {errors.numero ? <p className="error-campo">{errors.numero.message}</p> : <p className="ayuda-campo">No puede repetirse.</p>}
        </div>
        <div>
          <label className="etiqueta" htmlFor="capacidad">Capacidad (personas)</label>
          <input
            id="capacidad"
            type="number"
            inputMode="numeric"
            className="campo"
            {...register('capacidad', entero('La capacidad', 1, 20))}
          />
          {errors.capacidad ? <p className="error-campo">{errors.capacidad.message}</p> : <p className="ayuda-campo">De 1 a 20.</p>}
        </div>
      </div>

      <div>
        <label className="etiqueta" htmlFor="ubicacion">Ubicación</label>
        <input
          id="ubicacion"
          list="ubicaciones-existentes"
          className="campo"
          placeholder="Por ejemplo: Salón principal"
          {...register('ubicacion', {
            validate: (v) => v.trim() !== '' || 'La ubicación es obligatoria',
            maxLength: { value: 50, message: 'Máximo 50 caracteres' },
          })}
        />
        {/* Sugerencias con las ubicaciones que ya existen */}
        <datalist id="ubicaciones-existentes">
          {ubicaciones.map((u) => (
            <option key={u} value={u} />
          ))}
        </datalist>
        {errors.ubicacion ? (
          <p className="error-campo">{errors.ubicacion.message}</p>
        ) : (
          <p className="ayuda-campo">Elige una existente o escribe una nueva.</p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancelar} className="boton-secundario">
          Cancelar
        </button>
        <button type="submit" disabled={isSubmitting} className="boton-primario">
          {isSubmitting ? 'Guardando...' : editando ? 'Guardar cambios' : 'Crear mesa'}
        </button>
      </div>
    </form>
  )
}
