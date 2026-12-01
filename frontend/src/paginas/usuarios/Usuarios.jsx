import { useCallback, useEffect, useState } from 'react'
import api, { mensajeError } from '../../api/cliente.js'
import { useAuth } from '../../contexto/AuthContext.jsx'
import Alerta from '../../componentes/Alerta.jsx'
import Modal from '../../componentes/Modal.jsx'
import ModalConfirmar from '../../componentes/ModalConfirmar.jsx'
import FormularioUsuario from './FormularioUsuario.jsx'

const COLOR_ROL = {
  ADMIN: 'bg-purple-100 text-purple-700',
  RECEPCION: 'bg-blue-100 text-blue-700',
  CLIENTE: 'bg-gray-100 text-gray-700',
}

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
    return (
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setFormulario({ usuario: u })} className="text-sm font-medium text-orange-700 hover:underline">
          Editar
        </button>
        {estaBloqueado(u) && (
          <button
            onClick={() => ejecutar(() => api.patch(`/usuarios/${u.id}/desbloquear`))}
            disabled={procesando}
            className="text-sm font-medium text-amber-700 hover:underline"
          >
            Desbloquear
          </button>
        )}
        {u.activo && !esYo && (
          <button onClick={() => setADesactivar(u)} className="text-sm font-medium text-red-600 hover:underline">
            Desactivar
          </button>
        )}
        {!u.activo && (
          <button
            onClick={() => ejecutar(() => api.patch(`/usuarios/${u.id}/restaurar`))}
            disabled={procesando}
            className="text-sm font-medium text-green-700 hover:underline"
          >
            Restaurar
          </button>
        )}
      </div>
    )
  }

  function estado(u) {
    if (!u.activo) return <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs text-gray-600">Inactivo</span>
    if (estaBloqueado(u)) return <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">Bloqueado</span>
    return <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">Activo</span>
  }

  return (
    <div className="max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Usuarios</h1>
        <button
          onClick={() => setFormulario({ usuario: null })}
          className="rounded-lg bg-orange-600 px-4 py-2 font-semibold text-white hover:bg-orange-700"
        >
          + Nuevo personal
        </button>
      </div>

      {/* Filtros */}
      <div className="rounded-xl bg-white p-4 shadow-sm mb-4 grid gap-3 sm:grid-cols-[1fr_200px_auto] sm:items-center">
        <input
          className="campo"
          placeholder="Buscar por nombre o correo..."
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
          maxLength={120}
        />
        <select className="campo" value={rol} onChange={(e) => setRol(e.target.value)}>
          <option value="">Todos los roles</option>
          <option value="ADMIN">ADMIN</option>
          <option value="RECEPCION">RECEPCION</option>
          <option value="CLIENTE">CLIENTE</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
          <input
            type="checkbox"
            className="peer sr-only"
            checked={verInactivos}
            onChange={(e) => setVerInactivos(e.target.checked)}
          />
          <span className="relative h-6 w-11 rounded-full bg-gray-300 transition peer-checked:bg-orange-600 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
          Ver inactivos
        </label>
      </div>

      <Alerta tipo="exito">{mensaje}</Alerta>
      <Alerta>{error}</Alerta>

      {cargando ? (
        <p className="text-gray-500">Cargando...</p>
      ) : usuarios.length === 0 ? (
        <div className="rounded-xl bg-white p-8 text-center text-gray-500 shadow-sm">
          No se encontraron usuarios{verInactivos ? ' inactivos' : ''}.
        </div>
      ) : (
        <>
          {/* Tabla (PC) */}
          <div className="hidden md:block overflow-x-auto rounded-xl bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-gray-600">
                <tr>
                  <th className="px-4 py-3 font-medium">Nombre</th>
                  <th className="px-4 py-3 font-medium">Correo</th>
                  <th className="px-4 py-3 font-medium">Celular</th>
                  <th className="px-4 py-3 font-medium">Rol</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3 font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {usuarios.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-800">
                      {u.nombreCompleto} {u.id === yo.id && <span className="text-xs text-gray-400">(tú)</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{u.correo}</td>
                    <td className="px-4 py-3 text-gray-600">{u.celular ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COLOR_ROL[u.rol]}`}>{u.rol}</span>
                    </td>
                    <td className="px-4 py-3">{estado(u)}</td>
                    <td className="px-4 py-3">{acciones(u)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tarjetas (celular) */}
          <div className="md:hidden space-y-3">
            {usuarios.map((u) => (
              <div key={u.id} className="rounded-xl bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <p className="font-semibold text-gray-800">
                    {u.nombreCompleto} {u.id === yo.id && <span className="text-xs text-gray-400">(tú)</span>}
                  </p>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${COLOR_ROL[u.rol]}`}>{u.rol}</span>
                </div>
                <p className="text-sm text-gray-600 break-all">{u.correo}</p>
                <p className="text-sm text-gray-600 mb-2">{u.celular ?? 'Sin celular'}</p>
                <div className="flex items-center justify-between gap-2">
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
