import { useCallback, useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import api, { mensajeError } from '../../api/cliente.js'
import Alerta from '../../componentes/Alerta.jsx'
import Interruptor from '../../componentes/Interruptor.jsx'
import { formatearFechaLarga, formatearPrecio } from '../../utils/formato.js'

// Recepción (y ADMIN): marcar platos como "Agotado hoy" o "Disponible" con un toque.
// Al día siguiente todos vuelven a estar disponibles solos.
export default function CartaDisponibilidad() {
  const [carta, setCarta] = useState(null)
  const [error, setError] = useState('')
  const [buscar, setBuscar] = useState('')
  const [guardando, setGuardando] = useState(null) // id del plato que se está guardando

  const cargar = useCallback(async () => {
    setError('')
    try {
      const { data } = await api.get('/carta')
      setCarta(data)
    } catch (e) {
      setError(mensajeError(e))
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  // Cambia un plato dentro de la carta cargada (sin recargar todo)
  function actualizarPlato(id, disponibleHoy) {
    setCarta((actual) => ({
      ...actual,
      categorias: actual.categorias.map((c) => ({
        ...c,
        platos: c.platos.map((p) => (p.id === id ? { ...p, disponibleHoy } : p)),
      })),
    }))
  }

  async function cambiar(plato, disponible) {
    setError('')
    setGuardando(plato.id)
    actualizarPlato(plato.id, disponible) // se ve el cambio al instante
    try {
      await api.patch(`/platos/${plato.id}/disponibilidad`, { disponible })
    } catch (e) {
      actualizarPlato(plato.id, !disponible) // si falla, vuelve como estaba
      setError(`${plato.nombre}: ${mensajeError(e)}`)
    } finally {
      setGuardando(null)
    }
  }

  const texto = buscar.trim().toLowerCase()
  const categorias = (carta?.categorias ?? [])
    .map((c) => ({ ...c, platos: c.platos.filter((p) => p.nombre.toLowerCase().includes(texto)) }))
    .filter((c) => c.platos.length > 0)
  const agotados = (carta?.categorias ?? []).flatMap((c) => c.platos).filter((p) => !p.disponibleHoy).length

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h1 className="titulo-pagina">Disponibilidad de la carta</h1>
        <p className="mt-1 text-sm text-texto-suave">
          {carta ? `Hoy, ${formatearFechaLarga(carta.fecha)}. ` : ''}
          Lo que marques como agotado vuelve a estar disponible mañana.
        </p>
      </div>

      <div className="tarjeta mb-4 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:w-72">
          <Search size={18} strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="campo pl-10"
            placeholder="Buscar plato"
            aria-label="Buscar plato"
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            maxLength={80}
          />
        </div>
        {carta && (
          <p className="text-sm text-texto-suave" aria-live="polite">
            {agotados === 0 ? (
              'Todos los platos están disponibles'
            ) : (
              <>
                <span className="font-semibold text-red-700 tabular-nums">{agotados}</span>
                {agotados === 1 ? ' plato agotado hoy' : ' platos agotados hoy'}
              </>
            )}
          </p>
        )}
      </div>

      <Alerta>{error}</Alerta>

      {!carta ? (
        !error && <p className="text-sm text-texto-suave">Cargando...</p>
      ) : categorias.length === 0 ? (
        <div className="tarjeta p-8 text-center text-sm text-texto-suave">
          {texto ? 'Ningún plato coincide con la búsqueda.' : 'La carta todavía no tiene platos.'}
        </div>
      ) : (
        <div className="space-y-6">
          {categorias.map((categoria) => (
            <section key={categoria.id} aria-labelledby={`disp-categoria-${categoria.id}`}>
              <h2 id={`disp-categoria-${categoria.id}`} className="mb-2 px-1 text-sm font-semibold text-texto-suave">
                {categoria.nombre}
              </h2>
              <ul className="tarjeta divide-y divide-borde">
                {categoria.platos.map((plato) => (
                  <li key={plato.id}>
                    {/* Toda la fila es el interruptor: fácil de tocar en el celular */}
                    <Interruptor
                      activo={plato.disponibleHoy}
                      onCambiar={(disponible) => cambiar(plato, disponible)}
                      deshabilitado={guardando === plato.id}
                      className="flex-row-reverse justify-between gap-4 px-4 py-3.5 hover:bg-slate-50"
                    >
                      <span className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate font-medium ${plato.disponibleHoy ? '' : 'text-texto-suave line-through decoration-slate-400'}`}>
                            {plato.nombre}
                          </span>
                          <span className="text-xs text-texto-suave tabular-nums">{formatearPrecio(plato.precio)}</span>
                        </span>
                        <span className={`shrink-0 text-right text-xs font-medium ${plato.disponibleHoy ? 'text-green-700' : 'text-red-700'}`}>
                          {plato.disponibleHoy ? 'Disponible' : 'Agotado hoy'}
                        </span>
                      </span>
                    </Interruptor>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
