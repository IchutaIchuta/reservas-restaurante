import { useState } from 'react'
import { useForm } from 'react-hook-form'
import api, { mensajeError } from '../../api/cliente.js'
import Alerta from '../../componentes/Alerta.jsx'

// Crear o editar una categoría. categoria = null → crear
export default function FormularioCategoria({ categoria, onGuardado, onCancelar }) {
  const editando = Boolean(categoria)
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: 'onChange',
    defaultValues: { nombre: categoria?.nombre ?? '', orden: categoria?.orden ?? '' },
  })

  async function onSubmit(datos) {
    setError('')
    const cuerpo = { nombre: datos.nombre.trim() }
    // Al crear, si el orden queda vacío la categoría va al final de la carta
    if (!Number.isNaN(datos.orden)) cuerpo.orden = datos.orden
    try {
      const { data } = editando
        ? await api.patch(`/categorias/${categoria.id}`, cuerpo)
        : await api.post('/categorias', cuerpo)
      onGuardado(data)
    } catch (e) {
      setError(mensajeError(e))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <Alerta>{error}</Alerta>

      <div>
        <label className="etiqueta" htmlFor="nombre">Nombre</label>
        <input
          id="nombre"
          className="campo"
          placeholder="Por ejemplo: Sopas"
          {...register('nombre', {
            validate: (v) => v.trim() !== '' || 'El nombre es obligatorio',
            maxLength: { value: 50, message: 'Máximo 50 caracteres' },
          })}
        />
        {errors.nombre ? <p className="error-campo">{errors.nombre.message}</p> : <p className="ayuda-campo">No puede repetirse.</p>}
      </div>

      <div>
        <label className="etiqueta" htmlFor="orden">Orden en la carta</label>
        <input
          id="orden"
          type="number"
          inputMode="numeric"
          className="campo sm:w-40"
          {...register('orden', {
            valueAsNumber: true,
            required: editando ? 'El orden es obligatorio' : false,
            validate: (v) => Number.isNaN(v) || Number.isInteger(v) || 'Debe ser un número entero',
            min: { value: 0, message: 'Mínimo 0' },
            max: { value: 999, message: 'Máximo 999' },
          })}
        />
        {errors.orden ? (
          <p className="error-campo">{errors.orden.message}</p>
        ) : (
          <p className="ayuda-campo">
            Las categorías con número menor aparecen primero.{!editando && ' Si lo dejas vacío, va al final.'}
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancelar} className="boton-secundario">Cancelar</button>
        <button type="submit" disabled={isSubmitting} className="boton-primario">
          {isSubmitting ? 'Guardando...' : editando ? 'Guardar cambios' : 'Crear categoría'}
        </button>
      </div>
    </form>
  )
}
