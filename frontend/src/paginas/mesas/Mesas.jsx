import { useCallback, useEffect, useState } from 'react'
import { Pencil, Plus, Power, RotateCcw, Search } from 'lucide-react'
import api, { mensajeError } from '../../api/cliente.js'
import Alerta from '../../componentes/Alerta.jsx'
import Modal from '../../componentes/Modal.jsx'
import ModalConfirmar from '../../componentes/ModalConfirmar.jsx'
import Interruptor from '../../componentes/Interruptor.jsx'
import TarjetaMesa from '../../componentes/TarjetaMesa.jsx'
import { formatearPersonas } from '../../utils/formato.js'
import FormularioMesa from './FormularioMesa.jsx'

// id del título de cada grupo, para saltar a él desde los chips
const idGrupo = (ubicacion) => `ubicacion-${ubicacion.toLowerCase().replace(/[^a-z0-9áéíóúñ]+/g, '-')}`

export default function Mesas() {
  const [mesas, setMesas] = useState([])
  const [resumen, setResumen] = useState(null)
  const [ubicaciones, setUbicaciones] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  // Filtros
  const [buscar, setBuscar] = useState('')
  const [verInactivas, setVerInactivas] = useState(false)
  const [chipActivo, setChipActivo] = useState('Todas')

  // Modales
  const [elegida, setElegida] = useState(null) // mesa tocada → menú de acciones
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
    await ejecutar(() => api.patch(`/mesas/${aDesactivar.id}/desactivar`))
    setADesactivar(null)
  }

  async function restaurar(mesa) {
    setElegida(null)
    await ejecutar(() => api.patch(`/mesas/${mesa.id}/restaurar`))
  }

  function guardado(mesa) {
    const editando = Boolean(formulario.mesa)
    setFormulario(null)
    avisar(editando ? `Mesa ${mesa.numero} actualizada` : `Mesa ${mesa.numero} creada`)
    cargar()
  }

  // Lleva al grupo de la ubicación (o arriba con "Todas")
  function irA(ubicacion) {
    setChipActivo(ubicacion)
    const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const comportamiento = suave ? 'smooth' : 'auto'
    if (ubicacion === 'Todas') window.scrollTo({ top: 0, behavior: comportamiento })
    else document.getElementById(idGrupo(ubicacion))?.scrollIntoView({ behavior: comportamiento })
  }

  // Mesas agrupadas por ubicación (en el orden alfabético de ubicaciones)
  const grupos = ubicaciones
    .map((ubicacion) => ({ ubicacion, mesas: mesas.filter((m) => m.ubicacion === ubicacion) }))
    .filter((g) => g.mesas.length > 0)

  const nuevaMesa = () => setFormulario({ mesa: null })

  return (
    <div className="max-w-6xl pb-20 md:pb-0">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="titulo-pagina">Mesas</h1>
          <p className="mt-1 text-sm text-texto-suave">Toca una mesa para editarla o desactivarla.</p>
        </div>
        <button onClick={nuevaMesa} className="boton-primario hidden md:inline-flex">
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

      {/* Buscador e inactivas */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:w-72">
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
        <Interruptor activo={verInactivas} onCambiar={setVerInactivas}>
          Ver inactivas
        </Interruptor>
      </div>

      {/* Chips de ubicación: quedan fijos arriba al bajar */}
      {grupos.length > 0 && (
        <nav
          aria-label="Ubicaciones"
          className="sticky top-[53px] z-20 -mx-4 mb-4 border-b border-borde bg-fondo/95 px-4 py-3 backdrop-blur-sm sm:-mx-6 sm:px-6 md:top-0 lg:-mx-10 lg:px-10"
        >
          <ul className="flex gap-2 overflow-x-auto">
            {['Todas', ...grupos.map((g) => g.ubicacion)].map((ubicacion) => {
              const activo = chipActivo === ubicacion
              const cantidad = ubicacion === 'Todas' ? mesas.length : grupos.find((g) => g.ubicacion === ubicacion).mesas.length
              return (
                <li key={ubicacion} className="shrink-0">
                  <button
                    onClick={() => irA(ubicacion)}
                    aria-current={activo || undefined}
                    className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                      activo ? 'border-texto bg-texto text-white' : 'border-borde bg-white text-texto hover:border-acento hover:text-acento'
                    }`}
                  >
                    {ubicacion}
                    <span className={`tabular-nums ${activo ? 'text-slate-300' : 'text-texto-suave'}`}>{cantidad}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>
      )}

      <Alerta tipo="exito">{mensaje}</Alerta>
      <Alerta>{error}</Alerta>

      {cargando && mesas.length === 0 ? (
        <p className="text-sm text-texto-suave">Cargando...</p>
      ) : grupos.length === 0 ? (
        <div className="tarjeta p-8 text-center text-sm text-texto-suave">
          {buscar.trim() ? 'No hay mesas que coincidan con la búsqueda.' : 'Todavía no hay mesas. Agrega la primera con "Nueva mesa".'}
        </div>
      ) : (
        <div className="space-y-8">
          {grupos.map((grupo) => (
            <section key={grupo.ubicacion} aria-labelledby={idGrupo(grupo.ubicacion)}>
              <h2 id={idGrupo(grupo.ubicacion)} className="mb-3 flex scroll-mt-32 items-baseline gap-2 text-base">
                {grupo.ubicacion}
                <span className="text-sm font-normal text-texto-suave">
                  {grupo.mesas.filter((m) => m.activo).length} activas,{' '}
                  {formatearPersonas(grupo.mesas.filter((m) => m.activo).reduce((suma, m) => suma + m.capacidad, 0))}
                </span>
              </h2>
              <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
                {grupo.mesas.map((m) => (
                  <li key={m.id}>
                    <TarjetaMesa mesa={m} estado={m.activo ? 'normal' : 'inactiva'} onClick={() => setElegida(m)} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* Botón flotante para agregar (solo celular) */}
      <button
        onClick={nuevaMesa}
        aria-label="Nueva mesa"
        className="fixed bottom-5 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-acento text-white shadow-lg transition-colors hover:bg-acento-oscuro md:hidden"
      >
        <Plus size={24} strokeWidth={2} />
      </button>

      {/* Menú de acciones de la mesa tocada */}
      <Modal abierto={Boolean(elegida)} titulo={elegida ? `Mesa ${elegida.numero}` : ''} onCerrar={() => setElegida(null)} ancho="max-w-sm">
        {elegida && (
          <div>
            <p className="mb-4 text-sm text-texto-suave">
              {formatearPersonas(elegida.capacidad)}, {elegida.ubicacion}.{' '}
              {elegida.activo ? 'Disponible para reservas.' : 'Desactivada: no se asigna a reservas.'}
            </p>
            <div className="flex flex-col gap-2">
              {elegida.activo ? (
                <>
                  <button
                    onClick={() => {
                      setFormulario({ mesa: elegida })
                      setElegida(null)
                    }}
                    className="boton-secundario justify-start"
                  >
                    <Pencil size={18} strokeWidth={1.75} />
                    Editar
                  </button>
                  <button
                    onClick={() => {
                      setADesactivar(elegida)
                      setElegida(null)
                    }}
                    className="boton-secundario justify-start text-red-600 hover:bg-red-50"
                  >
                    <Power size={18} strokeWidth={1.75} />
                    Desactivar
                  </button>
                </>
              ) : (
                <button onClick={() => restaurar(elegida)} disabled={procesando} className="boton-primario justify-start">
                  <RotateCcw size={18} strokeWidth={1.75} />
                  Restaurar
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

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
