import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import api, { mensajeError } from '../api/cliente.js'
import TarjetaAuth from '../componentes/TarjetaAuth.jsx'
import Alerta from '../componentes/Alerta.jsx'
import BarraFortaleza from '../componentes/BarraFortaleza.jsx'
import { evaluarFortaleza } from '../utils/fortalezaContrasena.js'

export default function Restablecer() {
  const navigate = useNavigate()
  const [parametros] = useSearchParams()
  const token = parametros.get('token')
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm()

  const password = watch('password', '')

  async function onSubmit({ password }) {
    setError('')
    try {
      const { data } = await api.post('/auth/restablecer-contrasena', { token, password })
      navigate('/login', { state: { mensaje: data.mensaje } })
    } catch (e) {
      setError(mensajeError(e))
    }
  }

  if (!token) {
    return (
      <TarjetaAuth titulo="Enlace no válido">
        <Alerta>El enlace no tiene token. Solicita uno nuevo.</Alerta>
        <Link to="/olvide-contrasena" className="enlace">Solicitar un nuevo enlace</Link>
      </TarjetaAuth>
    )
  }

  return (
    <TarjetaAuth titulo="Nueva contraseña" subtitulo="Elige una contraseña segura">
      <Alerta>{error}</Alerta>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label className="etiqueta" htmlFor="password">Nueva contraseña</label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            className="campo"
            {...register('password', {
              required: 'Escribe la nueva contraseña',
              validate: (valor) =>
                evaluarFortaleza(valor) !== 'DEBIL' ||
                'La contraseña es débil: usa 8+ caracteres y combina letras, números o símbolos',
            })}
          />
          <BarraFortaleza password={password} />
          {errors.password && <p className="error-campo">{errors.password.message}</p>}
        </div>

        <div>
          <label className="etiqueta" htmlFor="confirmar">Repite la contraseña</label>
          <input
            id="confirmar"
            type="password"
            autoComplete="new-password"
            className="campo"
            {...register('confirmar', {
              validate: (valor) => valor === password || 'Las contraseñas no coinciden',
            })}
          />
          {errors.confirmar && <p className="error-campo">{errors.confirmar.message}</p>}
        </div>

        <button type="submit" className="boton-primario w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Guardando...' : 'Guardar contraseña'}
        </button>
      </form>

      <p className="text-center text-sm text-texto-suave mt-6">
        <Link to="/login" className="enlace">Volver a iniciar sesión</Link>
      </p>
    </TarjetaAuth>
  )
}
