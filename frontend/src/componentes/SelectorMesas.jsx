import TarjetaMesa from './TarjetaMesa.jsx'

// "19:00–21:00, RES-000012" → hora y código en dos líneas, sin cortar el código
function detalleEnLineas(detalle) {
  if (!detalle) return undefined
  return detalle.split(', ').map((parte) => (
    <span key={parte} className="block whitespace-nowrap">
      {parte}
    </span>
  ))
}

// Cuadrícula para elegir mesa, agrupada por ubicación.
// Recibe las mesas con su estado del backend (libre | ocupada | insuficiente):
//  - libre:        tarjeta normal, se puede tocar; la elegida queda "seleccionada"
//  - ocupada:      tarjeta ocupada con el detalle de la reserva que la usa
//  - insuficiente: tarjeta atenuada con "Capacidad X"
// "actual" (al cambiar de mesa) se muestra con el texto "Mesa actual" y no se elige.
export default function SelectorMesas({ mesas, seleccionada, onElegir }) {
  const ubicaciones = [...new Set(mesas.map((m) => m.ubicacion))]
  const libres = mesas.filter((m) => m.estado === 'libre' && !m.actual).length

  function estadoVisual(mesa) {
    if (mesa.estado === 'ocupada') return 'ocupada'
    if (mesa.estado === 'insuficiente') return 'inactiva'
    return mesa.id === seleccionada ? 'seleccionada' : 'normal'
  }

  if (mesas.length === 0) {
    return <p className="text-sm text-texto-suave">No hay mesas activas.</p>
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-texto-suave">
        <span className="font-medium text-texto">
          {libres === 0 ? 'No hay mesas libres' : `${libres} ${libres === 1 ? 'mesa libre' : 'mesas libres'}`}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-texto" aria-hidden="true" /> Libre
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-borde bg-slate-100" aria-hidden="true" /> Ocupada
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-dashed border-slate-300 bg-white" aria-hidden="true" /> Capacidad insuficiente
        </span>
      </div>

      <div className="space-y-5">
        {ubicaciones.map((ubicacion) => (
          <section key={ubicacion}>
            <h3 className="mb-2 text-sm font-medium text-texto-suave">{ubicacion}</h3>
            <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
              {mesas
                .filter((m) => m.ubicacion === ubicacion)
                .map((m) => (
                  <li key={m.id}>
                    <TarjetaMesa
                      mesa={m}
                      estado={estadoVisual(m)}
                      detalle={m.actual ? 'Mesa actual' : detalleEnLineas(m.detalle)}
                      deshabilitada={m.estado !== 'libre' || m.actual}
                      onClick={() => onElegir(m.id)}
                    />
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
