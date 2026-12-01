import { X } from 'lucide-react'

// Ventana modal simple: fondo oscuro + tarjeta centrada (abajo en celular)
export default function Modal({ abierto, titulo, onCerrar, children, ancho = 'max-w-md' }) {
  if (!abierto) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className={`w-full ${ancho} max-h-[95vh] overflow-y-auto rounded-t-xl sm:rounded-xl border border-borde bg-white shadow-lg`}
      >
        <div className="flex items-center justify-between border-b border-borde px-5 py-4">
          <h2 className="text-base font-semibold">{titulo}</h2>
          <button
            onClick={onCerrar}
            className="rounded-md p-1 text-texto-suave hover:bg-slate-100"
            aria-label="Cerrar"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}
