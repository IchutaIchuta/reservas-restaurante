import { useCallback, useEffect, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import api, { mensajeError } from '../../api/cliente.js'
import Alerta from '../../componentes/Alerta.jsx'
import Modal from '../../componentes/Modal.jsx'
import ModalConfirmar from '../../componentes/ModalConfirmar.jsx'
import FormularioMesa from './FormularioMesa.jsx'

export default function Mesas() {
  const [mesas, setMesas] = useState([])
  const [resumen, setResumen] = useState(null)
  const [ubicaciones, setUbicaciones] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  // Filtros
  const [buscar, setBuscar] = useState('')
  const [ubicacion, setUbicacion] = useState('')
  const [verInactivas, setVerInactivas] = useState(false)

  // Modales
  const [formulario, setFormulario] = useState(null) // { mesa: null | {...} }
  const [aDesactivar, setADesactivar] = useState(null)
  const [procesando, setProcesando] = useState(false)

  // Lista + resumen + ubicaciones
  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const params = { incluirInactivas: verInactivas }
      if (buscar.trim()) params.buscar = buscar.trim()
      if (ubicacion) params.ubicacion = ubicacion
      const [lista, datosResumen, listaUbicaciones] = await Promise.all([
        api.get('/mesas', { params }),
        api.get('/mesas/resumen'),
        api.get('/mesas/ubicaciones'),
      ])
      setMesas(lista.data)
      setResumen(datosResumen.data)
      setUbicaciones(listaUbicaciones.data)
    } catch (e) {
      setError(mensajeError(e))
    } finally {
      setCargando(false)
    }
  }, [buscar, ubicacion, verInactivas])

  // Recarga al cambiar los filtros (la búsqueda espera 300 ms)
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
    await ejecutar(() => api.patch(`/mesas/${aDesactivar.id}/desactivar`))
    setADesactivar(null)
  }

  function guardado(mesa) {
    const editando = Boolean(formulario.mesa)
    setFormulario(null)
    avisar(editando ? `Mesa ${mesa.numero} actualizada` : `Mesa ${mesa.numero} creada`)
    cargar()
  }

  function acciones(m) {
    const clase = 'text-sm font-medium transition-colors disabled:opacity-50'
    if (!m.activo) {
      return (
        <button
          onClick={() => ejecutar(() => api.patch(`/mesas/${m.id}/restaurar`))}
          disabled={procesando}
          className={`${clase} text-acento hover:text-acento-oscuro`}
        >
          Restaurar
        </button>
      )
    }
    return (
      <div className="flex gap-4">
        <button onClick={() => setFormulario({ mesa: m })} className={`${clase} text-acento hover:text-acento-oscuro`}>
          Editar
        </button>
        <button onClick={() => setADesactivar(m)} className={`${clase} text-red-600 hover:text-red-700`}>
          Desactivar
        </button>
      </div>
    )
  }

  const estado = (m) =>
    m.activo ? <span className="badge-verde">Activa</span> : <span className="badge-gris">Inactiva</span>

  const personas = (n) => `${n} ${n === 1 ? 'persona' : 'personas'}`

  return (
    <div className="max-w-6xl">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="titulo-pagina">Mesas</h1>
          <p className="mt-1 text-sm text-texto-suave">Mesas del restaurante disponibles para las reservas.</p>
        </div>
        <button onClick={() => setFormulario({ mesa: null })} className="boton-primario">
          <Plus size={18} strokeWidth={1.75} />
          Nueva mesa
        </button>
      </div>

      {/* Resumen */}
      {resumen && (
        <div className="tarjeta mb-4 flex divide-x divide-borde">
          <div className="flex-1 px-5 py-4">
            <p className="text-2xl font-semibold tabular-nums">{resumen.mesasActivas}</p>
            <p className="text-sm text-texto-suave">Mesas activas</p>
          </div>
          <div className="flex-1 px-5 py-4">
            <p className="text-2xl font-semibold tabular-nums">{resumen.capacidadTotal}</p>
            <p className="text-sm text-texto-suave">Personas en total</p>
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="tarjeta mb-4 grid gap-3 p-4 sm:grid-cols-[1fr_200px_auto] sm:items-center">
        <div className="relative">
          <Search size={18} strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="campo pl-10"
            placeholder="Buscar por número o ubicación"
            aria-label="Buscar por número o ubicación"
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            maxLength={50}
          />
        </div>
        <select className="campo" aria-label="Filtrar por ubicación" value={ubicacion} onChange={(e) => setUbicacion(e.target.value)}>
          <option value="">Todas las ubicaciones</option>
          {ubicaciones.map((u) => (
            <option key={u} value={u}>{u}</option>
          ))}
        </select>
        <label className="flex cursor-pointer select-none items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="peer sr-only"
            checked={verInactivas}
            onChange={(e) => setVerInactivas(e.target.checked)}
          />
          <span className="relative h-5 w-9 rounded-full bg-slate-300 transition-colors peer-checked:bg-acento peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-acento after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4" />
          Ver inactivas
        </label>
      </div>

      <Alerta tipo="exito">{mensaje}</Alerta>
      <Alerta>{error}</Alerta>

      {cargando && mesas.length === 0 ? (
        <p className="text-sm text-texto-suave">Cargando...</p>
      ) : mesas.length === 0 ? (
        <div className="tarjeta p-8 text-center text-sm text-texto-suave">
          No hay mesas que coincidan con la búsqueda.
        </div>
      ) : (
        <>
          {/* Tabla (PC) */}
          <div className="tarjeta hidden overflow-x-auto md:block">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Número</th>
                  <th>Capacidad</th>
                  <th>Ubicación</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {mesas.map((m) => (
                  <tr key={m.id} className={`transition-colors hover:bg-slate-50 ${m.activo ? '' : 'text-texto-suave'}`}>
                    <td className="font-medium tabular-nums">Mesa {m.numero}</td>
                    <td className="tabular-nums">{personas(m.capacidad)}</td>
                    <td>{m.ubicacion}</td>
                    <td>{estado(m)}</td>
                    <td>{acciones(m)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tarjetas (celular) */}
          <div className="space-y-3 md:hidden">
            {mesas.map((m) => (
              <div key={m.id} className="tarjeta p-4">
                <div className="mb-1 flex items-start justify-between gap-2">
                  <p className="font-medium">Mesa {m.numero}</p>
                  {estado(m)}
                </div>
                <p className="text-sm text-texto-suave">{m.ubicacion}</p>
                <p className="text-sm text-texto-suave">Capacidad para {personas(m.capacidad)}</p>
                <div className="mt-3 flex justify-end border-t border-borde pt-3">{acciones(m)}</div>
              </div>
            ))}
          </div>
        </>
      )}

      <Modal
        abierto={Boolean(formulario)}
        titulo={formulario?.mesa ? `Editar mesa ${formulario.mesa.numero}` : 'Nueva mesa'}
        onCerrar={() => setFormulario(null)}
      >
        {formulario && (
          <FormularioMesa
            mesa={formulario.mesa}
            ubicaciones={ubicaciones}
            onGuardado={guardado}
            onCancelar={() => setFormulario(null)}
          />
        )}
      </Modal>

      <ModalConfirmar
        abierto={Boolean(aDesactivar)}
        titulo="Desactivar mesa"
        mensaje={`¿Desactivar la mesa ${aDesactivar?.numero}? Ya no se podrá asignar a nuevas reservas hasta que la restaures.`}
        textoConfirmar="Desactivar"
        peligro
        cargando={procesando}
        onConfirmar={desactivar}
        onCancelar={() => setADesactivar(null)}
      />
    </div>
  )
}
