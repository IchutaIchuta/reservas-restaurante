import { Minus, Plus } from 'lucide-react'

// Botones − / + para la cantidad de personas (de 1 al máximo)
export default function SelectorPersonas({ valor, onCambiar, maximo }) {
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => onCambiar(valor - 1)}
        disabled={valor <= 1}
        className="boton-secundario h-10 w-10 p-0"
        aria-label="Una persona menos"
      >
        <Minus size={18} />
      </button>
      <span className="w-12 text-center text-2xl font-semibold tabular-nums" aria-live="polite">
        {valor}
      </span>
      <button
        type="button"
        onClick={() => onCambiar(valor + 1)}
        disabled={valor >= maximo}
        className="boton-secundario h-10 w-10 p-0"
        aria-label="Una persona más"
      >
        <Plus size={18} />
      </button>
    </div>
  )
}
