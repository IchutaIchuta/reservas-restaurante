import { formatearFecha } from '../utils/formato.js'

// Fecha como talón de ticket: día de la semana, número grande y mes
export default function BloqueFecha({ fecha, destacada = false }) {
  const [, , dia] = fecha.split('-').map(Number)
  return (
    <div
      className={`flex w-16 shrink-0 flex-col items-center justify-center rounded-lg border py-2 text-center ${
        destacada ? 'border-acento/30 bg-acento-suave text-acento' : 'border-borde bg-slate-50 text-texto'
      }`}
    >
      <span className="text-xs capitalize">{formatearFecha(fecha, { weekday: 'short' }).replace('.', '')}</span>
      <span className="text-2xl font-semibold leading-tight tabular-nums">{dia}</span>
      <span className="text-xs capitalize">{formatearFecha(fecha, { month: 'short' }).replace('.', '')}</span>
    </div>
  )
}
