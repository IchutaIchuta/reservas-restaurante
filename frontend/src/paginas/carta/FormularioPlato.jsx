import { useState } from 'react'
import { useForm } from 'react-hook-form'
import api, { mensajeError } from '../../api/cliente.js'
import Alerta from '../../componentes/Alerta.jsx'
import ImagenPlato from '../../componentes/ImagenPlato.jsx'

// Misma regla que el backend: URL con http:// o https://
function esUrlValida(texto) {
  try {
    const url = new URL(texto)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

// Crear o editar un plato. plato = null → crear
// categorias: solo las activas (no se puede elegir una desactivada)
export default function FormularioPlato({ plato, categorias, categoriaInicial, onGuardado, onCancelar }) {
  const editando = Boolean(plato)
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: 'onChange',
    defaultValues: {
      categoriaId: plato?.categoriaId ?? categoriaInicial ?? '',
      nombre: plato?.nombre ?? '',
      descripcion: plato?.descripcion ?? '',
      precio: plato?.precio ?? '',
      imagenUrl: plato?.imagenUrl ?? '',
    },
  })

  const imagenUrl = watch('imagenUrl').trim()
  const descripcion = watch('descripcion')

  // Si el plato está en una categoría desactivada, se muestra igual en la lista para no perderla
  const categoriaActualInactiva = editando && !categorias.some((c) => c.id === plato.categoriaId)

  async function onSubmit(datos) {
    setError('')
    const cuerpo = {
      categoriaId: Number(datos.categoriaId),
      nombre: datos.nombre.trim(),
      descripcion: datos.descripcion.trim() || null,
      precio: datos.precio,
      imagenUrl: datos.imagenUrl.trim() || null,
    }
    try {
      const { data } = editando
        ? await api.patch(`/platos/${plato.id}`, cuerpo)
        : await api.post('/platos', cuerpo)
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
          placeholder="Por ejemplo: Pique macho"
          {...register('nombre', {
            validate: (v) => v.trim() !== '' || 'El nombre es obligatorio',
            maxLength: { value: 80, message: 'Máximo 80 caracteres' },
          })}
        />
        {errors.nombre ? <p className="error-campo">{errors.nombre.message}</p> : <p className="ayuda-campo">No puede repetirse.</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="etiqueta" htmlFor="categoriaId">Categoría</label>
          <select id="categoriaId" className="campo" {...register('categoriaId', { required: 'Elige una categoría' })}>
            <option value="">Elige una categoría</option>
            {categoriaActualInactiva && (
              <option value={plato.categoriaId} disabled>{plato.categoria?.nombre} (desactivada)</option>
            )}
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}</option>
            ))}
          </select>
          {errors.categoriaId && <p className="error-campo">{errors.categoriaId.message}</p>}
        </div>
        <div>
          <label className="etiqueta" htmlFor="precio">Precio (Bs)</label>
          <input
            id="precio"
            type="number"
            inputMode="decimal"
            step="0.01"
            className="campo tabular-nums"
            placeholder="0,00"
            {...register('precio', {
              valueAsNumber: true,
              required: 'El precio es obligatorio',
              validate: {
                numero: (v) => !Number.isNaN(v) || 'El precio es obligatorio',
                positivo: (v) => v > 0 || 'Debe ser mayor a 0',
                decimales: (v) => /^\d+(\.\d{1,2})?$/.test(String(v)) || 'Máximo 2 decimales',
              },
              max: { value: 99999.99, message: 'Máximo 99999,99' },
            })}
          />
          {errors.precio && <p className="error-campo">{errors.precio.message}</p>}
        </div>
      </div>

      <div>
        <label className="etiqueta" htmlFor="descripcion">
          Descripción <span className="font-normal text-texto-suave">(opcional)</span>
        </label>
        <textarea
          id="descripcion"
          rows={3}
          className="campo resize-y"
          placeholder="Ingredientes o acompañamientos"
          {...register('descripcion', { maxLength: { value: 255, message: 'Máximo 255 caracteres' } })}
        />
        {errors.descripcion ? (
          <p className="error-campo">{errors.descripcion.message}</p>
        ) : (
          <p className="ayuda-campo text-right tabular-nums">{descripcion.length}/255</p>
        )}
      </div>

      <div>
        <label className="etiqueta" htmlFor="imagenUrl">
          URL de la imagen <span className="font-normal text-texto-suave">(opcional)</span>
        </label>
        <div className="flex gap-3">
          <ImagenPlato
            key={imagenUrl}
            url={esUrlValida(imagenUrl) ? imagenUrl : null}
            nombre="Vista previa"
            className="h-[42px] w-[42px] shrink-0 rounded-lg border border-borde"
            tamanoIcono={18}
          />
          <input
            id="imagenUrl"
            type="url"
            inputMode="url"
            className="campo"
            placeholder="https://..."
            {...register('imagenUrl', {
              validate: (v) => v.trim() === '' || esUrlValida(v.trim()) || 'Debe ser una URL que empiece con http:// o https://',
              maxLength: { value: 500, message: 'Máximo 500 caracteres' },
            })}
          />
        </div>
        {errors.imagenUrl ? (
          <p className="error-campo">{errors.imagenUrl.message}</p>
        ) : (
          <p className="ayuda-campo">Si no pones una imagen, la carta muestra un recuadro neutro.</p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancelar} className="boton-secundario">Cancelar</button>
        <button type="submit" disabled={isSubmitting} className="boton-primario">
          {isSubmitting ? 'Guardando...' : editando ? 'Guardar cambios' : 'Crear plato'}
        </button>
      </div>
    </form>
  )
}
