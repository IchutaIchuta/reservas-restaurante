import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import api, { mensajeError } from '../api/cliente.js'
import { useAuth } from '../contexto/AuthContext.jsx'
import TarjetaAuth from '../componentes/TarjetaAuth.jsx'
import Alerta from '../componentes/Alerta.jsx'
import { RefreshCw } from 'lucide-react'

// Convierte segundos en "m:ss"
function formatearTiempo(segundos) {
  const m = Math.floor(segundos / 60)
  const s = String(segundos % 60).padStart(2, '0')
  return `${m}:${s}`
}

export default function Login() {
  const { iniciarSesion } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm()

  const [captcha, setCaptcha] = useState(null)
  const [error, setError] = useState('')
  const [segundosBloqueo, setSegundosBloqueo] = useState(0)
  const mensajeExito = location.state?.mensaje

  async function cargarCaptcha() {
    setValue('captchaTexto', '')
    try {
      const { data } = await api.get('/auth/captcha')
      setCaptcha(data)
    } catch (e) {
      setError(mensajeError(e))
    }
  }

  useEffect(() => {
    cargarCaptcha()
  }, [])

  // Cuenta regresiva del bloqueo
  useEffect(() => {
    if (segundosBloqueo <= 0) return
    const intervalo = setInterval(() => setSegundosBloqueo((s) => s - 1), 1000)
    return () => clearInterval(intervalo)
  }, [segundosBloqueo])

  async function onSubmit(datos) {
    setError('')
    try {
      const { data } = await api.post('/auth/login', { ...datos, captchaId: captcha?.id })
      iniciarSesion(data.token, data.usuario)
      navigate('/inicio')
    } catch (e) {
      const segundos = e.response?.data?.segundosRestantes
      if (e.response?.status === 403 && segundos) {
        setSegundosBloqueo(segundos)
      } else {
        setError(mensajeError(e))
      }
      cargarCaptcha() // el CAPTCHA es de un solo uso
    }
  }

  const bloqueado = segundosBloqueo > 0

  return (
    <TarjetaAuth titulo="Iniciar sesión" subtitulo="Ingresa para reservar tu mesa">
      {!error && !bloqueado && <Alerta tipo="exito">{mensajeExito}</Alerta>}
      <Alerta>{error}</Alerta>
      {bloqueado && (
        <Alerta tipo="aviso">
          Tu cuenta está bloqueada por demasiados intentos fallidos. Podrás intentar de nuevo en{' '}
          <strong className="tabular-nums">{formatearTiempo(segundosBloqueo)}</strong>
        </Alerta>
      )}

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

        <div>
          <label className="etiqueta" htmlFor="password">Contraseña</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            className="campo"
            {...register('password', { required: 'Escribe tu contraseña' })}
          />
          {errors.password && <p className="error-campo">{errors.password.message}</p>}
        </div>

        <div>
          <label className="etiqueta" htmlFor="captchaTexto">Escribe el texto de la imagen</label>
          <div className="flex items-center gap-2 mb-2">
            <div className="flex-1 h-14 rounded-lg border border-borde bg-slate-50 flex items-center justify-center overflow-hidden">
              {captcha ? (
                <img
                  src={`data:image/svg+xml;utf8,${encodeURIComponent(captcha.svg)}`}
                  alt="CAPTCHA"
                  className="h-full"
                />
              ) : (
                <span className="text-sm text-texto-suave">Cargando...</span>
              )}
            </div>
            <button
              type="button"
              onClick={cargarCaptcha}
              className="boton-secundario h-14 px-3"
              title="Cargar otra imagen"
              aria-label="Cargar otra imagen"
            >
              <RefreshCw size={18} strokeWidth={1.75} />
            </button>
          </div>
          <input
            id="captchaTexto"
            autoComplete="off"
            className="campo"
            {...register('captchaTexto', { required: 'Escribe el texto de la imagen' })}
          />
          {errors.captchaTexto && <p className="error-campo">{errors.captchaTexto.message}</p>}
        </div>

        <div className="text-right">
          <Link to="/olvide-contrasena" className="enlace text-sm">
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        <button type="submit" className="boton-primario w-full" disabled={isSubmitting || bloqueado}>
          {isSubmitting ? 'Ingresando...' : 'Ingresar'}
        </button>
      </form>

      <p className="text-center text-sm text-texto-suave mt-6">
        ¿No tienes cuenta?{' '}
        <Link to="/registro" className="enlace">Regístrate</Link>
      </p>
      <p className="mt-3 border-t border-borde pt-4 text-center text-sm text-texto-suave">
        ¿Quieres ver qué servimos?{' '}
        <Link to="/carta" className="enlace">Ver carta</Link>
      </p>
    </TarjetaAuth>
  )
}
