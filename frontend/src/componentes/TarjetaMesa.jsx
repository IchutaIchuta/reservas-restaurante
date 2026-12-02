import { Check } from 'lucide-react'
import MesaIcono from './MesaIcono.jsx'
import { formatearPersonas } from '../utils/formato.js'

// Aspecto de cada estado:
//  - normal:       fondo oscuro, dibujo blanco (mesa disponible)
//  - seleccionada: como normal, con borde de acento y marca (Recepción eligiendo mesa)
//  - ocupada:      fondo claro, no se puede elegir (tiene una reserva que se cruza)
//  - inactiva:     fondo claro y atenuada (mesa desactivada)
const ESTILOS = {
  normal: {
    tarjeta: 'bg-texto text-white border-texto hover:bg-slate-700',
    icono: 'text-white',
    etiqueta: 'bg-acento text-white',
  },
  seleccionada: {
    tarjeta: 'bg-texto text-white border-acento ring-2 ring-acento ring-offset-2 ring-offset-fondo',
    icono: 'text-white',
    etiqueta: 'bg-acento text-white',
  },
  ocupada: {
    tarjeta: 'bg-slate-100 text-texto-suave border-borde cursor-not-allowed',
    icono: 'text-slate-400',
    etiqueta: 'bg-slate-200 text-slate-600',
  },
  inactiva: {
    tarjeta: 'bg-white text-slate-400 border-dashed border-slate-300 hover:border-slate-400',
    icono: 'text-slate-300',
    etiqueta: 'bg-slate-100 text-slate-500',
  },
}

const TEXTO_ESTADO = { ocupada: 'Ocupada', inactiva: 'Inactiva', seleccionada: 'Seleccionada' }

// Tarjeta cuadrada de una mesa. Reutilizable: Mesas (ADMIN) y elegir mesa al confirmar (Recepción).
// "detalle" es un texto opcional bajo el número (por ejemplo "19:00–21:00, RES-000012").
// "deshabilitada" impide tocarla (la ocupada siempre lo está).
export default function TarjetaMesa({ mesa, estado = 'normal', onClick, detalle, deshabilitada: bloqueada = false }) {
  const estilo = ESTILOS[estado]
  const deshabilitada = bloqueada || estado === 'ocupada'
  const textoEstado = TEXTO_ESTADO[estado]

  return (
    <button
      type="button"
      onClick={deshabilitada ? undefined : onClick}
      aria-disabled={deshabilitada || undefined}
      aria-pressed={estado === 'seleccionada' ? true : undefined}
      aria-label={`Mesa ${mesa.numero}, ${formatearPersonas(mesa.capacidad)}, ${mesa.ubicacion}${textoEstado ? `, ${textoEstado.toLowerCase()}` : ''}`}
      className={`relative flex aspect-square w-full flex-col items-center justify-between rounded-xl border p-2.5 text-center transition-colors sm:p-3 ${estilo.tarjeta}`}
    >
      {estado === 'seleccionada' && (
        <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-acento text-white">
          <Check size={13} strokeWidth={3} />
        </span>
      )}

      <span className="leading-tight">
        <span className="block text-sm font-semibold tabular-nums sm:text-base">Mesa {mesa.numero}</span>
        {(detalle || (textoEstado && estado !== 'seleccionada')) && (
          <span className="line-clamp-2 block text-[11px] sm:text-xs">{detalle ?? textoEstado}</span>
        )}
      </span>

      {/* El dibujo ocupa el espacio que queda: se achica si el detalle usa dos líneas */}
      <span className="flex min-h-0 w-full flex-1 items-center justify-center py-1">
        <MesaIcono className={`h-full max-h-full w-3/5 ${estilo.icono}`} />
      </span>

      <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums sm:text-xs ${estilo.etiqueta}`}>
        {formatearPersonas(mesa.capacidad)}
      </span>
    </button>
  )
}
