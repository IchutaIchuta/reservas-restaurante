import { ChevronLeft, ChevronRight } from 'lucide-react'

// Paginación del lado del servidor: "Mostrando X–Y de Z", registros por página y anterior / siguiente
export default function Paginador({ pagina, limite, total, onPagina, onLimite, opcionesLimite = [20, 50, 100] }) {
  if (total === 0) return null
  const totalPaginas = Math.max(1, Math.ceil(total / limite))
  const desde = (pagina - 1) * limite + 1
  const hasta = Math.min(pagina * limite, total)
  const claseBoton =
    'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-borde bg-white text-texto transition-colors hover:border-acento hover:text-acento disabled:pointer-events-none disabled:opacity-40'

  return (
    <nav className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" aria-label="Paginación">
      <p className="text-sm text-texto-suave tabular-nums" aria-live="polite">
        Mostrando <span className="font-medium text-texto">{desde}–{hasta}</span> de{' '}
        <span className="font-medium text-texto">{total}</span>
      </p>

      <div className="flex items-center justify-between gap-4 sm:justify-end">
        {onLimite && (
          <label className="flex items-center gap-2 text-sm text-texto-suave">
            Por página
            <select className="campo w-auto py-1.5" value={limite} onChange={(e) => onLimite(Number(e.target.value))}>
              {opcionesLimite.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>
        )}
        <div className="flex items-center gap-2">
          <button type="button" className={claseBoton} onClick={() => onPagina(pagina - 1)} disabled={pagina <= 1} aria-label="Página anterior">
            <ChevronLeft size={18} strokeWidth={1.75} />
          </button>
          <span className="min-w-20 text-center text-sm tabular-nums">
            {pagina} de {totalPaginas}
          </span>
          <button
            type="button"
            className={claseBoton}
            onClick={() => onPagina(pagina + 1)}
            disabled={pagina >= totalPaginas}
            aria-label="Página siguiente"
          >
            <ChevronRight size={18} strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </nav>
  )
}
