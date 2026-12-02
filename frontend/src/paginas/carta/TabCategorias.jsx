import { useCallback, useEffect, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import api, { mensajeError } from '../../api/cliente.js'
import Alerta from '../../componentes/Alerta.jsx'
import Modal from '../../componentes/Modal.jsx'
import ModalConfirmar from '../../componentes/ModalConfirmar.jsx'
import Interruptor from '../../componentes/Interruptor.jsx'
import FormularioCategoria from './FormularioCategoria.jsx'

export default function TabCategorias() {
  const [categorias, setCategorias] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  // Filtros
  const [buscar, setBuscar] = useState('')
  const [verInactivas, setVerInactivas] = useState(false)

  // Modales
  const [formulario, setFormulario] = useState(null) // { categoria: null | {...} }
  const [aDesactivar, setADesactivar] = useState(null)
  const [procesando, setProcesando] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const params = { incluirInactivas: verInactivas }
      if (buscar.trim()) params.buscar = buscar.trim()
      const { data } = await api.get('/categorias', { params })
      setCategorias(data)
    } catch (e) {
      setError(mensajeError(e))
    } finally {
      setCargando(false)
    }
  }, [buscar, verInactivas])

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
    await ejecutar(() => api.patch(`/categorias/${aDesactivar.id}/desactivar`))
    setADesactivar(null)
  }

  // Con platos activos no se puede desactivar: se envía igual para mostrar el motivo que da el backend
  function pedirDesactivar(c) {
    if (c.platosActivos > 0) ejecutar(() => api.patch(`/categorias/${c.id}/desactivar`))
    else setADesactivar(c)
  }

  function guardado(categoria) {
    const editando = Boolean(formulario.categoria)
    setFormulario(null)
    avisar(editando ? `Categoría "${categoria.nombre}" actualizada` : `Categoría "${categoria.nombre}" creada`)
    cargar()
  }

  function acciones(c) {
    const clase = 'text-sm font-medium transition-colors disabled:opacity-50'
    if (!c.activo) {
      return (
        <button
          onClick={() => ejecutar(() => api.patch(`/categorias/${c.id}/restaurar`))}
          disabled={procesando}
          className={`${clase} text-acento hover:text-acento-oscuro`}
        >
          Restaurar
        </button>
      )
    }
    return (
      <div className="flex gap-4">
        <button onClick={() => setFormulario({ categoria: c })} className={`${clase} text-acento hover:text-acento-oscuro`}>
          Editar
        </button>
        <button onClick={() => pedirDesactivar(c)} disabled={procesando} className={`${clase} text-red-600 hover:text-red-700`}>
          Desactivar
        </button>
      </div>
    )
  }

  const estado = (c) =>
    c.activo ? <span className="badge-verde">Activa</span> : <span className="badge-gris">Inactiva</span>

  const platos = (n) => (n === 1 ? '1 plato activo' : `${n} platos activos`)

  return (
    <div>
      {/* Filtros + crear */}
      <div className="tarjeta mb-4 grid gap-3 p-4 sm:grid-cols-[1fr_auto_auto] sm:items-center">
        <div className="relative">
          <Search size={18} strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="campo pl-10"
            placeholder="Buscar categoría"
            aria-label="Buscar categoría"
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            maxLength={50}
          />
        </div>
        <Interruptor activo={verInactivas} onCambiar={setVerInactivas}>
          Ver inactivas
        </Interruptor>
        <button onClick={() => setFormulario({ categoria: null })} className="boton-primario">
          <Plus size={18} strokeWidth={1.75} />
          Nueva categoría
        </button>
      </div>

      <Alerta tipo="exito">{mensaje}</Alerta>
      <Alerta>{error}</Alerta>

      {cargando && categorias.length === 0 ? (
        <p className="text-sm text-texto-suave">Cargando...</p>
      ) : categorias.length === 0 ? (
        <div className="tarjeta p-8 text-center text-sm text-texto-suave">No hay categorías que coincidan con la búsqueda.</div>
      ) : (
        <>
          {/* Tabla (PC) */}
          <div className="tarjeta hidden overflow-x-auto md:block">
            <table className="tabla">
              <thead>
                <tr>
                  <th className="w-20">Orden</th>
                  <th>Nombre</th>
                  <th>Platos</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {categorias.map((c) => (
                  <tr key={c.id} className={`transition-colors hover:bg-slate-50 ${c.activo ? '' : 'text-texto-suave'}`}>
                    <td className="tabular-nums">{c.orden}</td>
                    <td className="font-medium">{c.nombre}</td>
                    <td className="tabular-nums text-texto-suave">{platos(c.platosActivos)}</td>
                    <td>{estado(c)}</td>
                    <td>{acciones(c)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tarjetas (celular) */}
          <div className="space-y-3 md:hidden">
            {categorias.map((c) => (
              <div key={c.id} className="tarjeta p-4">
                <div className="mb-1 flex items-start justify-between gap-2">
                  <p className={`font-medium ${c.activo ? '' : 'text-texto-suave'}`}>{c.nombre}</p>
                  {estado(c)}
                </div>
                <p className="text-sm text-texto-suave">Orden {c.orden}, {platos(c.platosActivos)}</p>
                <div className="mt-3 flex justify-end border-t border-borde pt-3">{acciones(c)}</div>
              </div>
            ))}
          </div>
        </>
      )}

      <Modal
        abierto={Boolean(formulario)}
        titulo={formulario?.categoria ? 'Editar categoría' : 'Nueva categoría'}
        onCerrar={() => setFormulario(null)}
      >
        {formulario && (
          <FormularioCategoria categoria={formulario.categoria} onGuardado={guardado} onCancelar={() => setFormulario(null)} />
        )}
      </Modal>

      <ModalConfirmar
        abierto={Boolean(aDesactivar)}
        titulo="Desactivar categoría"
        mensaje={`¿Desactivar "${aDesactivar?.nombre}"? Dejará de aparecer en la carta hasta que la restaures.`}
        textoConfirmar="Desactivar"
        peligro
        cargando={procesando}
        onConfirmar={desactivar}
        onCancelar={() => setADesactivar(null)}
      />
    </div>
  )
}
