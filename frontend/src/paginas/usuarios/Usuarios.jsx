import { useCallback, useEffect, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import api, { mensajeError } from '../../api/cliente.js'
import { useAuth } from '../../contexto/AuthContext.jsx'
import Alerta from '../../componentes/Alerta.jsx'
import Modal from '../../componentes/Modal.jsx'
import ModalConfirmar from '../../componentes/ModalConfirmar.jsx'
import FormularioUsuario from './FormularioUsuario.jsx'

function estaBloqueado(usuario) {
  return usuario.bloqueadoHasta && new Date(usuario.bloqueadoHasta) > new Date()
}

export default function Usuarios() {
  const { usuario: yo, actualizarUsuario } = useAuth()

  const [usuarios, setUsuarios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  // Filtros
  const [buscar, setBuscar] = useState('')
  const [rol, setRol] = useState('')
  const [verInactivos, setVerInactivos] = useState(false)

  // Modales
  const [formulario, setFormulario] = useState(null) // { usuario: null | {...} }
  const [aDesactivar, setADesactivar] = useState(null)
  const [procesando, setProcesando] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const params = { inactivos: verInactivos }
      if (buscar.trim()) params.buscar = buscar.trim()
      if (rol) params.rol = rol
      const { data } = await api.get('/usuarios', { params })
      setUsuarios(data)
    } catch (e) {
      setError(mensajeError(e))
    } finally {
      setCargando(false)
    }
  }, [buscar, rol, verInactivos])

  // Recarga cuando cambian los filtros (la búsqueda espera 300 ms a que dejes de escribir)
  useEffect(() => {
    const espera = setTimeout(cargar, 300)
    return () => clearTimeout(espera)
  }, [cargar])

  function avisar(texto) {
    setMensaje(texto)
    setTimeout(() => setMensaje(''), 4000)
  }

  async function ejecutar(peticion) {
    setError('')
    setProcesando(true)
    try {
      const { data } = await peticion()
      avisar(data.mensaje)
      await cargar()
    } catch (e) {
      setError(mensajeError(e))
    } finally {
      setProcesando(false)
    }
  }

  async function desactivar() {
    await ejecutar(() => api.patch(`/usuarios/${aDesactivar.id}/desactivar`))
    setADesactivar(null)
  }

  function guardado(usuarioGuardado) {
    const editando = Boolean(formulario.usuario)
    setFormulario(null)
    if (usuarioGuardado.id === yo.id) actualizarUsuario(usuarioGuardado) // refresca el menú
    avisar(editando ? 'Usuario actualizado' : 'Usuario creado')
    cargar()
  }

  // Botones de acción de cada usuario (se usan en la tabla y en las tarjetas)
  function acciones(u) {
    const esYo = u.id === yo.id
    const claseAccion = 'text-sm font-medium transition-colors disabled:opacity-50'
    return (
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <button onClick={() => setFormulario({ usuario: u })} className={`${claseAccion} text-acento hover:text-acento-oscuro`}>
          Editar
        </button>
        {estaBloqueado(u) && (
          <button
            onClick={() => ejecutar(() => api.patch(`/usuarios/${u.id}/desbloquear`))}
            disabled={procesando}
            className={`${claseAccion} text-texto-suave hover:text-texto`}
          >
            Desbloquear
          </button>
        )}
        {u.activo && !esYo && (
          <button onClick={() => setADesactivar(u)} className={`${claseAccion} text-red-600 hover:text-red-700`}>
            Desactivar
          </button>
        )}
        {!u.activo && (
          <button
            onClick={() => ejecutar(() => api.patch(`/usuarios/${u.id}/restaurar`))}
            disabled={procesando}
            className={`${claseAccion} text-texto-suave hover:text-texto`}
          >
            Restaurar
          </button>
        )}
      </div>
    )
  }

  function estado(u) {
    if (!u.activo) return <span className="badge-gris">Inactivo</span>
    if (estaBloqueado(u)) return <span className="badge-amarillo">Bloqueado</span>
    return <span className="badge-verde">Activo</span>
  }

  const marcaYo = (u) => u.id === yo.id && <span className="ml-1 text-xs font-normal text-texto-suave">(tú)</span>

  return (
    <div className="max-w-6xl">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="titulo-pagina">Usuarios</h1>
          <p className="mt-1 text-sm text-texto-suave">Personal del restaurante y clientes registrados.</p>
        </div>
        <button onClick={() => setFormulario({ usuario: null })} className="boton-primario">
          <Plus size={18} strokeWidth={1.75} />
          Nuevo personal
        </button>
      </div>

      {/* Filtros */}
      <div className="tarjeta mb-4 grid gap-3 p-4 sm:grid-cols-[1fr_200px_auto] sm:items-center">
        <div className="relative">
          <Search size={18} strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="campo pl-10"
            placeholder="Buscar por nombre o correo"
            aria-label="Buscar por nombre o correo"
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            maxLength={120}
          />
        </div>
        <select className="campo" aria-label="Filtrar por rol" value={rol} onChange={(e) => setRol(e.target.value)}>
          <option value="">Todos los roles</option>
          <option value="ADMIN">Administrador</option>
          <option value="RECEPCION">Recepción</option>
          <option value="CLIENTE">Cliente</option>
        </select>
        <label className="flex cursor-pointer select-none items-center gap-2 text-sm text-texto">
          <input
            type="checkbox"
            className="peer sr-only"
            checked={verInactivos}
            onChange={(e) => setVerInactivos(e.target.checked)}
          />
          <span className="relative h-5 w-9 rounded-full bg-slate-300 transition-colors peer-checked:bg-acento peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-acento after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4" />
          Ver inactivos
        </label>
      </div>

      <Alerta tipo="exito">{mensaje}</Alerta>
      <Alerta>{error}</Alerta>

      {cargando ? (
        <p className="text-sm text-texto-suave">Cargando...</p>
      ) : usuarios.length === 0 ? (
        <div className="tarjeta p-8 text-center text-sm text-texto-suave">
          No hay usuarios{verInactivos ? ' inactivos' : ''} que coincidan con la búsqueda.
        </div>
      ) : (
        <>
          {/* Tabla (PC) */}
          <div className="tarjeta hidden overflow-x-auto md:block">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Celular</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map((u) => (
                  <tr key={u.id} className="transition-colors hover:bg-slate-50">
                    <td className="font-medium">{u.nombreCompleto}{marcaYo(u)}</td>
                    <td className="text-texto-suave">{u.correo}</td>
                    <td className="text-texto-suave">{u.celular ?? '—'}</td>
                    <td><span className="badge-gris">{u.rol}</span></td>
                    <td>{estado(u)}</td>
                    <td>{acciones(u)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tarjetas (celular) */}
          <div className="space-y-3 md:hidden">
            {usuarios.map((u) => (
              <div key={u.id} className="tarjeta p-4">
                <div className="mb-1 flex items-start justify-between gap-2">
                  <p className="font-medium">{u.nombreCompleto}{marcaYo(u)}</p>
                  <span className="badge-gris shrink-0">{u.rol}</span>
                </div>
                <p className="break-all text-sm text-texto-suave">{u.correo}</p>
                <p className="mb-3 text-sm text-texto-suave">{u.celular ?? 'Sin celular'}</p>
                <div className="flex items-center justify-between gap-2 border-t border-borde pt-3">
                  {estado(u)}
                  {acciones(u)}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <Modal
        abierto={Boolean(formulario)}
        titulo={formulario?.usuario ? 'Editar usuario' : 'Nuevo personal'}
        onCerrar={() => setFormulario(null)}
        ancho="max-w-lg"
      >
        {formulario && (
          <FormularioUsuario
            usuario={formulario.usuario}
            esMiCuenta={formulario.usuario?.id === yo.id}
            onGuardado={guardado}
            onCancelar={() => setFormulario(null)}
          />
        )}
      </Modal>

      <ModalConfirmar
        abierto={Boolean(aDesactivar)}
        titulo="Desactivar usuario"
        mensaje={`¿Desactivar a ${aDesactivar?.nombreCompleto}? No podrá iniciar sesión hasta que lo restaures.`}
        textoConfirmar="Desactivar"
        peligro
        cargando={procesando}
        onConfirmar={desactivar}
        onCancelar={() => setADesactivar(null)}
      />
    </div>
  )
}
