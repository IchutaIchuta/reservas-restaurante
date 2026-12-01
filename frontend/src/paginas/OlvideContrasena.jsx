import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import api, { mensajeError } from '../api/cliente.js'
import TarjetaAuth from '../componentes/TarjetaAuth.jsx'
import Alerta from '../componentes/Alerta.jsx'

export default function OlvideContrasena() {
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm()

  async function onSubmit(datos) {
    setError('')
    setMensaje('')
    try {
      const { data } = await api.post('/auth/olvide-contrasena', datos)
      setMensaje(data.mensaje)
    } catch (e) {
      setError(mensajeError(e))
    }
  }

  return (
    <TarjetaAuth
      titulo="¿Olvidaste tu contraseña?"
      subtitulo="Te enviaremos un enlace a tu correo para crear una nueva"
    >
      <Alerta>{error}</Alerta>
      <Alerta tipo="exito">{mensaje}</Alerta>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label className="etiqueta" htmlFor="correo">Correo electrónico</label>
          <input
            id="correo"
            type="email"
            autoComplete="email"
            className="campo"
            {...register('correo', { required: 'Escribe tu correo' })}
          />
          {errors.correo && <p className="error-campo">{errors.correo.message}</p>}
        </div>

        <button type="submit" className="boton-primario w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Enviando...' : 'Enviar enlace'}
        </button>
      </form>

      <p className="text-center text-sm text-texto-suave mt-6">
        <Link to="/login" className="enlace">Volver a iniciar sesión</Link>
      </p>
    </TarjetaAuth>
  )
}
