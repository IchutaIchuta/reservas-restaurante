// Interruptor (switch) accesible: por dentro es un checkbox
// Se usa en "Ver inactivos" de los CRUD y en la disponibilidad de platos
export default function Interruptor({ activo, onCambiar, children, deshabilitado = false, className = '' }) {
  return (
    <label className={`flex cursor-pointer select-none items-center gap-2 text-sm text-texto ${deshabilitado ? 'cursor-not-allowed opacity-60' : ''} ${className}`}>
      <input
        type="checkbox"
        className="peer sr-only"
        checked={activo}
        disabled={deshabilitado}
        onChange={(e) => onCambiar(e.target.checked)}
      />
      <span className="relative h-5 w-9 shrink-0 rounded-full bg-slate-300 transition-colors peer-checked:bg-acento peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-acento after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4" />
      {children}
    </label>
  )
}
