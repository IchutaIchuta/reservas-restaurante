import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

const DIAS_SEMANA = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do']

// Fechas como texto "AAAA-MM-DD" para no depender de la zona horaria del navegador
const aTexto = (anio, mes, dia) => `${anio}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`

// Calendario mensual. Solo se pueden elegir fechas entre "minima" y "maxima" (incluidas).
// "minima" es el "hoy" del restaurante (lo envía el servidor).
export default function CalendarioFechas({ minima, maxima, valor, onCambiar }) {
  const [anioMin, mesMin] = minima.split('-').map(Number)
  const [anioMax, mesMax] = maxima.split('-').map(Number)
  const inicial = (valor ?? minima).split('-').map(Number)
  const [vista, setVista] = useState({ anio: inicial[0], mes: inicial[1] - 1 }) // mes 0-11

  const indiceMes = (anio, mes) => anio * 12 + mes
  const puedeAtras = indiceMes(vista.anio, vista.mes) > indiceMes(anioMin, mesMin - 1)
  const puedeAdelante = indiceMes(vista.anio, vista.mes) < indiceMes(anioMax, mesMax - 1)

  function mover(delta) {
    const total = indiceMes(vista.anio, vista.mes) + delta
    setVista({ anio: Math.floor(total / 12), mes: total % 12 })
  }

  // Celdas vacías antes del día 1 (semana empieza el lunes)
  const primerDia = (new Date(vista.anio, vista.mes, 1).getDay() + 6) % 7
  const diasDelMes = new Date(vista.anio, vista.mes + 1, 0).getDate()
  const celdas = [...Array(primerDia).fill(null), ...Array.from({ length: diasDelMes }, (_, i) => i + 1)]
  const titulo = new Date(vista.anio, vista.mes, 1).toLocaleDateString('es-BO', { month: 'long', year: 'numeric' })

  const botonMes = 'rounded-md p-1.5 text-texto-suave transition-colors hover:bg-slate-100 disabled:invisible'

  return (
    <div className="w-full max-w-sm">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" onClick={() => mover(-1)} disabled={!puedeAtras} className={botonMes} aria-label="Mes anterior">
          <ChevronLeft size={18} />
        </button>
        <p className="text-sm font-semibold first-letter:uppercase" aria-live="polite">{titulo}</p>
        <button type="button" onClick={() => mover(1)} disabled={!puedeAdelante} className={botonMes} aria-label="Mes siguiente">
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center" role="group" aria-label="Elige una fecha">
        {DIAS_SEMANA.map((d) => (
          <span key={d} className="pb-1 text-xs font-medium text-texto-suave">{d}</span>
        ))}
        {celdas.map((dia, i) => {
          if (!dia) return <span key={`vacio-${i}`} />
          const fecha = aTexto(vista.anio, vista.mes, dia)
          const habilitada = fecha >= minima && fecha <= maxima
          const elegida = fecha === valor
          const esHoy = fecha === minima
          return (
            <button
              key={fecha}
              type="button"
              disabled={!habilitada}
              onClick={() => onCambiar(fecha)}
              aria-pressed={elegida}
              aria-label={new Date(vista.anio, vista.mes, dia).toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'long' }) + (esHoy ? ' (hoy)' : '')}
              className={`relative flex h-10 items-center justify-center rounded-lg text-sm tabular-nums transition-colors
                ${elegida ? 'bg-acento font-semibold text-white' : habilitada ? 'text-texto hover:bg-acento-suave hover:text-acento' : 'cursor-not-allowed text-slate-300'}`}
            >
              {dia}
              {esHoy && !elegida && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-acento" aria-hidden="true" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}
