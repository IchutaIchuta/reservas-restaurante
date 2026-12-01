import { useState } from 'react'
import { useForm } from 'react-hook-form'
import api, { mensajeError } from '../../api/cliente.js'
import Alerta from '../../componentes/Alerta.jsx'
import BarraFortaleza from '../../componentes/BarraFortaleza.jsx'
import { evaluarFortaleza } from '../../utils/fortalezaContrasena.js'

// Formulario para crear personal o editar un usuario existente.
// usuario = null → crear | usuario = {...} → editar
export default function FormularioUsuario({ usuario, esMiCuenta, onGuardado, onCancelar }) {
  const editando = Boolean(usuario)
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      nombreCompleto: usuario?.nombreCompleto ?? '',
      correo: usuario?.correo ?? '',
      celular: usuario?.celular ?? '',
      rol: usuario?.rol ?? 'RECEPCION',
      password: '',
    },
  })
  const password = watch('password')

  async function onSubmit(datos) {
    setError('')
    const cuerpo = { ...datos }
    if (editando && !cuerpo.password) delete cuerpo.password // vacío = no cambiar
    if (esMiCuenta) delete cuerpo.rol // nadie cambia su propio rol

    try {
      const { data } = editando
        ? await api.patch(`/usuarios/${usuario.id}`, cuerpo)
        : await api.post('/usuarios', cuerpo)
      onGuardado(data)
    } catch (e) {
      setError(mensajeError(e))
    }
  }

  // Al crear solo se puede elegir personal; al editar también CLIENTE
  const roles = editando ? ['ADMIN', 'RECEPCION', 'CLIENTE'] : ['ADMIN', 'RECEPCION']

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <Alerta>{error}</Alerta>

      <div>
        <label className="etiqueta" htmlFor="nombreCompleto">Nombre completo</label>
        <input
          id="nombreCompleto"
          className="campo"
          {...register('nombreCompleto', {
            required: 'El nombre completo es obligatorio',
            maxLength: { value: 120, message: 'Máximo 120 caracteres' },
            validate: (v) => v.trim() !== '' || 'El nombre completo es obligatorio',
          })}
        />
        {errors.nombreCompleto && <p className="error-campo">{errors.nombreCompleto.message}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="etiqueta" htmlFor="correo">Correo</label>
          <input
            id="correo"
            type="email"
            className="campo"
            {...register('correo', {
              required: 'El correo es obligatorio',
              pattern: { value: /^\S+@\S+\.\S+$/, message: 'El correo no es válido' },
              maxLength: { value: 120, message: 'Máximo 120 caracteres' },
            })}
          />
          {errors.correo && <p className="error-campo">{errors.correo.message}</p>}
        </div>
        <div>
          <label className="etiqueta" htmlFor="celular">Celular</label>
          <input
            id="celular"
            type="tel"
            inputMode="numeric"
            className="campo"
            {...register('celular', {
              required: 'El celular es obligatorio',
              pattern: { value: /^\d{7,15}$/, message: 'Solo números (7 a 15 dígitos)' },
            })}
          />
          {errors.celular && <p className="error-campo">{errors.celular.message}</p>}
        </div>
      </div>

      <div>
        <label className="etiqueta" htmlFor="rol">Rol</label>
        <select id="rol" className="campo" disabled={esMiCuenta} {...register('rol', { required: true })}>
          {roles.map((rol) => (
            <option key={rol} value={rol}>{rol}</option>
          ))}
        </select>
        {esMiCuenta && <p className="text-xs text-gray-500 mt-1">No puedes cambiar tu propio rol.</p>}
      </div>

      <div>
        <label className="etiqueta" htmlFor="password">
          {editando ? 'Nueva contraseña (opcional)' : 'Contraseña'}
        </label>
        <input
          id="password"
          type="password"
          autoComplete="new-password"
          className="campo"
          placeholder={editando ? 'Déjalo vacío para no cambiarla' : ''}
          {...register('password', {
            validate: (valor) => {
              if (!valor) return editando || 'La contraseña es obligatoria'
              if (valor.length > 72) return 'Máximo 72 caracteres'
              return (
                evaluarFortaleza(valor) !== 'DEBIL' ||
                'La contraseña es débil: usa 8+ caracteres y combina letras, números o símbolos'
              )
            },
          })}
        />
        <BarraFortaleza password={password} />
        {errors.password && <p className="error-campo">{errors.password.message}</p>}
      </div>

      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancelar}
          className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-orange-600 px-4 py-2 font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
        >
          {isSubmitting ? 'Guardando...' : editando ? 'Guardar cambios' : 'Crear usuario'}
        </button>
      </div>
    </form>
  )
}
