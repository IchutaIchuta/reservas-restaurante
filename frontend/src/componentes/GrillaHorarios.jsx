import { useState } from 'react'

// Grupos de la grilla de horarios
const FRANJAS = [
  { nombre: 'Mediodía', desde: '00:00', hasta: '15:00' },
  { nombre: 'Tarde', desde: '15:00', hasta: '19:00' },
  { nombre: 'Noche', desde: '19:00', hasta: '24:00' },
]

// Grilla de horarios cada 30 min (respuesta de GET /api/reservas/disponibilidad).
// Los no disponibles se pueden tocar para ver el motivo, pero no se eligen.
// "bloqueada" deja todo sin elegir (por ejemplo, si el cliente ya reservó ese día).
// Se usa en Nueva reserva (cliente) y en Nueva reserva telefónica (Recepción).
export default function GrillaHorarios({ horarios, hora, onElegir, bloqueada = false }) {
  const [motivoVisible, setMotivoVisible] = useState(null)

  return (
    <>
      <div className="space-y-5">
        {FRANJAS.map((franja) => {
          const horas = horarios.filter((h) => h.hora >= franja.desde && h.hora < franja.hasta)
          if (horas.length === 0) return null
          return (
            <div key={franja.nombre}>
              <h3 className="mb-2 text-sm font-medium text-texto-suave">{franja.nombre}</h3>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {horas.map((h) => {
                  const elegida = hora?.hora === h.hora
                  return (
                    <button
                      key={h.hora}
                      type="button"
                      aria-disabled={!h.disponible || bloqueada}
                      aria-pressed={elegida}
                      title={h.mensaje ?? `De ${h.hora} a ${h.horaFin}`}
                      onClick={() => {
                        if (!h.disponible) return setMotivoVisible(h)
                        if (bloqueada) return
                        setMotivoVisible(null)
                        onElegir(h)
                      }}
                      className={`h-10 rounded-lg border text-sm tabular-nums transition-colors ${
                        elegida
                          ? 'border-acento bg-acento font-semibold text-white'
                          : h.disponible && bloqueada
                            ? 'cursor-not-allowed border-borde bg-white text-slate-400'
                            : h.disponible
                              ? 'border-borde bg-white hover:border-acento hover:text-acento'
                              : 'cursor-help border-transparent bg-slate-50 text-slate-400 line-through'
                      }`}
                    >
                      {h.hora}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      <p className="mt-4 min-h-5 text-sm text-texto-suave" aria-live="polite">
        {motivoVisible
          ? `${motivoVisible.hora} no está disponible: ${motivoVisible.mensaje}`
          : hora
            ? `Elegiste de ${hora.hora} a ${hora.horaFin}.`
            : ''}
      </p>
    </>
  )
}
