import { useCallback, useEffect, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import api, { mensajeError } from '../../api/cliente.js'
import Alerta from '../../componentes/Alerta.jsx'
import Modal from '../../componentes/Modal.jsx'
import ModalConfirmar from '../../componentes/ModalConfirmar.jsx'
import Interruptor from '../../componentes/Interruptor.jsx'
import ImagenPlato from '../../componentes/ImagenPlato.jsx'
import { formatearPrecio } from '../../utils/formato.js'
import FormularioPlato from './FormularioPlato.jsx'

export default function TabPlatos() {
  const [platos, setPlatos] = useState([])
  const [categorias, setCategorias] = useState([]) // solo activas (filtro y formulario)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  // Filtros
  const [buscar, setBuscar] = useState('')
  const [categoriaId, setCategoriaId] = useState('')
  const [verInactivos, setVerInactivos] = useState(false)

  // Modales
  const [formulario, setFormulario] = useState(null) // { plato: null | {...} }
  const [aDesactivar, setADesactivar] = useState(null)
  const [procesando, setProcesando] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const params = { incluirInactivos: verInactivos }
      if (buscar.trim()) params.buscar = buscar.trim()
      if (categoriaId) params.categoriaId = categoriaId
      const [lista, listaCategorias] = await Promise.all([
        api.get('/platos', { params }),
        api.get('/categorias'),
      ])
      setPlatos(lista.data)
      setCategorias(listaCategorias.data)
    } catch (e) {
      setError(mensajeError(e))
    } finally {
      setCargando(false)
    }
  }, [buscar, categoriaId, verInactivos])

  useEffect(() => {
    const espera = setTimeout(cargar, 300)
    return () => clearTimeout(espera)
  }, [cargar])

  function avisar(texto) {
    setMensaje(texto)
    setTimeout(() => setMensaje(''), 4000)
  }

  async function ejecutar(peticion, textoExito) {
    setError('')
    setProcesando(true)
    try {
      const { data } = await peticion()
      avisar(textoExito ?? data.mensaje)
      await cargar()
    } catch (e) {
      setError(mensajeError(e))
    } finally {
      setProcesando(false)
    }
  }

  async function desactivar() {
    await ejecutar(() => api.patch(`/platos/${aDesactivar.id}/desactivar`))
    setADesactivar(null)
  }

  function cambiarDisponibilidad(p) {
    const disponible = !p.disponibleHoy
    ejecutar(
      () => api.patch(`/platos/${p.id}/disponibilidad`, { disponible }),
      `"${p.nombre}" marcado como ${disponible ? 'disponible' : 'agotado hoy'}`,
    )
  }

  function guardado(plato) {
    const editando = Boolean(formulario.plato)
    setFormulario(null)
    avisar(editando ? `Plato "${plato.nombre}" actualizado` : `Plato "${plato.nombre}" creado`)
    cargar()
  }

  function acciones(p) {
    const clase = 'text-sm font-medium transition-colors disabled:opacity-50'
    if (!p.activo) {
      return (
        <button
          onClick={() => ejecutar(() => api.patch(`/platos/${p.id}/restaurar`))}
          disabled={procesando}
          className={`${clase} text-acento hover:text-acento-oscuro`}
        >
          Restaurar
        </button>
      )
    }
    return (
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <button onClick={() => setFormulario({ plato: p })} className={`${clase} text-acento hover:text-acento-oscuro`}>
          Editar
        </button>
        <button onClick={() => cambiarDisponibilidad(p)} disabled={procesando} className={`${clase} text-texto-suave hover:text-texto`}>
          {p.disponibleHoy ? 'Marcar agotado' : 'Marcar disponible'}
        </button>
        <button onClick={() => setADesactivar(p)} className={`${clase} text-red-600 hover:text-red-700`}>
          Desactivar
        </button>
      </div>
    )
  }

  // Estado del registro y disponibilidad de hoy (esta última solo importa si está activo)
  function estado(p) {
    if (!p.activo) return <span className="badge-gris">Inactivo</span>
    return (
      <span className="flex flex-wrap gap-1.5">
        <span className="badge-verde">Activo</span>
        {!p.disponibleHoy && <span className="badge-rojo">Agotado hoy</span>}
      </span>
    )
  }

  return (
    <div>
      {/* Filtros + crear */}
      <div className="tarjeta mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_200px_auto_auto] lg:items-center">
        <div className="relative">
          <Search size={18} strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="campo pl-10"
            placeholder="Buscar por nombre o descripción"
            aria-label="Buscar por nombre o descripción"
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            maxLength={80}
          />
        </div>
        <select className="campo" aria-label="Filtrar por categoría" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
          <option value="">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>{c.nombre}</option>
          ))}
        </select>
        <Interruptor activo={verInactivos} onCambiar={setVerInactivos}>
          Ver inactivos
        </Interruptor>
        <button onClick={() => setFormulario({ plato: null })} className="boton-primario">
          <Plus size={18} strokeWidth={1.75} />
          Nuevo plato
        </button>
      </div>

      <Alerta tipo="exito">{mensaje}</Alerta>
      <Alerta>{error}</Alerta>

      {cargando && platos.length === 0 ? (
        <p className="text-sm text-texto-suave">Cargando...</p>
      ) : platos.length === 0 ? (
        <div className="tarjeta p-8 text-center text-sm text-texto-suave">No hay platos que coincidan con la búsqueda.</div>
      ) : (
        <>
          {/* Tabla (PC) */}
          <div className="tarjeta hidden overflow-x-auto md:block">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Plato</th>
                  <th>Categoría</th>
                  <th className="text-right">Precio</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {platos.map((p) => (
                  <tr key={p.id} className={`transition-colors hover:bg-slate-50 ${p.activo ? '' : 'text-texto-suave'}`}>
                    <td>
                      <div className="flex items-center gap-3">
                        <ImagenPlato url={p.imagenUrl} nombre={p.nombre} className="h-10 w-10 shrink-0 rounded-md" tamanoIcono={16} />
                        <div className="min-w-0">
                          <p className="font-medium">{p.nombre}</p>
                          {p.descripcion && <p className="max-w-xs truncate text-xs text-texto-suave">{p.descripcion}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="text-texto-suave">{p.categoria.nombre}</td>
                    <td className="whitespace-nowrap text-right tabular-nums">{formatearPrecio(p.precio)}</td>
                    <td>{estado(p)}</td>
                    <td>{acciones(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tarjetas (celular) */}
          <div className="space-y-3 md:hidden">
            {platos.map((p) => (
              <div key={p.id} className="tarjeta p-4">
                <div className="flex gap-3">
                  <ImagenPlato url={p.imagenUrl} nombre={p.nombre} className="h-14 w-14 shrink-0 rounded-lg" tamanoIcono={18} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className={`font-medium ${p.activo ? '' : 'text-texto-suave'}`}>{p.nombre}</p>
                      <span className="shrink-0 text-sm font-semibold tabular-nums">{formatearPrecio(p.precio)}</span>
                    </div>
                    <p className="text-sm text-texto-suave">{p.categoria.nombre}</p>
                    <div className="mt-1.5">{estado(p)}</div>
                  </div>
                </div>
                <div className="mt-3 flex justify-end border-t border-borde pt-3">{acciones(p)}</div>
              </div>
            ))}
          </div>
        </>
      )}

      <Modal
        abierto={Boolean(formulario)}
        titulo={formulario?.plato ? 'Editar plato' : 'Nuevo plato'}
        onCerrar={() => setFormulario(null)}
        ancho="max-w-lg"
      >
        {formulario && (
          <FormularioPlato
            plato={formulario.plato}
            categorias={categorias}
            categoriaInicial={categoriaId}
            onGuardado={guardado}
            onCancelar={() => setFormulario(null)}
          />
        )}
      </Modal>

      <ModalConfirmar
        abierto={Boolean(aDesactivar)}
        titulo="Desactivar plato"
        mensaje={`¿Desactivar "${aDesactivar?.nombre}"? Dejará de aparecer en la carta hasta que lo restaures.`}
        textoConfirmar="Desactivar"
        peligro
        cargando={procesando}
        onConfirmar={desactivar}
        onCancelar={() => setADesactivar(null)}
      />
    </div>
  )
}
