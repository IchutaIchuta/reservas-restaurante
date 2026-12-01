import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import api, { mensajeError } from '../api/cliente.js'
import TarjetaAuth from '../componentes/TarjetaAuth.jsx'
import Alerta from '../componentes/Alerta.jsx'
import BarraFortaleza from '../componentes/BarraFortaleza.jsx'
import { evaluarFortaleza } from '../utils/fortalezaContrasena.js'

export default function Registro() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm()

  const password = watch('password', '')

  async function onSubmit({ confirmar: _confirmar, ...datos }) {
    setError('')
    try {
      const { data } = await api.post('/auth/registro', datos)
      navigate('/login', { state: { mensaje: data.mensaje } })
    } catch (e) {
      setError(mensajeError(e))
    }
  }

  return (
    <TarjetaAuth titulo="Crear cuenta" subtitulo="Regístrate para reservar una mesa">
      <Alerta>{error}</Alerta>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label className="etiqueta" htmlFor="nombreCompleto">Nombre completo</label>
          <input
            id="nombreCompleto"
            autoComplete="name"
            className="campo"
            {...register('nombreCompleto', { required: 'Escribe tu nombre completo' })}
          />
          {errors.nombreCompleto && <p className="error-campo">{errors.nombreCompleto.message}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="etiqueta" htmlFor="correo">Correo electrónico</label>
            <input
              id="correo"
              type="email"
              autoComplete="email"
              className="campo"
              {...register('correo', {
                required: 'Escribe tu correo',
                pattern: { value: /^\S+@\S+\.\S+$/, message: 'El correo no es válido' },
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
              autoComplete="tel"
              className="campo"
              {...register('celular', {
                required: 'Escribe tu celular',
                pattern: { value: /^\d{7,15}$/, message: 'Solo números (7 a 15 dígitos)' },
              })}
            />
            {errors.celular && <p className="error-campo">{errors.celular.message}</p>}
          </div>
        </div>

        <div>
          <label className="etiqueta" htmlFor="password">Contraseña</label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            className="campo"
            {...register('password', {
              required: 'Escribe una contraseña',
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
          {isSubmitting ? 'Creando cuenta...' : 'Crear cuenta'}
        </button>
      </form>

      <p className="text-center text-sm text-texto-suave mt-6">
        ¿Ya tienes cuenta?{' '}
        <Link to="/login" className="enlace">Inicia sesión</Link>
      </p>
    </TarjetaAuth>
  )
}
