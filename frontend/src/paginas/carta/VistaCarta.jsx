import { useCallback, useEffect, useState } from 'react'
import api, { mensajeError } from '../../api/cliente.js'
import Alerta from '../../componentes/Alerta.jsx'
import ImagenPlato from '../../componentes/ImagenPlato.jsx'
import { formatearFechaLarga, formatearPrecio } from '../../utils/formato.js'

// Carta tal como la ve el cliente (con sesión) o cualquier visitante (ruta pública /carta).
// claseSticky: posición de la barra de categorías (debajo de la barra superior en celular).
export default function VistaCarta({ claseSticky = 'top-0' }) {
  const [carta, setCarta] = useState(null)
  const [error, setError] = useState('')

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

  // Lleva a la sección de la categoría (sin animación si el usuario la desactivó)
  function irA(id) {
    const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById(`categoria-${id}`)?.scrollIntoView({ behavior: suave ? 'smooth' : 'auto' })
  }

  if (error) {
    return (
      <div>
        <Alerta>{error}</Alerta>
        <button onClick={cargar} className="boton-secundario">Reintentar</button>
      </div>
    )
  }
  if (!carta) return <p className="text-sm text-texto-suave">Cargando la carta...</p>

  if (carta.categorias.length === 0) {
    return <div className="tarjeta p-8 text-center text-sm text-texto-suave">La carta todavía no tiene platos.</div>
  }

  return (
    <div>
      <p className="mb-4 text-sm text-texto-suave">
        Precios en bolivianos. Disponibilidad del {formatearFechaLarga(carta.fecha)}. Los platos se piden en el
        restaurante; con la reserva aseguras tu mesa.
      </p>

      {/* Atajos a cada categoría: quedan fijos arriba al bajar */}
      <nav
        aria-label="Categorías de la carta"
        className={`sticky z-20 -mx-4 mb-6 border-b border-borde bg-fondo/95 px-4 py-3 backdrop-blur-sm sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10 ${claseSticky}`}
      >
        <ul className="flex gap-2 overflow-x-auto">
          {carta.categorias.map((c) => (
            <li key={c.id} className="shrink-0">
              <button
                onClick={() => irA(c.id)}
                className="rounded-full border border-borde bg-white px-3.5 py-1.5 text-sm font-medium text-texto transition-colors hover:border-acento hover:text-acento"
              >
                {c.nombre}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-10">
        {carta.categorias.map((categoria) => (
          <section key={categoria.id} id={`categoria-${categoria.id}`} className="scroll-mt-32" aria-labelledby={`titulo-categoria-${categoria.id}`}>
            <h2 id={`titulo-categoria-${categoria.id}`} className="mb-4 text-lg">
              {categoria.nombre}
            </h2>
            <ul className="grid gap-3 md:grid-cols-2">
              {categoria.platos.map((plato) => (
                <li key={plato.id} className="tarjeta flex gap-4 overflow-hidden p-3">
                  <ImagenPlato
                    url={plato.imagenUrl}
                    nombre={plato.nombre}
                    className={`h-24 w-24 shrink-0 rounded-lg sm:h-28 sm:w-28 ${plato.disponibleHoy ? '' : 'opacity-50 grayscale'}`}
                  />
                  <div className="flex min-w-0 flex-1 flex-col py-0.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className={`font-medium leading-snug ${plato.disponibleHoy ? '' : 'text-texto-suave'}`}>{plato.nombre}</h3>
                      <span className="shrink-0 text-sm font-semibold tabular-nums">{formatearPrecio(plato.precio)}</span>
                    </div>
                    {plato.descripcion && (
                      <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-texto-suave">{plato.descripcion}</p>
                    )}
                    {!plato.disponibleHoy && (
                      <span className="badge-rojo mt-auto self-start">Agotado hoy</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
